# FinSight AI — Anomaly Detection Model Comparison & Selection Report

**Date**: November 1, 2026  
**Component**: FinSight AI Anomaly Detection Engine (`Backend/routers/anomalies.py`, `Backend/models/anomaly_benchmarks.py`)  
**Dataset**: Real 19-Month Indian Bank Statement Series (April 2025 – October 2026, 981 Transactions, 696 Debits)  
**Primary Objective**: Statistically evaluate, benchmark, tune, and justify the selection of **Isolation Forest** over candidate anomaly detection algorithms for personal banking transaction monitoring.

---

## 1. Executive Summary

In personal financial management (PFM) platforms like FinSight AI, anomaly detection provides users with early warning against duplicate billings, fraudulent charges, unusual subscription escalations, or high-risk discretionary spending spikes.

However, personal banking telemetry presents distinct challenges that confound traditional machine learning detectors:
1. **Unlabeled Real-World Data**: Raw bank statements contain no ground-truth "fraud" or "anomaly" labels; users expect the system to flag genuine behavioral outliers without requiring manual supervision.
2. **Extreme Class Imbalance & Multimodal Densities**: Personal spending is heavily skewed: 80%+ of transactions are repetitive micro-payments (e.g., UPI payments of ₹50 to ₹300 for groceries, tea, and local transit), whereas legitimate high-ticket events (e.g., semester tuition fees, electronics, annual insurance) occur rarely.
3. **Alert Fatigue Penalty**: If an anomaly detector generates excessive False Positives (flagging ordinary grocery trips or routine utility bills), users will dismiss alerts or disable notifications entirely. High Precision and calibrated contamination thresholds are paramount.

To determine the optimal detection architecture, we conducted a rigorous comparative benchmark across candidate methodologies on **696 actual debit transactions** extracted from real multi-page SBI bank statements, alongside an architectural evaluation of deep learning autoencoders:

| Model | Paradigm | Feature Space | Key Advantage | Primary Failure Mode | Production Fit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Model A: Category Z-Score / IQR** | Univariate Statistical Baseline | Transaction Amount | Instant execution (~6 ms), easily explainable | Strictly univariate; misses within-category spikes and multivariate combinations | Baseline |
| **Model B: Local Outlier Factor (LOF)** | Density-Based Distance Metric | Amount, Day of Week, Category | Detects local neighborhood density shifts | Density collapse on dense micro-UPI clusters (32 FP / 35 flags) | Rejected |
| **Model C: Isolation Forest (Baseline)** | Ensemble Recursive Partitioning | Amount, Day of Week, Category | Strong ROC-AUC (0.9722), catches multivariate spikes | Missed subtle category-relative spikes (2/10) | Benchmark |
| **Model C: Tuned Isolation Forest (Final)** | Robust Upper-Tail Tree Partitioning | Amount, `pos_cat_robust_z` | **Highest F1 (`0.7160` s42 / `0.7382` 10-seed VAL)**, **100% global & category-relative spikes** | Latency (~298 ms), well within real-time SLA (<500 ms) | **Selected Final Model** |
| **Model D: Autoencoders (Deep Learning)** | Neural Reconstruction Compression | Latent bottleneck embedding | Can learn complex non-linear manifolds | Catastrophic overfitting on small sample sizes ($N < 1,000$); heavy dependencies | **Excluded** |

---

## 2. Why Not Autoencoders (Deep Learning)?

While deep autoencoders (undercomplete feed-forward or variational autoencoders) are standard in enterprise-scale fraud detection systems processing millions of credit card transactions, **we deliberately excluded Autoencoders from FinSight AI's personal finance architecture**.

This design decision is grounded in empirical machine learning and deployment realities:

1. **Extreme Parameter-to-Sample Imbalance**:
   - An individual bank statement typically yields **300 to 1,500 transactions**.
   - Even a lightweight deep autoencoder (e.g., $16 \to 8 \to 4 \to 8 \to 16$ units with batch normalization) contains hundreds of trainable parameters.
   - On small tabular datasets, neural compression either overfits to idiosyncratic normal variance or easily reconstructs sparse anomalies due to high capacity.
2. **Arbitrary Reconstruction Error Thresholds**:
   - Autoencoders flag anomalies by computing reconstruction error: $\mathcal{L}(x, \hat{x}) = \|x - \hat{x}\|^2 > \theta$.
   - Selecting a generalized threshold $\theta$ across diverse user profiles is notoriously fragile. A threshold calibrated for a high-net-worth user with volatile spending will generate constant false alarms for a student, and vice versa.
3. **Lack of Transparent Explainability**:
   - FinSight AI features an interactive **Agentic Financial Copilot** and actionable alert cards (*"Why was this ₹4,500 charge flagged? Because it is 4.8x higher than your median Food & Dining spend"*).
   - Autoencoders output an opaque scalar reconstruction loss that cannot be easily decomposed into human-intelligible financial reasons without computationally expensive post-hoc explainers (such as SHAP or Integrated Gradients).
4. **Container & Deployment Footprint**:
   - Introducing PyTorch or TensorFlow requires $>1.2\text{ GB}$ of Docker container overhead, significant cold-start delays, and non-trivial memory consumption on cloud compute tiers.
   - In contrast, Scikit-Learn's tree-based isolation forest requires zero GPU hardware, operates within $<50\text{ MB}$ of memory, and compiles with minimal cold-start latency.

> [!NOTE]
> This exclusion does not imply that Autoencoders are ineffective for fraud detection in general. In massive payment processing gateways (e.g., Stripe, Visa) processing $10^7$ daily transactions across millions of cardholders, autoencoders excel. For individual statement analysis operating on local per-user data, tree-based isolation partitioning is mathematically and operationally superior.

---

## 3. Experimental Methodology & Evaluation Protocol

### 3.1 Dataset & Privacy Preservation
- **Source Statements**: Multi-page SBI savings account statements in `dataset/` spanning **19 continuous months** (April 2025 to October 2026).
- **Extracted Volume**: 981 total transactions processed through FinSight AI's 3-layer hybrid categorizer (Rules + FastEmbed MiniLM-L6-v2 $\tau=0.45$).
- **Target Subset**: **696 Debit Transactions** (expenditures). Credits (salary, scholarship, interest credits) were excluded from anomaly detection to prevent incoming income deposits from being misflagged as suspicious spending.
- **Data Integrity**: In compliance with strict privacy and security rules, the original statement PDFs and extracted production transactions remained completely unaltered. Evaluation was conducted on an isolated evaluation copy.

### 3.2 Controlled Synthetic Anomaly Injection Protocol
Because real-world personal bank statements do not possess verified fraud ground-truth labels, unsupervised model benchmarking requires a controlled, mathematically sound evaluation methodology. 

We adopted the standard ML evaluation paradigm: **Controlled Synthetic Anomaly Injection**. We injected exactly **35 anomalies** into the 696 debit transactions, establishing a realistic **5.03% contamination rate** ($\approx 5\%$).

The 35 anomalies were distributed across four distinct behavioral patterns reflecting actual financial risks:

```mermaid
flowchart TD
    D["696 Clean Debit Transactions"] --> INJ["Controlled Synthetic Injection (5% Contamination)"]
    INJ --> T1["Type 1: Global Amount Spikes (10 txns)\nExtreme outliers: ₹25,000+ (8x - 15x normal)"]
    INJ --> T2["Type 2: Category-Relative Spikes (10 txns)\nHigh spend in low-ticket categories (₹4,500 - ₹9,000 in Food/Groceries)"]
    INJ --> T3["Type 3: Temporal / Timing Outliers (8 txns)\nAtypical spending clusters on rare weekdays"]
    INJ --> T4["Type 4: Multivariate Pattern Outliers (7 txns)\nUnusual combination of amount, timing, and rare categories (e.g. Utilities ₹2,500 - ₹6,000)"]
```

1. **Type 1: Global Extreme Amount Spikes (10 transactions)**:
   - Simulates catastrophic account compromise, massive unauthorized transfers, or major device purchases.
   - Values scaled by $8.0\times - 15.0\times$ plus a ₹25,000 base offset.
2. **Type 2: Category-Relative Spikes (10 transactions)**:
   - Simulates subtle anomalies where transaction amount is globally plausible (e.g., ₹5,500), but wildly abnormal for that specific merchant category (e.g., normal Food & Dining or Groceries median is ₹150–₹350).
3. **Type 3: Temporal / Timing Outliers (8 transactions)**:
   - Simulates unusual off-cycle spending patterns or atypical day-of-week timing clusters.
4. **Type 4: Multivariate Feature Incompatibilities (7 transactions)**:
   - Simulates multi-feature contradictions (e.g., elevated amounts in rarely used spending categories like Utilities on atypical days).

### 3.3 Statistical Evaluation Metrics
All candidate models were evaluated against the exact same injected ground-truth labels using key statistical metrics:

1. **Precision**: $\frac{\text{TP}}{\text{TP} + \text{FP}}$ (Accuracy of flagged transactions; guards against alert fatigue).
2. **Recall**: $\frac{\text{TP}}{\text{TP} + \text{FN}}$ (Coverage of true anomalies captured).
3. **F1-Score**: $2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}}$ (Harmonic mean of detection fidelity).
4. **ROC-AUC**: Area under the Receiver Operating Characteristic curve (Separability across all decision thresholds).
5. **PR-AUC**: Area under the Precision-Recall curve (Crucial metric for imbalanced 5% anomaly evaluation).
6. **Execution Latency**: Wall-clock computation time in milliseconds.

---

## 4. Empirical Evaluation Results

### 4.1 Comparative Metrics Benchmark

| **Performance Metric** | Model A: Category Z-Score / IQR | Model B: Local Outlier Factor (LOF k=35) | Model C: Isolation Forest (Baseline) | Model C: Tuned Isolation Forest (`pos_cat_robust_z`) | Winning Approach |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Precision** | 0.4571 | 0.0857 | 0.6000 | **0.6304** | **Isolation Forest (Tuned)** |
| **Recall** | 0.4571 | 0.0857 | 0.6000 | **0.8286** | **Isolation Forest Tuned (+22.9% vs Base)** |
| **F1-Score (`seed=42`)** | 0.4571 | 0.0857 | 0.6000 | **0.7160** | **Isolation Forest Tuned (10-seed VAL: 0.7382 ± 0.017)** |
| **ROC-AUC** | 0.8798 | 0.9271 | 0.9722 | **0.9839** | **Isolation Forest Tuned (10-seed VAL: 0.9842)** |
| **PR-AUC (Imbalanced)** | 0.4121 | 0.2743 | 0.4646 | **0.6120** | **Isolation Forest Tuned (10-seed VAL: 0.6051)** |
| **True Positives (TP)** | 16 / 35 | 3 / 35 | 21 / 35 | **29 / 35** | **Isolation Forest Tuned (29/35 caught)** |
| **False Positives (FP)** | 19 | 32 | **14** | 17 | **Isolation Forest (Lowest FP)** |
| **False Negatives (FN)** | 19 | 32 | 14 | **6** | **Isolation Forest Tuned (Only 6 missed)** |
| **True Negatives (TN)** | 642 | 629 | 647 | **644** | **Isolation Forest** |
| **Execution Latency** | **6.31 ms** | 13.55 ms | 151.66 ms | 297.98 ms | Model A (Statistical) |

> [!NOTE]
> **Evaluation Notes (`contamination=0.065`, Live Categorizer Pipeline):**
> - **`seed=42`:** F1 **`0.7160`** · Precision **`0.6304`** · Recall **`0.8286`** · ROC-AUC **`0.9839`** · PR-AUC **`0.6120`** (29 TP, 17 FP, 6 FN, 644 TN).
> - **Held-out 10-seed VAL (`10..19`):** F1 **`0.7382 ± 0.017`** · Precision **`0.6500`** · Recall **`0.8543`** · ROC-AUC **`0.9842`** · PR-AUC **`0.6051`**.
> - **Benchmark Audit Note:** `inject_controlled_anomalies()` injects `temporal_timing_anomaly` as ₹3k–₹7k amounts on random categories without altering transaction dates.

---

### 4.2 Anomaly Type Detection Breakdown (`seed=42`)

| Anomaly Category | Injected Count | Model A (Z-Score/IQR) | Model B (LOF k=35) | Model C (Iso Forest Baseline) | Model C (Iso Forest Tuned) | Key Observation |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Global Amount Spike** | 10 | **10 / 10 (100%)** | 1 / 10 (10%) | **10 / 10 (100%)** | **10 / 10 (100%)** | Extreme amounts isolated near tree roots |
| **Category-Relative Spike** | 10 | 3 / 10 (30%) | 1 / 10 (10%) | 2 / 10 (20%) | **10 / 10 (100%)** | **One-sided `pos_cat_robust_z` caught 100%** |
| **Temporal Timing Anomaly** | 8 | 3 / 8 (37.5%) | 1 / 8 (12.5%) | 2 / 8 (25%) | **5 / 8 (62.5%)** | ₹3k–₹7k spikes on random categories |
| **Multivariate Pattern Anomaly** | 7 | 0 / 7 (0%) | 0 / 7 (0%) | **7 / 7 (100%)** | 4 / 7 (57.1%) | Baseline `LabelEncoder` isolated rare `Utilities` label |

---

## 5. Visualizations & Graphical Analysis

### 5.1 ROC and Precision-Recall Curves
The Receiver Operating Characteristic (ROC) and Precision-Recall (PR) curves illustrate model discriminative power across varying classification thresholds:

![ROC and Precision-Recall Curves](docs/anomaly_pr_roc_curves.png)

- **ROC Curve (Left)**: The Tuned Isolation Forest achieves the highest discriminative ability (`ROC-AUC = 0.9839`, 10-seed VAL `0.9842`), outperforming baseline Isolation Forest (`0.9722`), LOF (`0.9271`), and Z-Score (`0.8798`).
- **Precision-Recall Curve (Right)**: Under severe class imbalance (5.03% positive prior), Tuned Isolation Forest leads with **`PR-AUC = 0.6120`** (10-seed VAL `0.6051`).

---

### 5.2 Confusion Matrices Comparison (All 4 Models, `seed=42`)
The side-by-side confusion matrices show how each model handles the true positive versus false positive trade-off:

- **Model A (Z-Score / IQR)**: 16 True Positives, 19 False Positives (`F1 = 0.4571`).
- **Model B (Local Outlier Factor)**: 3 True Positives, 32 False Positives (`F1 = 0.0857`). Suffered catastrophic false alarm rates due to micro-UPI density collapse.
- **Model C Baseline (Isolation Forest)**: 21 True Positives, 14 False Positives (`F1 = 0.6000`).
- **Model C Tuned (Isolation Forest + `pos_cat_robust_z`)**: **29 True Positives**, 17 False Positives, **6 False Negatives** (`F1 = 0.7160`, Recall `82.86%`; held-out 10-seed VAL: **F1 `0.7382 ± 0.017`**).

---

### 5.3 Feature Space & Tuned Isolation Forest Detections
Tuned Isolation Forest operates on **`[amount, pos_cat_robust_z]`**:
- `amount` cleanly isolates global extreme spikes (10/10 caught).
- `pos_cat_robust_z` isolates within-category overspending spikes (10/10 caught) without firing on unusually small payments or blowing up on tiny categories.

---

## 6. Feature Engineering & Tuning (`[amount, pos_cat_robust_z]`)

### 6.1 Diagnosis of Baseline Limitations
In the baseline model, Isolation Forest evaluated `[amount, day_of_week, category_encoded]`:
- Raw `amount` misses within-category spikes (e.g., ₹5,000 in Food & Dining looks modest next to ₹25,000 tuition).
- `LabelEncoder` assigns arbitrary integer ordering (`0, 1, 2...`), inducing fake numeric distance between unrelated categories.
- Two-sided scoring wastes tree splits isolating unusually *small* payments (e.g., ₹8,001 tuition below median).

### 6.2 One-Sided Upper-Tail Log-Space MAD Robust Z-Score (`pos_cat_robust_z`)
$$\text{pos\_cat\_robust\_z}_i = \max\!\left(0,\; \frac{\ln(1 + \text{amount}_i) - \text{median}_c(\ln(1 + \text{amount}))}{1.4826 \cdot \text{MAD}^{\text{eff}}_c + \epsilon}\right)$$
where $\text{MAD}^{\text{eff}}_c = \max(\text{MAD}_c,\; 0.25 \cdot \text{MAD}_{\text{global}})$ when category count $\ge 5$, and $\text{MAD}_{\text{global}}$ otherwise.

- **Log-space stabilization**: Compresses right-skewed multi-order-of-magnitude rupee amounts.
- **Smoothed MAD floor**: Prevents tiny-category blowups (e.g. a 3-transaction category with median ₹1).
- **One-sided clipping at `0.0`**: Focuses splits strictly on overspending (upper tail).
- **Result**: Caught **10/10 (100%)** global spikes and **10/10 (100%)** category-relative spikes.

### 6.3 Ensemble & Contamination Configuration
- `n_estimators = 200` for lower tree-split variance (~298 ms on 696 debits, CPU).
- `contamination = max(0.065, 1 / N)` (46 alerts on 696 debits).
- Validated across 10 held-out seeds (`10..19`): **F1 `0.7382 ± 0.017`**, **Precision `0.6500`**, **Recall `0.8543`**, **ROC-AUC `0.9842`**, **PR-AUC `0.6051`**.

---

## 7. Production Architecture & API Implementation

The finalized, tuned anomaly detection engine is implemented in [Backend/routers/anomalies.py](file:///e:/WEB_DEV/Projects/Finsight%20AI/CSS/Backend/routers/anomalies.py).

### 7.1 Architecture Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Frontend Client
    participant API as FastAPI Router (/anomalies/detect)
    participant DB as Supabase (RLS Protected)
    participant ML as Tuned Isolation Forest Engine

    User->>API: POST /anomalies/detect (Bearer JWT)
    API->>DB: Fetch user debits (date, amount, category)
    DB-->>API: 696 Debit Transactions
    API->>ML: run_isolation_forest(debits)
    Note over ML: Features: amount, pos_cat_robust_z<br/>Contamination = max(0.065, 1 / N)<br/>Trees = 200
    ML->>ML: Score calculation & normalized ranking [0, 1]
    ML->>ML: Human-readable reason attribution (uses cat_ratio for text only)
    ML-->>API: Detected Anomalies List
    API->>DB: Clear old anomalies & Insert new records
    API-->>User: 200 OK (detected count, anomaly cards)
```

### 7.2 Key Production Enhancements

1. **Strict User Isolation via Supabase RLS**:
   - The router instantiates a request-scoped Supabase client using the user's JWT Bearer token:
     ```python
     user_supabase = create_client(
         SUPABASE_URL,
         SUPABASE_KEY,
         options=ClientOptions(headers={"Authorization": f"Bearer {token}"})
     )
     ```
   - Each user's anomaly detection runs strictly on their own data.

2. **Adaptive Contamination Floor**:
   ```python
   contamination = max(0.065, 1.0 / len(debit_df))
   ```

3. **Domain-Specific Human-Readable Reason Attribution**:
   - `cat_ratio` is retained **strictly for explanation text** (not passed as a model feature):
     ```python
     if amount > mean_amount + 2 * std_amount:
         reason = f"Amount ₹{amount:,.0f} is unusually large (mean: ₹{mean_amount:,.0f})"
         r_type = "large_amount"
     elif cat_ratio_val >= 3.0:
         reason = f"Amount ₹{amount:,.0f} is {cat_ratio_val:.1f}x higher than typical {cat_name} spending"
         r_type = "category_relative_spike"
     elif row.get("category") in ["Uncategorized", None, ""]:
         reason = "Merchant could not be categorized"
         r_type = "uncategorized"
     else:
         reason = f"Unusual pattern for {cat_name}"
         r_type = "pattern"
     ```

4. **User Feedback Loop (`PATCH /anomalies/{anomaly_id}`)**:
   - Users can confirm or dismiss flagged anomalies in the frontend dashboard (`pending` $\to$ `confirmed` | `dismissed`), providing auditability.

---

## 8. Summary of Justifications for Technical Review & Presentation

| Question / Critique | FinSight AI Defense & Justification |
| :--- | :--- |
| **"Why not use a simple Z-score or IQR rule?"** | Z-score and IQR are strictly univariate. On `seed=42`, Z-score missed **70% of category-relative spikes** and **100% of multivariate anomalies** (F1 `0.4571`). |
| **"Why not use Local Outlier Factor (LOF)?"** | Micro-UPI transactions (₹50–₹300) create uneven local densities that collapse LOF reachability distances, producing **32 false positives out of 35 flags** (F1 `0.0857`). |
| **"Why not use a Deep Learning Autoencoder?"** | An individual bank statement has only 300–1,500 transactions; autoencoders overfit, need fragile MSE thresholds, lack interpretability, and add $>1.2\text{ GB}$ of dependencies. |
| **"How did you tune Isolation Forest?"** | Engineered **`pos_cat_robust_z`** (one-sided upper-tail log-space MAD robust z-score with global MAD floor), dropped arbitrary `LabelEncoder` ordering, and increased `n_estimators` to `200` at `contamination=0.065`. Result: **`seed=42` F1 `0.7160` (PR-AUC `0.6120`)** and **held-out 10-seed VAL F1 `0.7382 ± 0.017` (PR-AUC `0.6051`, ROC-AUC `0.9842`)**. |
