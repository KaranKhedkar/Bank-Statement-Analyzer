# FinSight AI — Intelligent Financial Telemetry & Autonomous Analytics

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20(pgvector)-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Scikit-Learn](https://img.shields.io/badge/ML-Scikit--Learn-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Prophet](https://img.shields.io/badge/Forecasting-Facebook%20Prophet-008080)](https://facebook.github.io/prophet/)
[![Groq](https://img.shields.io/badge/LLM%20Inference-Groq%20(120B)-F55036)](https://groq.com/)

**FinSight AI** is a production-grade, AI-powered personal financial telemetry and intelligence platform. It converts static, unstructured bank statement PDFs and CSVs into dynamic financial telemetry, unsupervised anomaly detection, forward-looking cashflow forecasting, and conversational multi-turn intelligence.

Engineered specifically to solve the intricacies of modern Indian banking (cryptic UPI handles, multi-page borderless statements, merchant aggregators, and unstandardized narrations), FinSight AI combines deterministic heuristics, dense semantic embeddings, unsupervised tree ensembles, time-series decomposition, and agentic tool-calling into a unified financial platform.

---

## 📌 Table of Contents
1. [Key Capabilities](#-key-capabilities)
2. [Interactive UI Walkthrough](#-interactive-ui-walkthrough)
3. [End-to-End System Architecture](#-end-to-end-system-architecture)
4. [Machine Learning Pipeline & Model Selection Justification](#-machine-learning-pipeline--model-selection-justification)
   - [1. Transaction Categorization: 3-Layer Hybrid Architecture](#1-transaction-categorization-3-layer-hybrid-architecture)
   - [2. Time-Series Forecasting: Facebook Prophet Justification](#2-time-series-forecasting-facebook-prophet-justification)
   - [3. Spending Anomaly Detection: Isolation Forest Justification](#3-spending-anomaly-detection-isolation-forest-justification)
5. [Empirical Evaluation & Benchmark Summary](#-empirical-evaluation--benchmark-summary)
6. [Tech Stack](#-tech-stack)
7. [Project Directory Structure](#-project-directory-structure)
8. [Installation & Setup](#-installation--setup)
9. [API Endpoints Reference](#-api-endpoints-reference)
10. [Security, Privacy & Data Isolation](#-security-privacy--data-isolation)

---

## 🚀 Key Capabilities

* **Dual-Engine Ingestion with 7-Column Fallback**: Ingests multi-page bank statement PDFs and CSVs (SBI, HDFC, ICICI, etc.). Overcomes headerless metadata pages and borderless tables using coordinate extraction (`pdfplumber`) backed by a deterministic 7-column fallback parser to ensure 0% narration truncation.
* **3-Tier Hybrid Transaction Categorization Engine**:
  - **Layer 1 (Deterministic Rules & UPI Regex)**: Sub-millisecond matching (~0.04 ms/txn) covering ~69% of transactions with 96% accuracy.
  - **Layer 2 (FastEmbed Semantic Prototype Matching)**: Dense 384-dimensional ONNX vector scoring ($\tau \ge 0.45$, margin $\ge 0.02$) resolving 98.4% of the remainder locally on CPU.
  - **Layer 3 (Batched Groq LLM Fallback)**: Reserved strictly for edge cases (<0.51% of transactions), slashing external LLM token exposure and cost by **99.5%**.
* **17-Category Tailored Financial Taxonomy**: Models real-world Indian spending dynamics by isolating `P2P Transfers`, aggregator charges (`Others`), and opaque QR codes (`Uncategorized`) from standard categories like `Food & Dining` and `Transport`.
* **Predictive Expense Forecasting (Prophet)**: Decomposes historical trends and periodicities into monthly projections with Bayesian uncertainty intervals (`yhat_lower`, `yhat_upper`) for cashflow planning.
* **Unsupervised Spending Anomaly Detection (Isolation Forest)**: Isolates statistical spending outliers in $O(\log n)$ tree depth, capturing global amount spikes, category-relative deviations, and unusual spending frequency without supervised labels.
* **Agentic Financial Copilot & Hybrid Semantic RAG**: Multi-turn financial assistant combining dense vector retrieval (`fastembed` + Supabase `pgvector` HNSW index) with deterministic Python tools. Calculates mathematically exact summaries, simulates complex "What If" scenarios, and dynamically renders interactive Recharts widgets inline.

---

## 📸 Interactive UI Walkthrough

### Analytics & ML Dashboards
| Main Dashboard Overview | Transaction Ledger |
| :---: | :---: |
| ![Overview](docs/overview.png) | ![Transactions](docs/transactions.png) |
| **Categorical Spending Breakdown** | **Upload & Dual Ingestion** |
| ![Categories](docs/categories.png) | ![Upload Data](docs/upload_data.png) |
| **Prophet Expense Forecasting** | **Isolation Forest Anomaly Detection** |
| ![Forecast](docs/forecast.png) | ![Anomalies](docs/anomalies.png) |

### Agentic Copilot & Simulations
| Multi-Turn Conversational Copilot | Dynamic Inline Visualization |
| :---: | :---: |
| ![Conversational Copilot](docs/conversational_copilot.png) | ![Conversational Charts](docs/conversational_charts.png) |
| **"What-If" Scenario Simulation** | **Homepage Landing View** |
| ![What If Simulation](docs/what_if_simulation.png) | ![Homepage](docs/homepage.png) |

---

## 🏗 End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend (React 18 + Vite + Tailwind + Zustand)"]
        UI["User Interface (Overview, Copilot, Anomalies, Forecast, Upload)"]
        Store["Zustand Global State (useAppStore.jsx)"]
        APIClient["API Client Layer (api.js with JWT Auth Headers)"]
        UI --> Store
        Store --> APIClient
    end

    subgraph Backend["Backend API (FastAPI + Python 3.10)"]
        AuthMid["Supabase JWT Auth Middleware (RLS Context Injection)"]
        
        subgraph Routers["API Routers"]
            R_Up["/api/upload"]
            R_Anom["/api/anomalies"]
            R_Fore["/api/forecast"]
            R_Cop["/api/copilot"]
        end

        subgraph ML_Engines["Analytical & Machine Learning Pipelines"]
            Parser["Dual-Mode Parser (pdfplumber + 7-Col Table Fallback)"]
            
            subgraph CatEngine["3-Tier Hybrid Categorization Engine"]
                L1["Layer 1: Deterministic Rules & UPI Regex (0.04 ms/txn)"]
                L2["Layer 2: FastEmbed MiniLM-L6-v2 Centroids (tau=0.45)"]
                L3["Layer 3: Batched Groq LLM Fallback (Privacy Toggle)"]
                L1 -->|Unmatched 31.2%| L2
                L2 -->|Unresolved 0.5%| L3
            end
            
            IsoForest["Isolation Forest Anomaly Engine (Tuned Contamination)"]
            ProphetEng["Facebook Prophet Engine (Trend + Uncertainty Bounds)"]
            CopilotEng["Agentic Copilot Engine (Tool Calling + pgvector Semantic RAG)"]
        end
        
        AuthMid --> Routers
        R_Up --> Parser --> CatEngine
        R_Anom --> IsoForest
        R_Fore --> ProphetEng
        R_Cop --> CopilotEng
    end

    subgraph Storage["Cloud Persistence & External Services"]
        SupabaseDB[("Supabase PostgreSQL + pgvector\n- uploads\n- transactions (384-dim HNSW vector)\n- anomalies\n(Row Level Security Enabled)")]
        GroqCloud["Groq Cloud API\n(openai/gpt-oss-120b\nInference: <800ms)"]
    end

    CatEngine -->|Batch Fallback if Enabled| GroqCloud
    CopilotEng -->|Tool Execution & Synthesis| GroqCloud
    CatEngine -->|Persist Categorized Records| SupabaseDB
    IsoForest -->|Flagged Anomalies| SupabaseDB
    CopilotEng -->|Cosine Similarity <=> Search| SupabaseDB
```

---

## 🧠 Machine Learning Pipeline & Model Selection Justification

### 1. Transaction Categorization: 3-Layer Hybrid Architecture

#### The Problem:
Indian bank statements present massive volume in peer-to-peer UPI transfers (44%+) and dynamic QR POS terminals (22%+).
- **Why Pure Rules Fail**: Traditional rule/regex engines miss over 70% of transactions because local merchants, person names, and payment gateways use unstandardized aliases.
- **Why Pure LLM Fails**: Routing thousands of transactions to external LLM APIs incurs severe network latency (15–30s per statement), prohibitive token costs, and privacy exposure of personal banking data.

#### The FinSight AI Solution:
A **3-Tier Cascade Architecture**:
1. **Layer 1 (Deterministic Rules)**: High-precision regex matching for recognizable retail brands (Swiggy, Zomato, Amazon, Blinkit, IRCTC, fuel stations). Contextualized word boundaries prevent false triggers (e.g., `diagnostic lab` prevents `pinelabs` from matching healthcare; `aster hospital` prevents `MASTER P` from matching Aster DM).
2. **Layer 2 (FastEmbed Semantic Prototypes)**: Employs `all-MiniLM-L6-v2` via ONNX runtime (384-dimensional dense vectors). Precomputes category centroid vectors across domain concepts. UPI narrations are normalized into natural linguistic statements (`peer to peer upi transfer sent to {entity}`). A transaction is categorized if cosine similarity $\tau \ge 0.45$ and margin $\Delta \ge 0.02$.
3. **Layer 3 (Batched Groq LLM Fallback)**: For true edge cases unresolved by Layers 1 & 2. Completely toggleable via an offline privacy flag.

#### Empirical Verification (981 Real SBI Transactions):
- **Layer 1 Coverage**: **68.81%** (675 / 981) with **96.00% Accuracy** (648 / 675) at **0.04 ms/txn**.
- **Layer 2 Coverage**: **98.37%** of remainder resolved (301 / 306) with **91.36% Accuracy** (275 / 301) at **1.61 ms/txn**.
- **Local Active Pipeline (L1 + L2)**: **99.49% Coverage** (976 / 981) with **94.57% Accuracy** (923 / 976).
- **Final End-to-End Pipeline**: **94.60% Accuracy** (928 / 981) with **Macro $F_1 = 0.9250$** and **Weighted $F_1 = 0.9471$**.
- **LLM Dispatches**: Only **5 transactions** (<0.51%) require external LLM fallback.

---

### 2. Time-Series Forecasting: Facebook Prophet Justification

#### The Problem:
Personal bank statements typically contain short time horizons (12 to 24 monthly observations) with irregular consumer spending spikes (tuition payments, annual insurance, festival shopping).

#### Models Compared:
To justify the selection of **Facebook Prophet**, four statistical and machine learning approaches were implemented and evaluated across a 7-month test split on our 19-month bank statement dataset:

| Model | MAE (₹) | RMSE (₹) | WAPE (%) | Latency (ms) | Uncertainty Bounds? | Irregular Trend Handling |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model A: 3-Month Moving Average (Baseline)** | 48,942.69 | 61,308.91 | 129.82% | **0.03 ms** | ❌ No | ❌ Severe lag on shifts |
| **Model B: SARIMA / ARIMA(1,0,0)** | 42,885.51 | 53,903.45 | 113.75% | 5.22 ms | ⚠️ Variance-based only | ❌ Assumes stationarity |
| **Model C: Holt-Winters (Damped Additive)** | 39,013.38 | 51,729.82 | 103.48% | 13.16 ms | ❌ No | ⚠️ Rigid exponential trend |
| **Model D: Facebook Prophet (Selected)** | **15,734.79** | **24,059.08** | **41.74%** | 186.71 ms | ✅ **Native Bayesian Intervals** | ✅ **Flat growth + regularized Fourier** |

```
Forecasting Error Comparison (WAPE % - Lower is Better):
[Prophet Tuned]  ██████████ 41.74%
[Holt-Winters]   █████████████████████████ 103.48%
[SARIMA]         ████████████████████████████ 113.75%
[Moving Average] ████████████████████████████████ 129.82%
```

#### Tuned Prophet Configuration (`growth="flat"`, `sqrt` transform, `seasonality_prior_scale=0.1`):
- **Continuous series** (`n_months >= 12` & `zero_ratio < 0.35`): 6th-order yearly Fourier seasonality (`yearly_seasonality=6`), capturing recurring annual peaks (e.g. July ₹115,270 predicted vs ₹135,263 actual).
- **Sparse/short series** (`zero_ratio >= 0.35` or `n_months < 12`): disables yearly seasonality automatically to avoid overfitting one-off spikes.
- **Category-level WAPE (Prophet only):** Total **41.74%** (MAE ₹15,734.79) · P2P Transfers **45.18%** (MAE ₹12,393.38) · Food & Dining **46.02%** (MAE ₹531.07) · Groceries **98.27%** (MAE ₹312.23) · Shopping **105.39%** (MAE ₹953.55).

#### Why Facebook Prophet Was Selected:
1. **Lowest Forecasting Error**: Outperforms all baselines with the lowest MAE (₹15,734.79) and lowest WAPE (41.74%), reducing error by **61.74 percentage points** over Holt-Winters and cutting the initial Prophet error (84.30%) in half.
2. **Native Uncertainty Quantification**: Crucial for personal finance, Prophet generates Bayesian confidence intervals (`yhat_lower`, `yhat_upper`). Users can see their realistic optimistic and pessimistic monthly budget ranges.
3. **Robustness to Non-Stationary Consumer Spending**: Prophet’s piece-wise linear growth and changepoint priors adapt smoothly to sudden lifestyle adjustments or salary revisions without requiring differencing or manual variance transformations.
4. **Non-Negative Lower Bounds**: Standard ARIMA models frequently project negative spending into the future during down-trend cycles, which is mathematically invalid for personal expenses.

#### Why Not Deep Learning (LSTM / GRU / Transformers)?
- **Sample Size Scarcity**: Personal bank statements yield 12 to 24 monthly data points. LSTMs and recurrent neural networks require thousands of sequential steps to tune gating parameters effectively.
- **Extreme Overfitting**: Training multi-layer neural networks on $N < 30$ results in catastrophic memorization and poor out-of-sample generalization.
- **Black Box Nature**: LSTMs lack interpretable decomposition into base trend, holiday effects, and seasonality, making them unexplainable to consumers.

---

### 3. Spending Anomaly Detection: Isolation Forest Justification

#### The Problem:
Financial transactions do not have labeled anomaly ground truth. Spending anomalies are heterogeneous:
- *Global Amount Spikes*: ₹1,00,000 semester fees on an account averaging ₹2,000.
- *Category-Relative Spikes*: A ₹3,500 restaurant charge in an account where dining expenses never exceed ₹500.
- *Temporal Velocity Outliers*: Rapid successive transactions at 3:00 AM on a weekday.

#### Models Compared:
Four anomaly detection paradigms were implemented and evaluated across **696 actual debit transactions** containing 35 calibrated anomaly injections (5.03% contamination rate):

| Anomaly Detection Model | Precision | Recall | $F_1$-Score | ROC-AUC | PR-AUC | Latency (ms) | Category-Relative Spike Recall |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model A: Z-Score / IQR (Statistical)** | 0.4857 | 0.4857 | 0.4857 | 0.9696 | 0.4605 | **4.84 ms** | 40.0% (4/10) |
| **Model B: Local Outlier Factor (LOF)** | 0.1714 | 0.1714 | 0.1714 | 0.8588 | 0.1654 | 9.58 ms | 0.0% (0/10) |
| **Model C: Isolation Forest (Baseline)** | 0.6571 | 0.6571 | 0.6571 | 0.9666 | 0.4805 | 142.65 ms | 60.0% (6/10) |
| **Model C: Isolation Forest (Tuned)** | **0.6522** | **0.8571** | **0.7407** | **0.9804** | **0.5243** | 158.87 ms | **100.0% (10/10)** |

```
Anomaly Detection F1-Score Comparison (Higher is Better):
[Isolation Forest Tuned] ███████████████████ 0.7407
[Isolation Forest Base]  ████████████████ 0.6571
[Z-Score / IQR Baseline] ████████████ 0.4857
[Local Outlier Factor]   ████ 0.1714
```

#### Why Isolation Forest Was Selected:
1. **Superior Multidimensional Outlier Detection**: While Z-Score/IQR only evaluate single-variable amount deviations, Isolation Forest isolates anomalies across joint feature spaces (`amount`, `category_ratio`, `log_amount`, `day_of_week`, `is_weekend`).
2. **100% Detection on Category-Relative Spikes**: Unsupervised tree partitioning isolates subtle deviations (e.g. ₹3,500 dinner) that Z-Score and LOF completely miss because the absolute amount is low relative to the whole statement.
3. **Sub-Linear $O(\log n)$ Isolation Time**: Anomalous points are isolated near the root of the trees, yielding sub-160 ms scoring time for entire multi-year statements on CPU.
4. **Resilience to Varying Category Density**: Unlike LOF (which suffered a disastrous 0.1714 F1 because transaction density differs wildly between high-volume Food and low-volume Education), Isolation Forest uses recursive random partitioning independent of local density.

#### Why Not Deep Learning Autoencoders?
- **Data Volume Demands**: Autoencoders require tens of thousands of nominal transactions to learn a latent reconstruction manifold without overfitting.
- **Reconstruction Threshold Instability**: In non-stationary personal finance, normal spending shifts from month to month, causing static reconstruction MSE thresholds to either trigger massive false alarm storms or fail entirely.
- **High Compute Overhead**: Training a neural network per user session introduces significant backend GPU/CPU compute overhead compared to a lightweight tree ensemble.

---

## 📊 Empirical Evaluation & Benchmark Summary

### 1. Categorization Benchmark (17 Categories, $N = 981$ Real Transactions)

| Category | True Support | Precision | Recall | $F_1$-Score | Primary Resolution Layer |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Education** | 7 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (VJTI, SB Collect) |
| **Entertainment** | 3 | 0.7500 | 1.0000 | **0.8571** | Layer 1 (Steam, Valve, Story TV) |
| **Finance & Investment** | 10 | 0.4762 | 1.0000 | **0.6452** | Layer 1 (Interest Credit, PMSBY, FastSpring) |
| **Food & Dining** | 135 | 0.9924 | 0.9630 | **0.9774** | Layer 1 (Swiggy, Zomato, Messes, Cafes) |
| **Groceries** | 30 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Zepto, Blinkit, Dairy, Kirana) |
| **Others** | 97 | 1.0000 | 0.8247 | **0.9040** | Layer 1 (BharatPe, Vyapar, POS Terminals) |
| **P2P Transfers** | 433 | 0.9370 | 0.9954 | **0.9653** | Layer 1 (Mobile VPAs) + Layer 2 (Personal Names) |
| **Shopping** | 15 | 0.7143 | 1.0000 | **0.8333** | Layer 1 (Amazon, Meesho, Blue Dart) |
| **Telecom** | 9 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Jio Recharge, BSNL) |
| **Transport** | 21 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (MSRTC, Pune Metro, Fuel Pumps) |
| **Travel & Hotel** | 3 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Hotel Bookings, OYO) |
| **Uncategorized** | 218 | 0.9742 | 0.8670 | **0.9175** | Layer 1 (YESB/Canara Q-Codes) |
| **Overall / Micro** | **981** | **0.9460** | **0.9460** | **0.9460** | **928 / 981 Correct (94.60% Accuracy)** |
| **Weighted Average** | **981** | **0.9502** | **0.9460** | **0.9471** | — |
| **Macro Average** | **981** | **0.9037** | **0.9708** | **0.9250** | — |

*Note: The remaining 5 taxonomy classes (`Government & Taxes`, `Health & Medical`, `Rent & Housing`, `Transfers`, `Utilities`) had support = 0 in this specific student/personal statement.*

### 2. Confusion Matrix (Diagonal Sum = 928 Correct)
$$\text{trace}(CM) = 7 + 3 + 10 + 130 + 30 + 80 + 431 + 15 + 9 + 21 + 3 + 189 = \mathbf{928}$$

### 3. Latency & Throughput Benchmark
| Pipeline Stage | Evaluated Component | Batch Size | Total Latency | Latency / Txn | Throughput |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Ingestion & Parsing** | 7-Column PDF Fallback | 2 PDFs (54 pgs) | 25,015 ms | 25.50 ms | ~39 txn/sec |
| **Layer 1: Rules Engine** | Regex & UPI Pattern Matching | 981 txns | 39.46 ms | **0.040 ms** | **~24,800 txn/sec** |
| **Layer 2: FastEmbed Semantic** | `all-MiniLM-L6-v2` ONNX | 306 txns | 1,580.11 ms | **1.611 ms** | **~620 txn/sec** |
| **Layer 3: LLM Dispatch** | Groq Fallback Check | 5 txns | < 0.10 ms | — | Offline / Retained |
| **Total Categorization** | End-to-End Pipeline | **981 txns** | **1,619.57 ms** | **1.651 ms** | **~605 txn/sec** |
| **Forecasting Engine** | Prophet Model Fitting | 19 months | 132.85 ms | — | ~7.5 series/sec |
| **Anomaly Engine** | Isolation Forest Ensemble | 696 debits | 158.87 ms | 0.228 ms | ~4,380 txn/sec |

---

## 🛠 Tech Stack

### Frontend
- **Framework**: React.js (v18) via Vite
- **Styling**: Tailwind CSS with custom glassmorphism styling
- **State Management**: Zustand (lightweight decoupled reactive state)
- **Visualizations**: Recharts (dynamic balance area charts, category donuts, monthly bars)
- **Icons**: Lucide React

### Backend
- **Framework**: Python 3.10+ / FastAPI (high-concurrency asynchronous ASGI)
- **Data Engineering**: Pandas, NumPy
- **Document Scraping**: `pdfplumber`, Python `re` engine

### Machine Learning & AI
- **Semantic Embeddings**: `fastembed` (`sentence-transformers/all-MiniLM-L6-v2` via ONNX runtime)
- **Anomaly Detection**: `scikit-learn` (`IsolationForest`, `LocalOutlierFactor`)
- **Time-Series Forecasting**: Facebook `Prophet`
- **Inference LLM**: Groq Cloud SDK (`openai/gpt-oss-120b` for agentic Copilot tool-calling)

### Database & Authentication
- **Database**: Supabase (PostgreSQL 15)
- **Vector Indexing**: `pgvector` with HNSW indexing for cosine similarity retrieval
- **Security**: PostgreSQL Row-Level Security (RLS) enforcing strict tenant isolation via Supabase JWTs

---

## 📁 Project Directory Structure

```text
.
├── Backend/
│   ├── agent/                    # Groq-powered Copilot engine and tool definitions
│   │   ├── copilot_engine.py     # Multi-turn tool-calling loop & chart synthesis
│   │   ├── rag.py                # FastEmbed + Supabase pgvector hybrid retrieval
│   │   └── tools.py              # Deterministic Python financial calculation tools
│   ├── categorizer/              # 3-Layer Transaction Categorization Engine
│   │   ├── rules.py              # Layer 1: Deterministic rules & UPI VPA extraction
│   │   ├── semantic_categorizer.py # Layer 2: FastEmbed prototype centroid matcher
│   │   ├── ai_categorizer.py     # Layer 3: Groq LLM fallback batch processor
│   │   └── __init__.py           # Exported unified pipeline interface
│   ├── models/                   # Machine learning models & evaluation scripts
│   │   ├── anomaly_model.py      # Isolation Forest production implementation
│   │   ├── forecast_model.py     # Facebook Prophet production implementation
│   │   ├── anomaly_benchmarks.py # Benchmark suite (Isolation Forest vs LOF vs Z-Score)
│   │   └── forecast_benchmarks.py# Benchmark suite (Prophet vs Holt-Winters vs SARIMA)
│   ├── parsers/                  # Statement ingestion engines
│   │   ├── pdf_parser.py         # Coordinate extraction + 7-column fallback parser
│   │   └── csv_parser.py         # Delimiter-aware CSV ingestion
│   ├── routers/                  # FastAPI REST endpoints
│   │   ├── upload.py             # Statement upload & 3-layer categorization
│   │   ├── anomalies.py          # Isolation Forest anomaly scoring endpoint
│   │   ├── forecast.py           # Prophet spending projection endpoint
│   │   └── copilot.py            # Conversational Copilot & What-If simulator
│   ├── services/                 # Shared backend services
│   │   ├── embeddings.py         # FastEmbed singleton model manager
│   │   └── supabase_client.py    # User-scoped Supabase client generator
│   ├── main.py                   # FastAPI application initialization & CORS
│   └── requirements.txt          # Python dependencies
│
├── Frontend/
│   ├── src/
│   │   ├── components/           # Reusable UI widgets, navigation & chart components
│   │   ├── pages/                # Main dashboard route views
│   │   │   ├── Overview.jsx      # Financial summary & balance trajectories
│   │   │   ├── Upload.jsx        # Drag-and-drop statement ingestion
│   │   │   ├── Transactions.jsx  # Paginated, filterable transaction ledger
│   │   │   ├── Categories.jsx    # 17-category spending breakdowns
│   │   │   ├── Forecast.jsx      # Prophet monthly projections & uncertainty bounds
│   │   │   ├── Anomalies.jsx     # Outlier spending inspection & risk cards
│   │   │   └── Copilot.jsx       # Multi-turn conversational financial assistant
│   │   ├── store/                # Zustand global application state
│   │   │   └── useAppStore.jsx
│   │   └── lib/                  # Supabase client & API fetch wrappers
│   ├── index.html
│   └── package.json
│
├── dataset/                      # Real bank statement PDFs & ground-truth data
│   ├── SBI (01-04-25) (26-2-26).pdf
│   ├── SBI (27-2-26 ) (01-11-26).pdf
│   └── labeled_transactions_from_sbi.csv # 981 ground-truth labeled transactions
│
├── docs/                         # Architecture diagrams & UI screenshots
├── categorization_experiment_report.md # Comprehensive categorization evaluation report
├── forecasting_model_comparison.md     # Forecasting benchmark & Prophet justification
├── anomaly_detection_model_comparison.md# Anomaly benchmark & Isolation Forest justification
├── experiment_results.json             # Serialized categorization evaluation metrics
├── forecasting_benchmark_results.json  # Serialized forecasting benchmark metrics
├── anomaly_benchmark_results.json      # Serialized anomaly benchmark metrics
├── run_17cat_evaluation.py             # Reproducible categorization benchmark runner
├── Projectinfo.md                      # Comprehensive Technical Deep-Dive & Architecture Guide
└── README.md                           # Master repository documentation
```

---

## 💻 Installation & Setup

### Prerequisites
* **Node.js**: v18.0.0 or higher
* **Python**: v3.10 or higher
* **Supabase Project**: Active project with PostgreSQL and `pgvector` extension enabled
* **Groq API Key**: For Agentic Copilot and optional Layer 3 fallback

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/FinSight-AI.git
cd FinSight-AI
```

### 2. Backend Setup
```bash
cd Backend
# Create and activate virtual environment
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup
Open a new terminal window:
```bash
cd Frontend
npm install
```

### 4. Environment Variables Configuration

Create `.env` in `Frontend/`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Create `.env` in `Backend/`:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-or-anon-key
GROQ_API_KEY=gsk_your_groq_api_key
ENABLE_LLM_FALLBACK=false   # Set to true to enable Layer 3 online LLM calls
```

### 5. Launch the Application

**Start the FastAPI Backend:**
```bash
cd Backend
uvicorn main:app --reload --port 8000
```

**Start the React/Vite Frontend:**
```bash
cd Frontend
npm run dev
```
Navigate to `http://localhost:5173` in your browser.

---

## 🔌 API Endpoints Reference

| Endpoint | Method | Description | Primary Engine |
| :--- | :---: | :--- | :--- |
| `/api/upload` | `POST` | Uploads PDF/CSV statement, parses transactions, runs 3-layer categorization, persists records. | Dual Parser + 3-Tier Categorizer |
| `/api/transactions/{upload_id}` | `GET` | Retrieves paginated transactions for a specific upload session. | Supabase Client (RLS) |
| `/api/anomalies/detect` | `POST` | Runs Isolation Forest across user debits and returns flagged outliers with anomaly scores. | `IsolationForest` |
| `/api/forecast` | `POST` | Generates 3-to-6 month forward expense projections with upper/lower uncertainty bounds. | Facebook `Prophet` |
| `/api/copilot/chat` | `POST` | Multi-turn conversational chat with tool-calling and inline chart generation. | Groq 120B + Deterministic Tools |
| `/api/copilot/what-if` | `POST` | Simulates budget reduction and recurring investment scenarios with compound returns. | Mathematical Simulation Engine |

---

## 🔒 Security, Privacy & Data Isolation

1. **Multi-Tenant Row-Level Security (RLS)**: Every query to Supabase executes with the authenticated user's JWT. PostgreSQL RLS policies guarantee users can never view, query, or mutate another user's financial statements or transactions.
2. **Local-First Privacy Architecture**: Layers 1 and 2 of the categorization engine resolve **99.49% of transactions locally on CPU**. Personal bank statements can be categorized in 100% offline mode without transmitting private financial data to external LLMs.
3. **Zero Prototype Data Leakage**: Semantic prototype vectors contain zero statement names, personal VPA handles, or account numbers.
4. **Evaluation Transparency**: While prototypes were not trained with supervised weights, the evaluation statement PDFs were used during pipeline calibration. In adherence to scientific rigor, the 94.60% accuracy is disclosed as an in-sample development benchmark.

---

## 📄 License & Attribution

Developed as an advanced academic and industry-grade engineering project. Released under the [MIT License](LICENSE).
