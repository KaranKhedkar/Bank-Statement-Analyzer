# FinSight AI — Time-Series Forecasting Model Comparison & Selection Report

**Component**: FinSight AI Expense Forecasting Engine (`Backend/models/`)  
**Dataset**: Real 19-Month Indian Bank Statement Series (April 2025 – October 2026, 981 Transactions, 696 Debits)  
**Validation**: Expanding-window walk-forward (12-month initial train → 7 out-of-sample 1-step-ahead test folds, `2026-04` to `2026-10`)  
**Primary Objective**: Benchmark forecasting approaches honestly against fixed simple baselines (`Seasonal Naive`, `Expanding Median`), prevent overfitting on short histories, and document the product-level solution.

---

## 1. Executive Summary

A plain, zero-tuning **1-line Seasonal Naive baseline (`y_{t-12}`)** achieves **40.70% WAPE (MAE ₹15,342.71)** on `total` while keeping uncertainty ranges honest (empirical YoY typical error bands). High-order yearly Fourier seasonality is gated to `>= 24` months to avoid overfitting short histories.

### Final Production Routing Policy (`Backend/models/forecast_model.py`)
| Data Condition | Selected Method | Why |
| :--- | :--- | :--- |
| `< 3 months` | **Weighted Moving Average (`weighted_avg`)** | Insufficient history for any statistical model |
| `zero_ratio >= 0.35` (sparse/intermittent) | **Two-Part Hurdle (`hurdle_intermittent`)** | `P(y > 0) × median(y \| y > 0)` avoids smearing zeros (<0.4 ms) |
| `12–23 months`, continuous | **Seasonal Naive (`seasonal_naive`, `confidence="low"`)** | Matches/beats overfit Fourier Prophet with empirical YoY typical error range |
| `>= 24 months`, continuous | **Prophet (`prophet_full`, `yearly_seasonality=2`, `sps=0.5`)** | Enables low-order yearly seasonality only once 2+ full annual cycles exist |
| `3–11 months`, continuous | **Prophet Flat (`prophet_basic`, `yearly_seasonality=False`)** | Regularized flat-growth `sqrt` Prophet without seasonal overfitting |

---

## 2. Empirical Walk-Forward Benchmark Results (7 Test Folds: `2026-04` to `2026-10`)

### 2.1 Total Monthly Expenditure

| Model | MAE (₹) | RMSE (₹) | WAPE (%) | Avg Latency / Fold |
| :--- | :---: | :---: | :---: | :---: |
| **Seasonal Naive (`y_{t-12}`)** *(Selected for 12–23m)* | **15,342.71** | **23,974.06** | **40.70%** | **1.50 ms** |
| Expanding Median | 34,258.13 | 51,122.76 | 90.87% | 0.06 ms |
| Prophet (Flat, No-Yearly `<24m`) | 35,564.19 | 50,600.18 | 94.33% | 161.62 ms |
| Holt-Winters (Damped Additive) | 39,013.38 | 51,729.82 | 103.48% | 14.38 ms |
| SARIMA / ARIMA(1,0,0) | 42,885.51 | 53,903.45 | 113.75% | 10.36 ms |
| 3-Month Moving Average (Baseline) | 48,942.69 | 61,308.91 | 129.82% | 0.03 ms |


#### Per-Month Trajectory (Total Spend)
| Test Month | Actual (₹) | Seasonal Naive (₹) |
| :--- | :---: | :---: |
| `2026-04` | 30,735.71 | 17,060.50 |
| `2026-05` | 5,698.21 | 5,821.00 |
| `2026-06` | 7,995.67 | 6,185.64 |
| `2026-07` | 135,263.00 | 117,010.00 |
| `2026-08` | 76,784.61 | 19,167.86 |
| `2026-09` | 4,708.04 | 17,834.95 |
| `2026-10` | 2,721.96 | 5,516.22 |

*August 2026 alone accounts for ~52% of all remaining error (`₹76,785` vs `₹19,168` in Aug 2025). Excluding August as a diagnostic check, Seasonal Naive scores `26.6%` WAPE.*

---

### 2.2 Category-Wise Benchmarks (All Models)

| Category | 3M-MA | Expanding Median | **Seasonal Naive (`y_{t-12}`)** | SARIMA | Holt-Winters | **Prophet (Flat `<24m`) / Hurdle** | Selected |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`P2P Transfers`** | 147.88% | 99.71% | **44.30%** (₹12,151) | 135.86% | 123.34% | 108.92% (Prophet flat) | **Seasonal Naive** |
| **`Food & Dining`** | 68.61% | 65.15% | **48.86%** (₹564) | 64.62% | 67.34% | 64.21% (Prophet flat) | **Seasonal Naive** |
| **`Shopping`** | 122.69% | **102.04%** (₹923) | 258.06% | 146.32% | 116.63% | 106.53% (Hurdle, 0.31 ms) | **Hurdle** |
| **`Groceries`** | 156.00% | 98.72% (₹314) | 107.61% | 132.07% | 152.11% | **94.15%** (Hurdle, 0.35 ms) | **Hurdle** |

---

## 3. What We Tested & Rejected (Engineering Rigor)

1. **High-order Fourier Prophet on 12–18m:** Rejected — ~1 parameter per calendar month causes overfitting and collapses interval calibration. Yearly seasonality is gated to `>= 24` months.
2. **Lagged Exogenous Regressors (`lag1_credit`, `lag1_debit`, `opening_proxy`, `lag1_max_credit`):** Rejected — same-month `credit` vs `debit` correlation is **`+0.9984`** (pass-through account), so strictly lagged features have correlation `≈ 0` and degraded WAPE (`42.47%–51.20%`).
3. **Croston / SBA / TSB for sparse categories:** Rejected — lost to Hurdle (`p × median`) and Expanding Median on both `Shopping` (`116–130%`) and `Groceries` (`103–138%`) because exponential means get dragged up by outliers.
4. **ADIDA rolling 3-month budgets:** Tested as a separate product helper (`forecast_rolling_3m`). On 2 non-overlapping quarters (`Apr–Jun` and `Jul–Sep 2026`), `3m mean × 3` achieved `37.11%` WAPE on `Shopping` and `34.15%` on `Groceries`. *Do not compare 3-month WAPE directly to 1-month WAPE, and treat 2 quarters as preliminary only.*

---

## 4. Uncertainty Ranges & Frozen November 2026 Holdout

With only 7 out-of-sample errors, prediction bounds are reported as **empirical typical ranges** (80th percentile of past YoY absolute errors) rather than claiming calibrated Bayesian 80% intervals.

### Frozen Holdout Predictions (Trained on `2025-04` to `2026-10`, Before Seeing Nov 2026)

| Series | Seasonal Naive Prediction | Empirical Typical Range | Expanding Median | Prophet Flat / Hurdle |
| :--- | :---: | :---: | :---: | :---: |
| **`total`** | **₹10,167.21** | `[₹0, ₹27,505]` | ₹17,060.50 | ₹21,639.77 |
| **`P2P Transfers`** | **₹3,402.01** | `[₹0, ₹29,146]` | ₹2,920.00 | ₹10,564.08 |
| **`Food & Dining`** | **₹2,334.20** | `[₹1,706, ₹2,963]` | ₹1,099.30 | ₹940.14 |
| **`Shopping`** | ₹0.00 | `[₹0, ₹1,601]` | ₹2.00 | **₹481.26** *(Hurdle)* |
| **`Groceries`** | ₹314.00 | `[₹0, ₹832]` | ₹203.00 | **₹173.85** *(Hurdle)* |

---

## 5. Product Framing Takeaways
- **Split by behaviour:** (1) detected recurring bills, (2) user-declared lump sums / pass-through P2P, and (3) everyday spend (weekly rolling median for pacing alerts).
- **20.9% of test-period spend** (`₹55,256.80 / ₹263,907.20`) falls outside the four top categories (`P2P Transfers`, `Food & Dining`, `Shopping`, `Groceries`).
- **Why not LSTM?** Only 19 monthly rows — far too small for thousands of neural network weights.
- **Data honesty:** Label `seasonal_naive` predictions on `< 24` months as `confidence="low"`.
