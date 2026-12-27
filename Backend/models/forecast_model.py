


import pandas as pd
import numpy as np
from prophet import Prophet
from dateutil.relativedelta import relativedelta
from datetime import datetime

# ── Canonical 18-category taxonomy (any extra DB category is also included dynamically) ──
CATEGORIES = [
    "Food & Dining", "Shopping", "Transport", "Health & Medical",
    "Utilities", "Telecom", "Entertainment", "Finance & Investment",
    "Education", "Rent & Housing", "Groceries", "Travel & Hotel",
    "Transfers", "Government & Taxes", "P2P Transfers", "Local Merchants",
    "Others", "Uncategorized"
]

MIN_MONTHS_PROPHET = 3   # below this → weighted average
MIN_MONTHS_SEASONAL = 6  # below this → Prophet without yearly seasonality

# ── Step 1: Build per-category monthly series ────────────────────────────────
def build_category_series(transactions: list[dict]) -> dict[str, pd.DataFrame]:
    df = pd.DataFrame(transactions)
    # Convert string dates from Supabase to pandas datetime
    df["date"] = pd.to_datetime(df["date"])
    
    # Ensure amount is a float and positive (we are forecasting spend volume)
    df["amount"] = pd.to_numeric(df["amount"], errors='coerce').fillna(0).abs()
    
    # Group by month and build continuous monthly range across the statement period
    df["month"] = df["date"].dt.to_period("M").dt.to_timestamp()
    all_months = pd.date_range(df["month"].min(), df["month"].max(), freq="MS")

    # Ensure every category present in user data is forecasted (never silently drop spend)
    df["category"] = df["category"].fillna("Uncategorized").replace("", "Uncategorized").astype(str)
    cats_to_run = list(dict.fromkeys(CATEGORIES + df["category"].unique().tolist()))

    series = {}
    for category in cats_to_run:
        cat_df = df[df["category"] == category]
        if cat_df.empty:
            continue
        monthly_sum = cat_df.groupby("month")["amount"].sum().reindex(all_months, fill_value=0.0)
        monthly = monthly_sum.reset_index()
        monthly.columns = ["month", "amount"]
        series[category] = monthly

    return series

# ── Step 2: Choose model per category ────────────────────────────────────────
def choose_model(monthly_df: pd.DataFrame) -> str:
    months = monthly_df["month"].nunique()
    amounts = np.maximum(pd.to_numeric(monthly_df["amount"], errors="coerce").fillna(0.0).values, 0.0)
    zero_ratio = float((amounts == 0).mean()) if len(amounts) > 0 else 0.0

    if months < MIN_MONTHS_PROPHET:
        return "weighted_avg"
    if zero_ratio >= 0.35:
        return "hurdle_intermittent"
    if months >= 24:
        return "prophet_full"
    # With 12-23 months (1 to <2 full cycles), yearly Fourier harmonics overfit;
    # prefer honest Seasonal Naive (y_{t-12}) labelled as low-confidence.
    if months >= 12:
        return "seasonal_naive"
    return "prophet_basic"

# ── Step 3a: Honest Seasonal Naive forecast (y_{t-12} + empirical range) ─────
def forecast_seasonal_naive(monthly_df: pd.DataFrame) -> list[dict]:
    df_s = monthly_df.copy()
    df_s["month"] = pd.to_datetime(df_s["month"])
    df_s["amount"] = np.maximum(pd.to_numeric(df_s["amount"], errors="coerce").fillna(0.0), 0.0)
    df_s = df_s.sort_values("month").reset_index(drop=True)

    hist_map = dict(zip(df_s["month"], df_s["amount"]))
    # Empirical out-of-sample typical error band from available YoY pairs
    yoy_errors = []
    for d, y in zip(df_s["month"], df_s["amount"]):
        prev_d = d - relativedelta(months=12)
        if prev_d in hist_map:
            yoy_errors.append(abs(float(y) - float(hist_map[prev_d])))
    if len(yoy_errors) >= 2:
        band = float(np.quantile(yoy_errors, 0.80))
    elif len(yoy_errors) == 1:
        band = float(yoy_errors[0])
    else:
        band = float(np.std(df_s["amount"].values))

    last_date = df_s["month"].max()
    fallback = float(np.median(df_s["amount"].values))
    results = []
    for i in range(1, 7):
        target_month = (last_date + relativedelta(months=i)).replace(day=1)
        ref_month = target_month - relativedelta(months=12)
        pred = float(hist_map.get(ref_month, fallback))
        results.append({
            "month": target_month.strftime("%Y-%m-%d"),
            "predicted_amount": round(max(pred, 0.0), 2),
            "lower_bound":      round(max(pred - band, 0.0), 2),
            "upper_bound":      round(pred + band, 2),
            "model": "seasonal_naive",
            "confidence": "low",
        })
    return results

# ── Step 3b: Prophet forecast (no high-order Fourier on <24 months) ──────────
def forecast_prophet(monthly_df: pd.DataFrame, model_type: str) -> list[dict]:
    prophet_df = monthly_df.rename(columns={"month": "ds", "amount": "y"}).copy()
    prophet_df["y"] = np.maximum(pd.to_numeric(prophet_df["y"], errors="coerce").fillna(0.0), 0.0)

    n_months = len(prophet_df)
    zero_ratio = float((prophet_df["y"] == 0).mean())

    # Only enable low-order yearly seasonality once at least 2 full annual cycles (>=24 months) exist
    use_yearly = (model_type == "prophet_full") and (n_months >= 24) and (zero_ratio < 0.35)
    yearly_seasonality = 2 if use_yearly else False

    # Variance stabilization: sqrt avoids log1p under-prediction bias while compressing spikes
    prophet_df["y"] = np.sqrt(prophet_df["y"])

    model = Prophet(
        growth="flat",
        yearly_seasonality=yearly_seasonality,
        weekly_seasonality=False,
        daily_seasonality=False,
        seasonality_mode="additive",
        interval_width=0.80,
        changepoint_prior_scale=0.01,
        seasonality_prior_scale=0.5,
        n_changepoints=min(25, max(1, n_months - 2)),
    )
    model.fit(prophet_df)

    # Predict 6 months after the last observed data point (not wall-clock today)
    last_date = prophet_df["ds"].max()
    future = model.make_future_dataframe(periods=6, freq="MS")
    forecast = model.predict(future)

    future_rows = forecast[forecast["ds"] > last_date].head(6)

    results = []
    for _, row in future_rows.iterrows():
        yhat = max(float(row["yhat"]), 0.0) ** 2
        y_low = max(float(row["yhat_lower"]), 0.0) ** 2
        y_up = max(float(row["yhat_upper"]), 0.0) ** 2

        results.append({
            "month": row["ds"].strftime("%Y-%m-%d"),
            "predicted_amount": round(max(yhat, 0.0), 2),
            "lower_bound":      round(max(y_low, 0.0), 2),
            "upper_bound":      round(max(y_up, 0.0), 2),
            "model": model_type,
        })
    return results

# ── Step 3b: Two-part Hurdle forecast for sparse/intermittent series ──────────
def forecast_hurdle(monthly_df: pd.DataFrame) -> list[dict]:
    amounts = np.maximum(pd.to_numeric(monthly_df["amount"], errors="coerce").fillna(0.0).values, 0.0)
    p_occ = float(np.mean(amounts > 0))
    pos = amounts[amounts > 0]
    mag = float(np.median(pos)) if len(pos) > 0 else 0.0
    pred = max(p_occ * mag, 0.0)
    std = float(np.std(amounts)) if len(amounts) > 1 else pred * 0.20

    last_date = pd.to_datetime(monthly_df["month"]).max()
    results = []
    for i in range(1, 7):
        month = (last_date + relativedelta(months=i)).replace(day=1)
        results.append({
            "month": month.strftime("%Y-%m-%d"),
            "predicted_amount": round(pred, 2),
            "lower_bound":      round(max(pred - std, 0.0), 2),
            "upper_bound":      round(pred + std, 2),
            "model": "hurdle_intermittent",
        })
    return results

# ── Step 3c: ADIDA rolling 3-month budget forecast for sparse categories ─────
def forecast_rolling_3m(monthly_df: pd.DataFrame) -> dict:
    amounts = np.maximum(pd.to_numeric(monthly_df["amount"], errors="coerce").fillna(0.0).values, 0.0)
    zero_ratio = float((amounts == 0).mean()) if len(amounts) > 0 else 0.0
    if zero_ratio >= 0.35:
        pos = amounts[amounts > 0]
        p_occ = float(np.mean(amounts > 0))
        monthly_est = p_occ * (float(np.median(pos)) if len(pos) > 0 else 0.0)
        method = "hurdle_3m"
    else:
        monthly_est = float(np.mean(amounts)) if len(amounts) > 0 else 0.0
        method = "mean_3m"
    return {
        "predicted_3m_budget": round(max(monthly_est * 3.0, 0.0), 2),
        "monthly_equivalent": round(max(monthly_est, 0.0), 2),
        "method": method,
    }

# ── Step 3d: Weighted average forecast ───────────────────────────────────────
def forecast_weighted_avg(monthly_df: pd.DataFrame) -> list[dict]:
    amounts = monthly_df["amount"].values
    n = len(amounts)

    # Weights: More recent months matter more
    weights = np.arange(1, n + 1, dtype=float)
    wma = float(np.average(amounts, weights=weights))
    std = float(np.std(amounts)) if n > 1 else wma * 0.20

    results = []
    base = pd.to_datetime(monthly_df["month"]).max()
    for i in range(1, 7):
        month = (base + relativedelta(months=i)).replace(day=1)
        results.append({
            "month": month.strftime("%Y-%m-%d"),
            "predicted_amount": round(max(wma, 0), 2),
            "lower_bound":      round(max(wma - std, 0), 2),
            "upper_bound":      round(wma + std, 2),
            "model": "weighted_avg",
        })
    return results

# ── Step 4: Anomaly & trend flag ─────────────────────────────────────────────
def add_trend_flags(predictions: list[dict], monthly_df: pd.DataFrame) -> list[dict]:
    hist_mean = float(monthly_df["amount"].mean())
    hist_std  = float(monthly_df["amount"].std()) or hist_mean * 0.20

    for p in predictions:
        # Avoid division by zero if all historical months had exactly the same spend
        if hist_std == 0:
            z = 0
        else:
            z = (p["predicted_amount"] - hist_mean) / hist_std
            
        p["anomaly"] = abs(z) > 1.5
        p["trend"]   = "high" if z > 1.5 else ("low" if z < -1.5 else "normal")
        p["hist_avg"] = round(hist_mean, 2) 

    return predictions

# ── Step 5: Master function ──────────────────────────────────────────────────
def predict_all_categories(transactions: list[dict]) -> dict[str, list[dict]]:
    series = build_category_series(transactions)
    results = {}

    for category, monthly_df in series.items():
        model_type = choose_model(monthly_df)

        try:
            if model_type == "hurdle_intermittent":
                predictions = forecast_hurdle(monthly_df)
            elif model_type == "seasonal_naive":
                predictions = forecast_seasonal_naive(monthly_df)
            elif model_type in ("prophet_full", "prophet_basic"):
                predictions = forecast_prophet(monthly_df, model_type)
            else:
                predictions = forecast_weighted_avg(monthly_df)
        except Exception as e:
            print(f"Prophet failed for {category}, falling back to WMA. Error: {e}")
            predictions = forecast_weighted_avg(monthly_df)

        predictions = add_trend_flags(predictions, monthly_df)
        results[category] = predictions

    return results