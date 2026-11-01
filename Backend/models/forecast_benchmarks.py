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

def forecast_prophet(
    train_df: pd.DataFrame,
    interval_width: float = 0.80,
    use_log_yearly: bool = False
) -> Tuple[float, float, float]:
    """
    Model D: Facebook Prophet with prediction intervals (point, lower, upper).
    For high-volume continuous series (Total Spend, Transfers), applies log-stabilization
    and 2nd-order Fourier yearly harmonics to accurately capture recurring annual peaks.
    """
    if len(train_df) < 3:
        pt = forecast_moving_average(train_df["y"].values)
        return pt, 0.0, pt * 1.5
    try:
        train_prophet = train_df.copy()
        if use_log_yearly:
            train_prophet["y"] = np.log1p(train_prophet["y"])
            m = Prophet(
                yearly_seasonality=2,
                weekly_seasonality=False,
                daily_seasonality=False,
                seasonality_mode="additive",
                changepoint_prior_scale=0.01,
                interval_width=interval_width
            )
        else:
            m = Prophet(
                yearly_seasonality=False,
                weekly_seasonality=False,
                daily_seasonality=False,
                seasonality_mode="multiplicative",
                changepoint_prior_scale=0.05,
                interval_width=interval_width
            )
        m.fit(train_prophet)
        future = m.make_future_dataframe(periods=1, freq="MS")
        fcst = m.predict(future)
        p_raw = float(fcst.iloc[-1]["yhat"])
        p_low = float(fcst.iloc[-1]["yhat_lower"])
        p_up = float(fcst.iloc[-1]["yhat_upper"])
        
        if use_log_yearly:
            pred = float(np.expm1(p_raw))
            lower = float(np.expm1(p_low))
            upper = float(np.expm1(p_up))
        else:
            pred = p_raw
            lower = p_low
            upper = p_up
            
        return float(max(pred, 0.0)), float(max(lower, 0.0)), float(max(upper, 0.0))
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
    preds_arima, times_arima = [], []
    preds_hw, times_hw = [], []
    preds_prophet, times_prophet = [], []
    prophet_bands = []

    for i in range(initial_train_size, n_total):
        train_y = series_df.iloc[:i]["y"].values
        train_df = series_df.iloc[:i].copy()

        # Model A
        t0 = time.perf_counter()
        preds_ma.append(forecast_moving_average(train_y))
        times_ma.append(time.perf_counter() - t0)

        # Model B
        t0 = time.perf_counter()
        preds_arima.append(forecast_sarima(train_y))
        times_arima.append(time.perf_counter() - t0)

        # Model C
        t0 = time.perf_counter()
        preds_hw.append(forecast_holt_winters(train_y))
        times_hw.append(time.perf_counter() - t0)

        # Model D (Prophet)
        t0 = time.perf_counter()
        p, low, up = forecast_prophet(train_df, use_log_yearly=use_log_yearly)
        preds_prophet.append(p)
        prophet_bands.append({"lower": low, "upper": up})
        times_prophet.append(time.perf_counter() - t0)

    models_data = {
        "Model A: 3-Month Moving Average (Baseline)": (preds_ma, times_ma),
        "Model B: SARIMA / ARIMA(1,0,0)": (preds_arima, times_arima),
        "Model C: Holt-Winters (Damped Additive)": (preds_hw, times_hw),
        "Model D: Facebook Prophet (Tuned)": (preds_prophet, times_prophet),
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
        "prophet_intervals": prophet_bands,
        "models": results
    }
