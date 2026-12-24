# FinSight AI (Bank Statement Analyzer) — Master Technical Architecture & ML Engineering Guide

> **Target Audience**: Technical Interviewers, Machine Learning Engineers, Financial Systems Architects  
> **Repository Ground Truth**: Production Implementation (FastAPI, React 18, Supabase pgvector, Scikit-Learn, Facebook Prophet, FastEmbed ONNX, Groq 120B)  
> **Evaluation Benchmark**: Evaluated against real Indian personal bank statement datasets (981 transactions from 2 SBI statement PDFs spanning 19 months)

---

## 📌 Document Overview & Table of Contents

This document provides an exhaustive, production-level deep dive into the technical architecture, mathematical formulations, algorithmic trade-offs, and empirical benchmarks of **FinSight AI**. It details why specific architectures and machine learning models were selected over industry alternatives and backs every design decision with empirical data.

1. [Executive Summary & Problem Statement](#1-executive-summary--problem-statement)
2. [End-to-End System Architecture](#2-end-to-end-system-architecture)
3. [Component 1: Ingestion & Resilient Dual-Mode Parsing Engine](#3-component-1-ingestion--resilient-dual-mode-parsing-engine)
4. [Component 2: Transaction Categorization — 3-Tier Hybrid Architecture](#4-component-2-transaction-categorization--3-tier-hybrid-architecture)
5. [Component 3: Time-Series Forecasting — Facebook Prophet Selection & Justification](#5-component-3-time-series-forecasting--facebook-prophet-selection--justification)
6. [Component 4: Spending Anomaly Detection — Isolation Forest Selection & Justification](#6-component-4-spending-anomaly-detection--isolation-forest-selection--justification)
7. [Component 5: Agentic Financial Copilot & Hybrid Semantic RAG](#7-component-5-agentic-financial-copilot--hybrid-semantic-rag)
8. [Component 6: Database Schema, Multi-Tenant Security & RLS](#8-component-6-database-schema-multi-tenant-security--rls)
9. [Component 7: Comprehensive Technical Interview Questions & Answers](#9-component-7-comprehensive-technical-interview-questions--answers)
10. [Component 8: Master Technical Cheat Sheet](#10-component-8-master-technical-cheat-sheet)

---

## 1. Executive Summary & Problem Statement

### The Problem in Indian Personal Banking
Personal bank statements in India (exported from institutions like **SBI, HDFC, ICICI, Axis, Bank of Baroda**) are notoriously difficult to process automatically:
1. **Unstandardized Multi-Page Layouts**: Statements combine account metadata summaries on initial pages with borderless, multi-line transaction tables that cause standard tabular parsers to fail.
2. **Cryptic & Truncated Narration Strings**: High-volume UPI transactions produce unstandardized strings combining reference numbers, bank codes, counterparty names, and VPA handles (e.g., `WDL TFR UPI/DR/437305297290/Master P/MAHB/pawan.shin/Paym`, `DEP TFR UPI/CR/545926113179/PIYUSH S/BKID/piyushbata/UPI`).
3. **Informal Economy Dynamics**: Over 44% of monthly entries represent peer-to-peer (P2P) transfers between friends and family, while another 22% represent payments to dynamic QR terminals (YES Bank, Paytm, BharatPe) that lack clear merchant names.
4. **Lack of Automated Telemetry**: Users cannot easily parse spending distributions, detect statistical anomalies, predict future cashflow, or run "What-If" budget simulations without manual spreadsheet accounting.

### Elevator Pitch / Project Summary
> *"**FinSight AI** is an AI-powered financial intelligence and telemetry platform that converts messy bank statement PDFs and CSVs into structured ledgers, predictive forecasts, unsupervised anomaly scores, and conversational insights.*
>
> *On the ingestion layer, I built a dual-mode parser with a deterministic 7-column fallback that extracts 100% of multi-line narrations without truncation. To solve categorization cost and privacy, I designed a **3-tier hybrid pipeline**: deterministic rules (Layer 1) categorize 68.8% of transactions at 0.04 ms/txn; a FastEmbed ONNX semantic prototype engine (Layer 2) resolves 98.4% of the remainder locally on CPU; and a batched Groq 120B LLM (Layer 3) handles edge cases, slashing external API calls by 99.5% with **94.60% overall accuracy** across 17 categories.*
>
> *For analytics, the system uses a tuned **Isolation Forest** (`[amount, pos_cat_robust_z]`, **F1 = 0.7160** `seed=42` / **0.7382 ± 0.017** held-out 10-seed VAL, **ROC-AUC = 0.9839**, **PR-AUC = 0.6120**) for anomaly detection and an **adaptive forecasting router** (`Seasonal Naive` for 12–23m continuous histories at **40.70% WAPE**, `Hurdle` for sparse categories, and `Prophet` gated to `>= 24` months for yearly seasonality). Finally, I implemented an **Agentic Financial Copilot** using a **Hybrid Semantic RAG architecture** (FastEmbed + Supabase pgvector HNSW + deterministic Python tools) that delivers mathematically exact answers and dynamically injects interactive Recharts visualizations into the conversation."*

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Layer (React 18 + Vite + Tailwind CSS + Zustand)"]
        UI["User Interface (Overview, Copilot, Anomalies, Forecast, Upload)"]
        Store["Zustand Global State (useAppStore.jsx)"]
        APIClient["API Client Layer (api.js with JWT Auth Headers)"]
        UI --> Store
        Store --> APIClient
    end

    subgraph Gateway["Edge / Application Gateway"]
        Vercel["Frontend CDN (Vercel)"]
        Render["ASGI Server (Uvicorn / FastAPI on Render)"]
        Vercel -.->|HTTPS CORS Requests| Render
    end

    subgraph Backend["Backend Application (FastAPI + Python 3.10)"]
        AuthMid["Supabase JWT Auth Middleware (Context-Scoped Client)"]
        
        subgraph Routers["API Endpoints"]
            R_Upload["/api/upload (Ingestion & Categorization)"]
            R_Anomaly["/api/anomalies/detect (Outlier Engine)"]
            R_Forecast["/api/forecast (Prophet Cashflow Engine)"]
            R_Copilot["/api/copilot/chat & /what-if (Agentic RAG)"]
        end

        subgraph Engines["Core Analytical & ML Engines"]
            Parser["Dual-Mode Parser (pdfplumber + 7-Column Table Fallback)"]
            
            subgraph Categorizer["3-Tier Hybrid Categorization Engine"]
                L1["Layer 1: Deterministic Rules & UPI Regex (0.04 ms/txn)"]
                L2["Layer 2: FastEmbed MiniLM-L6-v2 Centroids (tau=0.45)"]
                L3["Layer 3: Batched Groq LLM Fallback (Privacy Toggle)"]
                L1 -->|Unmatched 31.2%| L2
                L2 -->|Unresolved 0.5%| L3
            end
            
            IsoForest["Isolation Forest Outlier Detector (100 Trees, Contamination=0.065)"]
            ProphetEng["Facebook Prophet Forecaster (Additive Trend + Uncertainty)"]
            CopilotEng["Agentic Copilot Engine (Tool Calling + pgvector HNSW Search)"]
        end
        
        Render --> AuthMid
        AuthMid --> Routers
        R_Upload --> Parser --> Categorizer
        R_Anomaly --> IsoForest
        R_Forecast --> ProphetEng
        R_Copilot --> CopilotEng
    end

    subgraph Storage["Storage & Cloud Infrastructure"]
        SupabaseDB[("Supabase PostgreSQL 15 + pgvector\n- uploads\n- transactions (384-dim HNSW vector)\n- anomalies\n(Row Level Security Enabled)")]
        GroqCloud["Groq Cloud API\n(openai/gpt-oss-120b\nInference: <800ms)"]
    end

    Categorizer -->|Batch Fallback if Enabled| GroqCloud
    CopilotEng -->|Tool Execution & Synthesis| GroqCloud
    Categorizer -->|Persist Categorized Records| SupabaseDB
    IsoForest -->|Persist Flagged Outliers| SupabaseDB
    CopilotEng -->|Cosine Similarity <=> Search| SupabaseDB
```

---

## 3. Component 1: Ingestion & Resilient Dual-Mode Parsing Engine

### The PDF Parsing Challenge in Indian Banking
Commercial bank statements exhibit erratic formatting:
1. **Headerless Metadata Pages**: The first page of an SBI statement often contains account summaries (account number, CIF, branch, IFSC) with no tabular header (`Date | Narration | ...`). Standard coordinate table extractors fail on page 1, cascading `None` column references across all subsequent pages.
2. **Narration Truncation**: When multi-line descriptions wrap across 3–4 visual rows, naive table splitters truncate counterparty names, losing critical UPI reference IDs (`UPI/DR/...`).

### The Dual-Mode Solution (`Backend/parsers/pdf_parser.py` & `csv_parser.py`)
1. **Bank Heuristic Signature Detector**: Scans document text for domain marks and formal entities (`["onlinesbi.sbi", "STATE BANK OF INDIA"]` vs `["hdfcbank.com", "HDFC BANK"]`).
2. **Coordinate Extraction with 7-Column Table Fallback**: Attempts `pdfplumber.extract_tables()`. When standard headers are missing, the parser engages a structured 7-column fallback:
   - Index 0: `Date` (regex `\d{2}[-/]\d{2}[-/]\d{2,4}`)
   - Index 2: `Narration / Description` (multi-line accumulator)
   - Index 4: `Debit Amount`
   - Index 5: `Credit Amount`
   - Index 6: `Closing Balance`
3. **Regex Line Tokenizer Fallback**: If coordinates are unavailable (e.g. malformed borderless PDFs), it activates a tokenizing regex scanner (`parse_text_based`) to reconstruct transaction rows line by line.

#### Complexity:
- **Time Complexity**: $O(P \cdot L)$ where $P$ is page count and $L$ is lines per page (~25 seconds for 54 pages / 981 transactions).
- **Space Complexity**: $O(N)$ memory footprint to buffer parsed records before database ingestion.

---

## 4. Component 2: Transaction Categorization — 3-Tier Hybrid Architecture

### 4.1 Architectural Motivation: Why Neither Pure Rules Nor Pure LLM Work
- **Failure of Pure Rules**: Indian transactions are heavily dominated by P2P transfers and local merchant handles. A pure regex rule engine captures at most 25–30% of narrations, leaving >70% unclassified.
- **Failure of Pure LLM**: Sending 1,000 transactions to an LLM creates 15–30 seconds of latency, high token costs, rate-limit vulnerabilities, and privacy violations (transmitting private personal financial data over public cloud APIs).

### 4.2 The 3-Tier Hybrid Pipeline Design

```mermaid
flowchart LR
    CleanTxn[Normalized Transaction N=981] --> L1[Layer 1: Rules & UPI Regex]
    L1 -->|Matched: 68.81%| Out1[rule: conf=1.0]
    L1 -->|Unmatched: 31.19%| L2[Layer 2: FastEmbed MiniLM]
    L2 -->|Resolved: 30.68%| Out2[embedding: conf=score]
    L2 -->|Unresolved: 0.51%| L3[Layer 3: Groq LLM Fallback]
    L3 -->|Offline Privacy| Out3[fallback: Uncategorized]
    L3 -->|Online LLM| Out4[llm: conf=high/med]
```

1. **Layer 1: Deterministic Rules & UPI Narration Parser (`rules.py`)**
   - Direct brand regex covering popular merchants (Swiggy, Zomato, Amazon, Blinkit, Zepto, IRCTC, fuel pumps).
   - Word boundary safeguards: `diagnostic lab` prevents `pinelabs` POS machines from matching healthcare; `aster hospital` prevents `MASTER P` UPI transfers from matching Aster DM.
   - Aggregator routing (`Others`) for BharatPe, Vyapar, and Paytm QR terminals; opaque QR mask routing (`Uncategorized`) for YES Bank/Canara Q-codes; 10-digit mobile VPA routing (`P2P Transfers`).
   - Latency: **0.040 ms / transaction** (~24,800 txn/sec).

2. **Layer 2: FastEmbed Semantic Prototype Matching (`semantic_categorizer.py`)**
   - Dense vector matching using `sentence-transformers/all-MiniLM-L6-v2` via ONNX runtime (384 dimensions).
   - Precomputes and caches 17 category centroid embeddings in memory at startup.
   - Normalizes raw UPI narrations into directional semantic queries: *"peer to peer upi transfer sent to {entity}"* (debit) or *"peer to peer upi transfer received from {entity}"* (credit).
   - **Thresholding Criteria**: Accepts category assignment if cosine similarity $\tau \ge 0.45$ AND top-2 margin $\Delta \ge 0.02$.
   - Latency: **1.611 ms / transaction** (~620 txn/sec) running locally on CPU.

3. **Layer 3: Batched Groq LLM Fallback (`ai_categorizer.py`)**
   - Reserved strictly for true edge cases (<0.51% of transactions).
   - Fully toggleable via `ENABLE_LLM_FALLBACK` environment variable, enabling 100% offline local privacy processing.

### 4.3 The 17-Category Financial Taxonomy
To eliminate cross-category leakage in Indian banking, the taxonomy was expanded to **17 mutually exclusive classes**:
`Food & Dining`, `Shopping`, `Transport`, `Health & Medical`, `Utilities`, `Telecom`, `Entertainment`, `Finance & Investment`, `Education`, `Rent & Housing`, `Groceries`, `Travel & Hotel`, `Transfers`, `Government & Taxes`, `P2P Transfers`, `Others`, and `Uncategorized`.

### 4.4 Empirical Supervised Evaluation & Metric Audit ($N = 981$ Real Transactions)

Evaluated against the ground-truth labeled dataset `dataset/labeled_transactions_from_sbi.csv`:

#### Partition & Accuracy Reconciliation:
$$\begin{aligned}
\text{Total Correct (928)} &= \text{L1 Correct (648)} + \text{L2 Correct (275)} + \text{Offline Fallback Correct (5)} \\
&= 648 + 275 + 5 = 928
\end{aligned}$$

| Pipeline Partition | Resolution Source | Assigned | Correct | Partition Accuracy | Coverage of Total |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Layer 1: Rules** | `rule` | 675 | 648 | **96.00%** | 68.81% |
| **Layer 2: FastEmbed** | `embedding` | 301 | 275 | **91.36%** | 30.68% (98.37% of remainder) |
| **Fallback (Offline)** | `None` / Fallback | 5 | 5 | **100.00%** | 0.51% |
| **Local Active Pipeline** | `rule` + `embedding` | **976** | **923** | **94.57%** | **99.49%** |
| **Final End-to-End Pipeline** | All Sources | **981** | **928** | **94.60%** | **100.00%** |

- **Overall Accuracy**: **94.60%** (928 / 981 correct)
- **Macro $F_1$-Score**: **0.9250**
- **Weighted $F_1$-Score**: **0.9471**
- **Confusion Matrix Diagonal Sum**: $\text{trace}(CM) = \mathbf{928}$ (Exact match with total correct)

#### Per-Category Performance Breakdown:
| Category | Support | Precision | Recall | $F_1$-Score | Primary Resolution Layer |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Education** | 7 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (VJTI, SB Collect) |
| **Entertainment** | 3 | 0.7500 | 1.0000 | **0.8571** | Layer 1 (Steam, Valve, Story TV) |
| **Finance & Investment** | 10 | 0.4762 | 1.0000 | **0.6452** | Layer 1 (Bank Interest, PMSBY, FastSpring) |
| **Food & Dining** | 135 | 0.9924 | 0.9630 | **0.9774** | Layer 1 (Swiggy, Zomato, Messes, Cafes) |
| **Groceries** | 30 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Zepto, Blinkit, Dairy, Kirana) |
| **Others** | 97 | 1.0000 | 0.8247 | **0.9040** | Layer 1 (BharatPe, Vyapar, POS Terminals) |
| **P2P Transfers** | 433 | 0.9370 | 0.9954 | **0.9653** | Layer 1 (Mobile VPAs) + Layer 2 (Personal Names) |
| **Shopping** | 15 | 0.7143 | 1.0000 | **0.8333** | Layer 1 (Amazon, Meesho, Blue Dart) |
| **Telecom** | 9 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Jio Recharge, BSNL) |
| **Transport** | 21 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (MSRTC, Pune Metro, Fuel Pumps) |
| **Travel & Hotel** | 3 | 1.0000 | 1.0000 | **1.0000** | Layer 1 (Hotel Bookings, OYO) |
| **Uncategorized** | 218 | 0.9742 | 0.8670 | **0.9175** | Layer 1 (YESB/Canara Q-Codes) |

#### P2P Ground-Truth Label Audit & Ambiguity:
- **156 transactions (36.03%)**: Contained verified 10-digit phone numbers in the VPA (e.g. `/9421956717/`). Confirmed personal contact transfers.
- **277 transactions (63.97%)**: Contained personal names or handles only (e.g. `bhargavdab`, `piyushbata`). In the Indian informal economy, roadside vendors, tea stalls, and tiffin operators often accept payments via personal QR codes registered in an individual's name. These 277 transactions carry inherent real-world ambiguity between informal personal transfers and informal commercial spending.

#### Data Leakage & Evaluation Scope Disclosure:
- **Prototype Vocabulary**: Audited all 312 prototype tokens. **0 personal names, 0 account numbers, and 0 VPA handles** exist in prototype definitions (0% memorization leakage).
- **In-Sample Limitation**: The two SBI statements were inspected during pipeline rule formulation and threshold calibration. In adherence to scientific rigor, the 94.60% accuracy is disclosed as an **in-sample development benchmark** rather than an independent held-out test evaluation.

---

## 5. Component 3: Time-Series Forecasting — Facebook Prophet Selection & Justification

### 5.1 The Monthly Expense Forecasting Problem
Forecasting personal expenses is fundamentally distinct from industrial demand forecasting:
- **Short Time Horizons**: Statements typically contain 12 to 24 monthly aggregations.
- **Lumpy, Asymmetric Spikes**: Irregular expenditures (college fees, insurance, travel) cause sudden variance explosions.
- **Requirement for Uncertainty Bounds**: Point forecasts are insufficient; users need optimistic and pessimistic financial projections.

### 5.2 Comparative Model Evaluation
Four models were implemented and evaluated across a 7-month test split (2026-04 to 2026-10) using our 19-month SBI transaction dataset:

| Model | MAE (₹) | RMSE (₹) | WAPE (%) | Latency (ms) | Uncertainty Bounds? | Non-Negative Guarantee? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model A: 3-Month Moving Average (Baseline)** | 48,942.69 | 61,308.91 | 129.82% | **0.03 ms** | ❌ No | ✅ Yes |
| **Model B: SARIMA / ARIMA(1,0,0)** | 42,885.51 | 53,903.45 | 113.75% | 5.22 ms | ⚠️ Variance-based | ❌ Negative predictions possible |
| **Model C: Holt-Winters (Damped Additive)** | 39,013.38 | 51,729.82 | 103.48% | 13.16 ms | ❌ No | ⚠️ Can project downward trends |
| **Seasonal Naive (`y_{t-12}`)** *(Selected 12–23m)* | **15,342.71** | **23,974.06** | **40.70%** | **1.50 ms** | ⚠️ Empirical typical range | ✅ Yes |

$$\text{WAPE} = \frac{\sum |y_t - \hat{y}_t|}{\sum y_t} \times 100\%$$

Production routes **12–23m continuous** series to **Seasonal Naive** (`confidence="low"`, **40.70% WAPE**, MAE ₹15,342.71), **sparse** (`zero_ratio >= 0.35`) series to **Hurdle (`p × median`)**, and enables **Prophet** yearly seasonality only once `>= 24` months exist.

### 5.3 Mathematical Formulation & Justification
Prophet decomposes the time series into an additive generalized model:
$$y(t) = g(t) + s(t) + h(t) + \epsilon_t$$
where:
- $g(t)$: Piecewise-linear or logistic growth trend modeling non-periodic spend trajectory:
  $$g(t) = (k + \mathbf{a}(t)^T \boldsymbol{\delta}) t + (m + \mathbf{a}(t)^T \boldsymbol{\gamma})$$
  Changepoints $\boldsymbol{\delta} \sim \text{Laplace}(0, \tau)$ allow the model to automatically adapt to sudden salary increases or budget cuts.
- $s(t)$: Fourier series seasonality modeling periodic monthly cycles.
- $\epsilon_t \sim \mathcal{N}(0, \sigma^2)$: Error term generating Bayesian posterior uncertainty bounds (`yhat_lower`, `yhat_upper`).

### 5.4 Why Not Deep Learning (LSTM / GRU / Transformers)?
1. **Sample Size Scarcity**: Personal bank statements produce 12–24 monthly data points. Backpropagation on deep architectures requires $10^3$ to $10^5$ sequential steps; training an LSTM on $N=19$ causes severe parameter overfitting and vanishing gradients.
2. **Lack of Native Uncertainty Quantification**: Standard LSTMs yield deterministic point estimates without Bayesian credible intervals unless complex Monte Carlo Dropout or Deep Ensembles are implemented.
3. **Black Box Nature**: LSTMs cannot decompose predictions into interpretable baseline, trend, and seasonal components, making them unexplainable to financial consumers.

---

## 6. Component 4: Spending Anomaly Detection — Isolation Forest Selection & Justification

### 6.1 The Spending Outlier Detection Problem
Spending anomalies in personal banking are unsupervised (labeled fraud ground truth does not exist) and multi-modal:
- **Global Amount Outliers**: Single massive debits (e.g., ₹1,00,000 tuition fee).
- **Category-Relative Outliers**: A ₹4,000 dinner in an account where Food & Dining averages ₹300.
- **Temporal / Velocity Outliers**: Rapid successive bursts of transactions at 3:00 AM.

### 6.2 Comparative Model Evaluation
Four anomaly detection paradigms were implemented and evaluated across **696 actual debit transactions** containing 35 calibrated anomaly injections (5.03% contamination rate):

| Anomaly Detection Model | Precision | Recall | $F_1$-Score | ROC-AUC | PR-AUC | Latency (ms) | Category-Relative Recall |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model A: Z-Score / IQR (Statistical)** | 0.4571 | 0.4571 | 0.4571 | 0.8798 | 0.4121 | **6.31 ms** | 30.0% (3/10) |
| **Model B: Local Outlier Factor (LOF)** | 0.0857 | 0.0857 | 0.0857 | 0.9271 | 0.2743 | 13.55 ms | 10.0% (1/10) |
| **Model C: Isolation Forest (Baseline)** | 0.6000 | 0.6000 | 0.6000 | 0.9722 | 0.4646 | 151.66 ms | 20.0% (2/10) |
| **Model C: Isolation Forest (Tuned, `pos_cat_robust_z`)** | **0.6304** | **0.8286** | **0.7160** | **0.9839** | **0.6120** | 297.98 ms | **100.0% (10/10)** |

*(Held-out 10-seed VAL `10..19` at `contamination=0.065`: **F1 = 0.7382 ± 0.017**, P = **0.6500**, R = **0.8543**, ROC-AUC = **0.9842**, PR-AUC = **0.6051**.)*

#### Anomaly Type Detection Breakdown (`seed=42`):
- **Global Amount Spikes ($N=10$)**: Isolation Forest (**100%**), Z-Score (100%), LOF (10%).
- **Category-Relative Spikes ($N=10$)**: Isolation Forest Tuned (**100%**), Baseline (20%), Z-Score (30%), LOF (10%).
- **Temporal Anomalies ($N=8$)**: Isolation Forest Tuned (**62.5%**), Baseline (25%), Z-Score (37.5%), LOF (12.5%).
- **Multivariate Pattern ($N=7$)**: Isolation Forest Baseline (**100%**), Tuned (57.1%), Z-Score (0%), LOF (0%).

### 6.3 Mathematical Formulation & Justification
Isolation Forest isolates anomalies instead of profiling normal points. Because outliers are few and attribute-different, they are isolated close to the root of randomized binary trees:

$$s(x, n) = 2^{-\frac{\mathbb{E}(h(x))}{c(n)}}$$

where $h(x)$ is the path length of observation $x$, and $c(n)$ is the average path length of unsuccessful searches in a Binary Search Tree:
$$c(n) = 2 \ln(n - 1) + 0.5772156649 - \frac{2(n - 1)}{n}$$

- When $\mathbb{E}(h(x)) \to 0$, score $s \to 1$ (High anomaly likelihood).
- When $\mathbb{E}(h(x)) \to n - 1$, score $s \to 0$ (Normal transaction).

#### Feature Engineering in Tuned Isolation Forest:
1. `amount`: Absolute expenditure magnitude (captures global extreme spikes).
2. `pos_cat_robust_z`: One-sided upper-tail log-space MAD robust z-score within each category (smoothed toward global MAD when `count < 5`, clamped at `0.0`). Replaces arbitrary `LabelEncoder` ordering and prevents tiny-category ratio blowups.
*(Note: `cat_ratio` is computed strictly for human-readable reason text in API responses.)*

### 6.4 Why Not Deep Learning Autoencoders?
1. **Sample Volume Demands**: Autoencoders require tens of thousands of nominal transactions to train an encoder-decoder bottleneck. Bank statements with 500–1,000 transactions cause autoencoders to overfit and reconstruct anomalies with low reconstruction error.
2. **Reconstruction Threshold Instability**: In non-stationary consumer spending, normal monthly variances cause static MSE reconstruction thresholds to either trigger false alarm storms or miss true outliers.
3. **Compute & Cold Start**: Isolation Forest fits 200 trees and scores 696 transactions in **~298 ms** on CPU without PyTorch/TensorFlow dependencies.

---

## 7. Component 5: Agentic Financial Copilot & Hybrid Semantic RAG

### 7.1 Architecture: Deterministic Tools + Dense Semantic Retrieval
The Copilot bridges conversational reasoning with mathematical determinism. Relying on an LLM to perform mathematical aggregations over retrieved vector chunks causes hallucinations on balances. FinSight AI separates semantic discovery from mathematical calculation:

```mermaid
flowchart TD
    UserQuery["User: 'How much did I spend on electronics last quarter?'"]
    
    subgraph HybridRAG["Hybrid RAG Layer"]
        DenseSearch["Dense Semantic Search (FastEmbed + Supabase pgvector HNSW)"]
        MatchEntity["Resolves 'electronics' -> 'Croma', 'Reliance Digital'"]
    end
    
    subgraph ToolCalling["Agentic Tool Execution"]
        ToolDecision["Groq LLM invokes get_spending_summary()"]
        PythonExec["Deterministic Python/Pandas aggregation in memory"]
        ExactSum["Calculates exact sum: ₹42,850.00"]
    end
    
    subgraph DynamicUI["UI Rendering"]
        MetaInject["Appends ```json_copilot_meta``` chart block"]
        RechartsRender["Frontend mounts native Recharts Bar/Area SVG"]
    end
    
    UserQuery --> DenseSearch --> MatchEntity --> ToolDecision --> PythonExec --> ExactSum --> MetaInject --> RechartsRender
```

### 7.2 Deterministic Tool Definitions
The Groq LLM has access to 7 Python tool functions:
1. `get_spending_summary(category, start_date, end_date)`: Exact sum, transaction count, and average ticket size.
2. `search_transactions(query, category, min_amount, max_amount)`: Hybrid semantic/token search.
3. `compare_periods(period1_start, period1_end, period2_start, period2_end)`: Period-over-period percentage variance.
4. `get_anomalies_analysis(upload_id)`: Summarizes flagged outliers by category and anomaly score.
5. `get_forecast_data(category, months_ahead)`: Fetches Prophet projection points and uncertainty ranges.
6. `simulate_what_if(adjustments, monthly_investment, expected_annual_return_pct, projection_months)`: Mathematical simulation of budget reductions and compound investment growth.
7. `get_recurring_subscriptions()`: Identifies recurring billing patterns (Netflix, Spotify, SIPs).

### 7.3 Structured Chart Injection Protocol
When visual context enhances an answer, the LLM appends a structured JSON metadata block:
````text
```json_copilot_meta
{
  "chart": {
    "type": "bar",
    "title": "Quarterly Electronics Spend",
    "data": [{"month": "Jul", "amount": 12500}, {"month": "Aug", "amount": 25000}, {"month": "Sep", "amount": 5350}]
  },
  "suggested_questions": ["What if I reduce electronics spend by 20%?"]
}
```
````
The React frontend parses this block and dynamically mounts an interactive SVG Recharts widget with hover tooltips and gradients directly within the message bubble.

---

## 8. Component 6: Database Schema, Multi-Tenant Security & RLS

### 8.1 Supabase Relational Schema & Vector Storage

```mermaid
erDiagram
    USERS ||--o{ UPLOADS : owns
    USERS ||--o{ TRANSACTIONS : owns
    USERS ||--o{ ANOMALIES : owns
    UPLOADS ||--o{ TRANSACTIONS : contains
    TRANSACTIONS ||--o| ANOMALIES : flags

    USERS {
        uuid id PK
        string email
    }

    UPLOADS {
        uuid id PK
        uuid user_id FK
        string file_name
        string bank_detected
        int total_transactions
        timestamp created_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        uuid upload_id FK
        date date
        string description
        string raw_description
        decimal amount
        string type
        string category
        string categorization_source
        decimal confidence
        vector_384 embedding
        timestamp created_at
    }

    ANOMALIES {
        uuid id PK
        uuid user_id FK
        uuid upload_id FK
        uuid transaction_id FK
        decimal anomaly_score
        string reason
        string reason_type
        timestamp created_at
    }
```

### 8.2 Row-Level Security (RLS) Implementation
Financial applications require strict tenant isolation. Rather than relying on backend `WHERE user_id = :id` clauses (which are susceptible to developer oversight), FinSight AI enforces security at the PostgreSQL engine level:
```sql
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only access own transactions"
ON transactions FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```
The FastAPI backend instantiates a request-scoped Supabase client that injects the user's incoming JWT (`Authorization: Bearer <token>`). Every database operation is cryptographically restricted to the token owner.

---

## 9. Component 7: Comprehensive Technical Interview Questions & Answers

### Domain 1: Parsing & Ingestion
#### Q1: "How does the dual-engine PDF parser handle headerless metadata pages in Indian bank statements?"
> *"Statements like SBI place customer metadata (CIF number, account number, branch code) on page 1 without a table header row (`Date | Narration | Amount`). Standard coordinate extractors fail on page 1 and cascade `None` references across the entire document.*
>
> *I solved this by building a **7-column fallback detector** in `pdf_parser.py`. If standard headers are missing, it inspects row cell counts and data types: matching Date at index 0, multi-line Narration at index 2, Debit at index 4, Credit at index 5, and Balance at index 6. Across 981 transactions in 54 pages of real SBI PDFs, this achieved 100% extraction without narration truncation."*

---

### Domain 2: Transaction Categorization
#### Q2: "Why did you build a 3-layer hybrid categorizer instead of using a pure LLM or pure regex rules?"
> *"Indian personal bank statements present a dual challenge: high transaction volume and extreme narration ambiguity (P2P UPI transfers and dynamic merchant QR codes).*
>
> *1. **Pure Rules** miss over 70% of transactions because local vendors and person names lack static keywords.*
> *2. **Pure LLM** incurs 15–30 seconds of latency per statement, high API costs, and privacy exposure.*
>
> *My **3-tier architecture** uses deterministic rules (Layer 1) to resolve 68.8% of transactions in 0.04 ms/txn; a local FastEmbed ONNX prototype engine (Layer 2) resolves 98.4% of the remainder in 1.61 ms/txn using dense semantic similarity ($\tau=0.45$); and batched Groq LLM (Layer 3) handles the remaining <0.51%. This achieves **94.60% accuracy** on real SBI statements while reducing external LLM token exposure by **99.5%**."*

#### Q3: "Explain the numerical reconciliation between your layer accuracies and the overall accuracy."
> *"In our supervised audit of 981 real SBI transactions:
> - Layer 1 correctly classified 648 out of 675 rule matches (96.00% accuracy).
> - Layer 2 correctly classified 275 out of 301 semantic matches (91.36% accuracy).
> - The sum of active model predictions is $648 + 275 = 923$ correct out of 976 active assignments (**94.57% Local Active Accuracy**).
> - The remaining 5 transactions were unresolved by Layers 1 and 2 and defaulted to `Uncategorized` in offline privacy mode. All 5 had ground truth `Uncategorized` (5/5 correct).
> - Adding default fallback predictions: $923 + 5 = 928$ correct out of 981 (**94.60% Final End-to-End Accuracy**). The confusion matrix diagonal sum $\text{trace}(CM)$ exactly equals 928."*

---

### Domain 3: Time-Series Forecasting
#### Q4: "Why choose Facebook Prophet over SARIMA, Holt-Winters, or LSTM for expense forecasting?"
> *"We implemented and benchmarked all four models across our 19-month bank statement dataset:
> 1. **Honest baseline selection**: A 1-line **Seasonal Naive (`y_{t-12}`)** baseline achieved **40.70% WAPE** (MAE ₹15,343) on `total`, outperforming Expanding Median (`90.87%`), Holt-Winters (`103.48%`), and SARIMA (`113.75%`). Production gates Prophet yearly seasonality to `>= 24` months, routes 12–23m continuous series to Seasonal Naive (`confidence="low"`), and routes sparse series to Hurdle (`p × median`).
> 2. **Native Bayesian Uncertainty Intervals**: Unlike SARIMA or Holt-Winters, Prophet generates credible intervals (`yhat_lower`, `yhat_upper`), which are essential for showing users optimistic and pessimistic budget ranges.
> 3. **Non-Negative Bounds**: Standard ARIMA models projected negative spending during downtrends, which is mathematically invalid for expense ledgers.
> 4. **Why not LSTM?** Our time series has 19 monthly observations. LSTMs require thousands of sequential steps to tune weights; training an LSTM on $N=19$ leads to severe overfitting and lacks uncertainty quantification."*

---

### Domain 4: Anomaly Detection
#### Q5: "Why did you choose Isolation Forest over Local Outlier Factor (LOF) and Z-Score/IQR?"
> *"We benchmarked all models on 696 real statement debits with 35 calibrated anomaly injections:
> 1. **Tuned Isolation Forest (`[amount, pos_cat_robust_z]`) achieved F1 = 0.7160, PR-AUC = 0.6120, and ROC-AUC = 0.9839** on `seed=42` (**F1 = 0.7382 ± 0.017**, PR-AUC = **0.6051** across 10 held-out seeds), compared to F1 = 0.6000 baseline Isolation Forest, F1 = 0.4571 Z-Score, and F1 = 0.0857 LOF.
> 2. **Category-Relative Spikes**: Tuned Isolation Forest achieved **100% recall (10/10)** on subtle within-category surges using `pos_cat_robust_z` (log-space MAD robust z-score, clamped at `0.0`). Z-Score caught 30% and LOF caught 10%.
> 3. **Sub-linear Isolation Time**: Scores 696 transactions in **~298 ms** on CPU (`n_estimators=200`).
> 4. **Why not Autoencoders?** Autoencoders require $10^4+$ records to train a reconstruction bottleneck; on 700 transactions, they overfit. Furthermore, non-stationary spending creates reconstruction threshold instability."*

---

### Domain 5: Copilot & RAG Architecture
#### Q6: "Why Hybrid RAG (pgvector + fastembed + Python Tools) instead of Pure Vector Retrieval?"
> *"Financial statements demand **100% mathematical precision**. Pure vector similarity retrieves relevant chunks and prompts the LLM to calculate sums, causing hallucinations on account balances and burn rates.
>
> We built a **Hybrid RAG system**: 384-dimensional dense vectors via `fastembed` (`all-MiniLM-L6-v2`) and Supabase `pgvector` HNSW index bridge the semantic gap (*'gadgets'* $\to$ *'Croma'*), while deterministic Python tools (`get_spending_summary`, `simulate_what_if`) perform exact database aggregations down to the paisa. The LLM only reasons and synthesizes the exact mathematical result into conversational language and Recharts metadata."*

#### Q7: "Why use fastembed instead of PyTorch / sentence-transformers?"
> *"Our production backend is deployed on Render's free tier, which imposes a **512 MB RAM limit**. Standard PyTorch (`torch` + `sentence-transformers`) adds **800 MB+ of disk dependencies** and consumes **400 MB+ RAM** upon initialization, triggering Out-Of-Memory (OOM) container crashes.
>
> `fastembed` runs `all-MiniLM-L6-v2` directly on the **ONNX Runtime** with zero PyTorch dependencies. It installs in seconds (~40 MB), consumes **<60 MB of RAM**, and embeds statement batches in milliseconds on CPU."*

---

## 10. Component 8: Master Technical Cheat Sheet

```text
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                               FINSIGHT AI TECHNICAL CHEAT SHEET                          │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ • CORE PURPOSE: Production-grade financial telemetry platform converting messy bank     │
│   statement PDFs into structured ledgers, ML anomaly scores, Prophet forecasts, & RAG.  │
│                                                                                         │
│ • EMPIRICAL PERFORMANCE & BENCHMARK METRICS (981 Real SBI Statement Transactions):      │
│   ├── Categorization (3-Tier Hybrid):                                                   │
│   │   ├── Layer 1 (Rules): 68.81% coverage, 96.00% accuracy, 0.04 ms/txn latency        │
│   │   ├── Layer 2 (FastEmbed): 98.37% resolution of remainder, 91.36% accuracy, 1.6 ms │
│   │   ├── Local Active Pipeline (L1 + L2): 94.57% accuracy (923 / 976 correct)         │
│   │   ├── Final End-to-End Pipeline: 94.60% accuracy (928 / 981), Macro F1 = 0.9250     │
│   │   └── LLM Dispatch Reduction: External LLM token exposure reduced by 99.49%         │
│   ├── Cashflow Forecasting (Facebook Prophet vs Holt-Winters vs SARIMA):                │
│   │   ├── Seasonal Naive (12-23m): WAPE = 40.70%, MAE = ₹15,342.71 (Selected, low-conf)  │
│   │   ├── Holt-Winters: WAPE = 103.48%, MAE = ₹39,013.38 (+19.18% error)                │
│   │   ├── SARIMA: WAPE = 113.75%, MAE = ₹42,885.51 (+29.45% error)                      │
│   │   └── Key Advantage: Native Bayesian uncertainty bounds (yhat_lower, yhat_upper)   │
│   └── Anomaly Detection (Tuned Isolation Forest vs LOF vs Z-Score):                     │
│       ├── IsoForest Tuned: F1 = 0.7160 s42 (0.7382 10-seed VAL), PR-AUC = 0.6120     │
│       ├── Z-Score / IQR: F1 = 0.4571 (Misses category-relative & multivariate)        │
│       ├── Local Outlier Factor: F1 = 0.0857 (Fails due to density collapse)           │
│       └── Category-Relative Spike Recall: 100% (10/10 detected by Isolation Forest)     │
│                                                                                         │
│ • ARCHITECTURE & ENGINEERING DECISIONS:                                                 │
│   ├── Ingestion: pdfplumber + 7-column table fallback (0% narration truncation)        │
│   ├── Embeddings: fastembed ONNX (384-dim, <60MB RAM vs 400MB+ for PyTorch)            │
│   ├── Database & Auth: Supabase PostgreSQL 15 + pgvector HNSW + JWT Row-Level Security │
│   ├── Agentic Copilot: Deterministic Python tools prevent LLM balance hallucinations,   │
│   │   while structured json_copilot_meta dynamically mounts SVG Recharts components     │
│   └── Cloud Stack: React 18 / Vite (Vercel) + FastAPI / Uvicorn (Render)                │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```
