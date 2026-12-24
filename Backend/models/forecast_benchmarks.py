"""
FinSight AI — Time-Series Forecasting Model Benchmark Module
Implements four comparative forecasting models on personal expenditure time series:
  - Model A: 3-Month Moving Average (Baseline heuristic)
  - Model B: SARIMA / ARIMA(1,0,0) (Classical autoregressive)
  - Model C: Holt-Winters Exponential Smoothing (Damped additive trend)
  - Model D: Facebook Prophet (Tuned with variance-stabilizing transform & 80% CI)
"""

import logging
import time
from typing import Dict, List, Tuple, Any
import numpy as np
import pandas as pd
import warnings
warnings.filterwarnings("ignore")

import logging
logging.getLogger("cmdstanpy").setLevel(logging.ERROR)

from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from prophet import Prophet

logger = logging.getLogger("forecast_benchmarks")

def calculate_metrics(actuals: np.ndarray, preds: np.ndarray) -> Dict[str, float]:
    """
    Computes standard time-series error metrics: MAE, RMSE, and WAPE.
    Avoids MAPE due to division-by-zero instability on zero-spend months.
    """
    actuals = np.array(actuals, dtype=float)
    preds = np.array(preds, dtype=float)
    mae = float(np.mean(np.abs(actuals - preds)))
    rmse = float(np.sqrt(np.mean((actuals - preds) ** 2)))
    sum_actual = float(np.sum(actuals))
    wape = float(np.sum(np.abs(actuals - preds)) / (sum_actual + 1e-9) * 100)
    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "wape": round(wape, 2),
    }

def forecast_moving_average(history: np.ndarray, window: int = 3) -> float:
    """Model A: Simple Moving Average (Baseline)."""
    if len(history) == 0:
        return 0.0
    w = min(len(history), window)
    return float(max(np.mean(history[-w:]), 0.0))

def forecast_sarima(history: np.ndarray, order: Tuple[int, int, int] = (1, 0, 0)) -> float:
    """Model B: SARIMA / ARIMA with stationarity fallback."""
    if len(history) < 3:
        return forecast_moving_average(history)
    try:
        model = SARIMAX(history, order=order, trend='c', enforce_stationarity=False, enforce_invertibility=False)
        res = model.fit(disp=False)
        pred = float(res.forecast(steps=1)[0])
        return float(max(pred, 0.0))
    except Exception:
        return forecast_moving_average(history)

def forecast_holt_winters(history: np.ndarray) -> float:
    """Model C: Holt-Winters Exponential Smoothing with Damped Additive Trend."""
    if len(history) < 4:
        return forecast_moving_average(history)
    try:
        model = ExponentialSmoothing(history, trend="add", damped_trend=True, initialization_method="estimated")
        res = model.fit()
        pred = float(res.forecast(steps=1)[0])
        return float(max(pred, 0.0))
    except Exception:
        return forecast_moving_average(history)

def forecast_expanding_median(history: np.ndarray) -> float:
    """Simple robust baseline: expanding median of historical monthly spend."""
    if len(history) == 0:
        return 0.0
    return float(max(np.median(history), 0.0))

def forecast_seasonal_naive(train_df: pd.DataFrame) -> Tuple[float, float, float]:
    """
    Seasonal Naive baseline: predicts the exact spend from 12 months prior (y_{t-12}).
    Returns an empirical 'typical range' derived from past out-of-sample YoY errors.
    """
    df_s = train_df.copy()
    df_s["ds"] = pd.to_datetime(df_s["ds"])
    y_vals = np.maximum(pd.to_numeric(df_s["y"], errors="coerce").fillna(0.0).values, 0.0)
    hist_map = dict(zip(df_s["ds"], y_vals))
    target_date = df_s["ds"].max() + pd.DateOffset(months=1)
    ref_date = target_date - pd.DateOffset(months=12)
    pred = float(hist_map.get(ref_date, np.median(y_vals) if len(y_vals) else 0.0))

    yoy_errors = [
        abs(float(y) - float(hist_map[d - pd.DateOffset(months=12)]))
        for d, y in zip(df_s["ds"], y_vals)
        if (d - pd.DateOffset(months=12)) in hist_map
    ]
    if len(yoy_errors) >= 2:
        band = float(np.quantile(yoy_errors, 0.80))
    elif len(yoy_errors) == 1:
        band = float(yoy_errors[0])
    else:
        band = float(np.std(y_vals)) if len(y_vals) > 1 else pred * 0.20
    return float(max(pred, 0.0)), float(max(pred - band, 0.0)), float(pred + band)

def forecast_hurdle(y_vals: np.ndarray, interval_width: float = 0.80) -> Tuple[float, float, float]:
    """Two-part Hurdle model for sparse/intermittent series: P(y > 0) * median(y | y > 0)."""
    y = np.maximum(np.asarray(y_vals, dtype=float), 0.0)
    p_occ = float(np.mean(y > 0))
    pos = y[y > 0]
    mag = float(np.median(pos)) if len(pos) > 0 else 0.0
    pred = max(p_occ * mag, 0.0)
    std = float(np.std(y)) if len(y) > 1 else pred * 0.20
    return float(pred), float(max(pred - std, 0.0)), float(pred + std)

def forecast_prophet(
    train_df: pd.DataFrame,
    interval_width: float = 0.80,
    use_log_yearly: bool = False
) -> Tuple[float, float, float]:
    """
    Honest Facebook Prophet (flat growth, sqrt transform) without overfitting
    high-order yearly Fourier terms on short (<24-month) histories:
    - Sparse/intermittent series (zero_ratio >= 0.35): two-part Hurdle (p * median).
    - Continuous series (<24 months): flat growth, yearly_seasonality=False.
    - Continuous series (>=24 months): enables low-order yearly_seasonality=2 (sps=0.5).
    """
    if len(train_df) < 3:
        pt = forecast_moving_average(train_df["y"].values)
        return pt, 0.0, pt * 1.5
    try:
        train_prophet = train_df.copy()
        y_vals = np.maximum(pd.to_numeric(train_prophet["y"], errors="coerce").fillna(0.0).values, 0.0)
        zero_ratio = float((y_vals == 0).mean())
        if zero_ratio >= 0.35:
            return forecast_hurdle(y_vals, interval_width=interval_width)

        use_yearly = len(train_prophet) >= 24

        train_prophet["y"] = np.sqrt(y_vals)
        m = Prophet(
            growth="flat",
            yearly_seasonality=2 if use_yearly else False,
            weekly_seasonality=False,
            daily_seasonality=False,
            seasonality_mode="additive",
            changepoint_prior_scale=0.01,
            seasonality_prior_scale=0.5,
            n_changepoints=min(25, max(1, len(train_prophet) - 2)),
            interval_width=interval_width,
        )
        m.fit(train_prophet)
        future = m.make_future_dataframe(periods=1, freq="MS")
        fcst = m.predict(future)
        p_raw = float(fcst.iloc[-1]["yhat"])
        p_low = float(fcst.iloc[-1]["yhat_lower"])
        p_up = float(fcst.iloc[-1]["yhat_upper"])

        pred = max(p_raw, 0.0) ** 2
        lower = max(p_low, 0.0) ** 2
        upper = max(p_up, 0.0) ** 2

        return float(pred), float(lower), float(upper)
    except Exception:
        pt = forecast_moving_average(train_df["y"].values)
        return pt, 0.0, pt * 1.5

def run_walk_forward_benchmark(
    series_df: pd.DataFrame,
    initial_train_size: int = 12,
    use_log_yearly: bool = False
) -> Dict[str, Any]:
    """
    Executes an expanding-window walk-forward validation across all 4 models.
    series_df must contain 'ds' (datetime) and 'y' (amount).
    """
    n_total = len(series_df)
    actuals = series_df.iloc[initial_train_size:]["y"].values
    dates = series_df.iloc[initial_train_size:]["ds"].dt.strftime("%Y-%m").values

    preds_ma, times_ma = [], []
    preds_med, times_med = [], []
    preds_snaive, times_snaive = [], []
    preds_arima, times_arima = [], []
    preds_hw, times_hw = [], []
    preds_prophet, times_prophet = [], []
    snaive_bands = []
    prophet_bands = []

    for i in range(initial_train_size, n_total):
        train_y = series_df.iloc[:i]["y"].values
        train_df = series_df.iloc[:i].copy()

        # Model A
        t0 = time.perf_counter()
        preds_ma.append(forecast_moving_average(train_y))
        times_ma.append(time.perf_counter() - t0)

        # Baseline: Expanding Median
        t0 = time.perf_counter()
        preds_med.append(forecast_expanding_median(train_y))
        times_med.append(time.perf_counter() - t0)

        # Baseline: Seasonal Naive (y_{t-12})
        t0 = time.perf_counter()
        sn_p, sn_lo, sn_hi = forecast_seasonal_naive(train_df)
        preds_snaive.append(sn_p)
        snaive_bands.append({"lower": sn_lo, "upper": sn_hi})
        times_snaive.append(time.perf_counter() - t0)

        # Model B
        t0 = time.perf_counter()
        preds_arima.append(forecast_sarima(train_y))
        times_arima.append(time.perf_counter() - t0)

        # Model C
        t0 = time.perf_counter()
        preds_hw.append(forecast_holt_winters(train_y))
        times_hw.append(time.perf_counter() - t0)

        # Model D (Honest Prophet flat / Hurdle for sparse)
        t0 = time.perf_counter()
        p, low, up = forecast_prophet(train_df, use_log_yearly=use_log_yearly)
        preds_prophet.append(p)
        prophet_bands.append({"lower": low, "upper": up})
        times_prophet.append(time.perf_counter() - t0)

    models_data = {
        "Model A: 3-Month Moving Average (Baseline)": (preds_ma, times_ma),
        "Baseline: Expanding Median": (preds_med, times_med),
        "Baseline: Seasonal Naive (y_{t-12})": (preds_snaive, times_snaive),
        "Model B: SARIMA / ARIMA(1,0,0)": (preds_arima, times_arima),
        "Model C: Holt-Winters (Damped Additive)": (preds_hw, times_hw),
        "Model D: Prophet (Flat/No-Yearly <24m) + Hurdle": (preds_prophet, times_prophet),
    }

    results = {}
    for name, (p_list, t_list) in models_data.items():
        m = calculate_metrics(actuals, np.array(p_list))
        avg_latency = float(np.mean(t_list) * 1000)
        results[name] = {
            **m,
            "latency_ms": round(avg_latency, 2),
            "predictions": [round(x, 2) for x in p_list]
        }

    return {
        "dates": list(dates),
        "actuals": [round(float(x), 2) for x in actuals],
        "seasonal_naive_typical_range": snaive_bands,
        "prophet_intervals": prophet_bands,
        "models": results
    }
