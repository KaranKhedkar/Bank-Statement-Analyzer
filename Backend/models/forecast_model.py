


import pandas as pd
import numpy as np
from prophet import Prophet
from dateutil.relativedelta import relativedelta
from datetime import datetime

# ── Updated to match your exact DB Categories ──────────────────────────────
CATEGORIES = [
    "Food & Dining", "Shopping", "Transport", "Health & Medical",
    "Utilities", "Telecom", "Entertainment", "Finance & Investment",
    "Education", "Rent & Housing", "Groceries", "Travel & Hotel",
    "Transfers", "Government & Taxes", "Other"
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

    series = {}
    for category in CATEGORIES:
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
    if months >= MIN_MONTHS_SEASONAL:
        return "prophet_full"
    elif months >= MIN_MONTHS_PROPHET:
        return "prophet_basic"
    else:
        return "weighted_avg"

# ── Step 3a: Prophet forecast ─────────────────────────────────────────────────
def forecast_prophet(monthly_df: pd.DataFrame, model_type: str) -> list[dict]:
    prophet_df = monthly_df.rename(columns={"month": "ds", "amount": "y"}).copy()
    prophet_df["y"] = np.maximum(pd.to_numeric(prophet_df["y"], errors="coerce").fillna(0.0), 0.0)

    n_months = len(prophet_df)
    zero_ratio = float((prophet_df["y"] == 0).mean())

    # Adaptive seasonality gating (strictly from historical data):
    # - Enable regularized 6th-order yearly Fourier seasonality only when history >= 12 months
    #   and the series is not overly sparse/intermittent (zero_ratio < 0.35).
    use_yearly = (model_type == "prophet_full") and (n_months >= 12) and (zero_ratio < 0.35)
    yearly_seasonality = 6 if use_yearly else False

    # Variance stabilization: sqrt avoids log1p under-prediction bias while compressing spikes
    prophet_df["y"] = np.sqrt(prophet_df["y"])

    model = Prophet(
        growth="flat",
        yearly_seasonality=yearly_seasonality,
        weekly_seasonality=False,
        daily_seasonality=False,
        seasonality_mode="additive",
        interval_width=0.80,          # 80% confidence band (Lower/Upper bounds)
        changepoint_prior_scale=0.01,
        seasonality_prior_scale=0.1,  # Strong regularization prevents overfitting short histories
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

# ── Step 3b: Weighted average forecast ───────────────────────────────────────
def forecast_weighted_avg(monthly_df: pd.DataFrame) -> list[dict]:
    amounts = monthly_df["amount"].values
    n = len(amounts)

    # Weights: More recent months matter more
    weights = np.arange(1, n + 1, dtype=float)
    wma = float(np.average(amounts, weights=weights))
    std = float(np.std(amounts)) if n > 1 else wma * 0.20

    results = []
    base = pd.Timestamp.today().normalize()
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
            if model_type in ("prophet_full", "prophet_basic"):
                predictions = forecast_prophet(monthly_df, model_type)
            else:
                predictions = forecast_weighted_avg(monthly_df)
        except Exception as e:
            print(f"Prophet failed for {category}, falling back to WMA. Error: {e}")
            predictions = forecast_weighted_avg(monthly_df)

        predictions = add_trend_flags(predictions, monthly_df)
        results[category] = predictions

    return results