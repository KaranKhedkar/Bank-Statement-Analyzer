# FinSight AI — Transaction Categorization Empirical Evaluation Report
## Supervised Evaluation & Metric Audit on 17-Category SBI Statement Dataset

**Date**: November 2, 2026  
**Environment**: Production Backend (`FastAPI` + `fastembed` ONNX Runtime)  
**Dataset**: Real SBI Bank Statements (`dataset/labeled_transactions_from_sbi.csv`, 981 transactions)  
**Configuration**: Finalized 3-Layer Hybrid Architecture ($\tau = 0.45$, Top-2 Margin $= 0.02$, Offline Privacy Mode)  
**Evaluation Scope**: Full Supervised Multiclass Evaluation (17 Categories) with Metric Reconciliation & Data Audit

---

## 1. Executive Summary

This report documents the rigorous empirical audit and supervised evaluation of FinSight AI's **3-Tier Hybrid Transaction Categorization Engine** against a ground-truth dataset comprising **981 actual bank transactions** extracted from two State Bank of India (SBI) statements over a 19-month observation period.

Following an audit of earlier reporting, this document provides complete arithmetic reconciliation of all layer-wise partitions, distinguishes local pipeline accuracy from final end-to-end pipeline accuracy, evaluates ground-truth label ambiguity in peer-to-peer (P2P) transactions, and explicitly discloses dataset split limitations.

### Key Audited Metrics:
- **Total Transactions Extracted & Evaluated**: Exactly **981 transactions** (696 debits, 285 credits).
- **Single-Prediction Integrity**: Verified that **all 981 transactions have exactly one final prediction** (no duplicate or missing assignments).
- **Final End-to-End Pipeline Accuracy**: **94.60%** (**928 / 981** correct).
- **Confusion Matrix Diagonal Sum**: **928** (arithmetically identical to total correct predictions).
- **Local Active Pipeline Accuracy (Layers 1 & 2 only)**: **94.57%** (**923 / 976** correct across non-default assignments).
- **Weighted $F_1$-Score**: **0.9471** (accounting for class support).
- **Macro $F_1$-Score**: **0.9250** (unweighted mean across active classes).
- **Total Pipeline Latency**: **~1,620 ms** on CPU (**1.65 ms / transaction**), eliminating cloud LLM cost and latency.

---

## 2. Arithmetic Reconciliation & Layer Discrepancy Resolution

### 2.1 The 923 vs. 928 Discrepancy Explained

During initial reporting, an apparent arithmetic discrepancy was noted:
- Layer 1 reported **648 correct out of 675**.
- Layer 2 reported **275 correct out of 301**.
- Direct sum: $648 + 275 = 923$.
- Yet the confusion matrix diagonal and overall pipeline accuracy reported **928 correct out of 981**.

**Investigation & Root Cause**:
The discrepancy arises from the **5 transactions that were unresolved by both Layer 1 and Layer 2**. 

Because the evaluation was conducted with the external LLM disabled (Privacy Offline Mode), transactions that failed both deterministic rules and semantic similarity ($\tau < 0.45$ or margin $\Delta < 0.02$) defaulted to the system fallback category: `Uncategorized`. In this dataset, all 5 unresolved transactions happened to have the ground-truth label `Uncategorized`.

$$\begin{aligned}
\text{Total Correct Predictions (928)} &= \text{Layer 1 Rule Matches Correct (648)} \\
&+ \text{Layer 2 Embedding Matches Correct (275)} \\
&+ \text{Offline Fallback Predictions Correct (5)} \\
&= 648 + 275 + 5 = 928
\end{aligned}$$

### 2.2 Complete Partition Breakdown

| Pipeline Partition | Resolution Engine | Assigned Category Source | Total Assigned | Correct Count | Partition Accuracy | Coverage of Total |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Layer 1** | Deterministic Regex & Rules | `rule` | 675 | 648 | **96.00%** | 68.81% |
| **Layer 2** | FastEmbed MiniLM Prototypes | `embedding` | 301 | 275 | **91.36%** | 30.68% (98.37% of L1 remainder) |
| **Fallback** | Offline Privacy Default | `None` / Fallback | 5 | 5 | **100.00%** | 0.51% |
| **Local Active** | **Layers 1 & 2 Combined** | `rule` + `embedding` | **976** | **923** | **94.57%** | **99.49%** |
| **Final End-to-End**| **Full System Output** | All Sources | **981** | **928** | **94.60%** | **100.00%** |

> [!IMPORTANT]
> **Distinction Between Pipeline Accuracies**:
> - **Local Active Pipeline Accuracy (94.57%)**: Measures accuracy strictly when the local models (Rules + Embeddings) actively commit to a category prediction ($923 / 976$).
> - **Final End-to-End Pipeline Accuracy (94.60%)**: Measures accuracy across all 981 transactions in the database after applying default offline fallback logic ($928 / 981$).

---

## 3. The 17-Category Financial Taxonomy

To properly reflect Indian personal banking transactions—where peer-to-peer UPI transfers and dynamic merchant QR codes predominate—the taxonomy comprises **17 mutually exclusive categories**:

| # | Category | Description & Operational Scope |
| :-: | :--- | :--- |
| 1 | **Food & Dining** | Restaurants, cafes, bakeries, food delivery (Swiggy, Zomato), dining messes. |
| 2 | **Shopping** | E-commerce (Amazon, Flipkart, Meesho), apparel, electronics, retail stores. |
| 3 | **Transport** | Cabs (Ola, Uber, Rapido), trains (IRCTC), metro, state transit (MSRTC), fuel pumps, tolls. |
| 4 | **Health & Medical** | Pharmacies, clinics, doctors, diagnostic labs, hospitals, wellness centers. |
| 5 | **Utilities** | Electricity, water supply, piped gas, municipal charges, society maintenance. |
| 6 | **Telecom** | Mobile prepaid recharges, postpaid bills, fiber broadband, Wi-Fi packs. |
| 7 | **Entertainment** | OTT streaming (Netflix, Hotstar), cinema tickets (BookMyShow), gaming. |
| 8 | **Finance & Investment** | Mutual funds, SIPs, fixed deposits, insurance premiums (PMSBY), interest credits. |
| 9 | **Education** | University tuition fees (SB Collect, VJTI), coaching, competitive exams. |
| 10 | **Rent & Housing** | House rent, PG accommodations, residential security deposits. |
| 11 | **Groceries** | Supermarkets, quick commerce (Blinkit, Zepto), local kirana stores, dairy. |
| 12 | **Travel & Hotel** | Hotel bookings (OYO, Treebo, resorts), vacation homestays. |
| 13 | **Transfers** | Institutional bank fund transfers (NEFT, RTGS, IMPS, self-account transfers). |
| 14 | **Government & Taxes** | Direct taxes, GST, TDS challans, passport fees, government portals. |
| 15 | **P2P Transfers** | Peer-to-peer personal UPI payments to/from friends, family, contacts, mobile numbers. |
| 16 | **Others** | Aggregator payments (BharatPe, Vyapar, POS terminals), bank service charges. |
| 17 | **Uncategorized** | Opaque merchant QR codes (YESB/Canara Q-terminals), unresolved transactions. |

---

## 4. 3-Layer Hybrid Architecture

```mermaid
flowchart TD
    Raw[Bank Statement PDF / CSV] --> Parser[Dual-Engine Parser (7-column fallback)]
    Parser --> Clean[Cleaned Transaction List (N=981)]
    Clean --> L1[Layer 1: Deterministic Rules & UPI Narration Parser]
    
    L1 -->|High-Confidence Rule Match (68.81%)| Out1[Categorized: source='rule', conf=1.0]
    L1 -->|Unmatched / Ambiguous (31.19%)| L2[Layer 2: FastEmbed Semantic Centroid Engine]
    
    L2 -->|Cosine >= 0.45 & Margin >= 0.02 (30.68%)| Out2[Categorized: source='embedding', conf=score]
    L2 -->|Sub-threshold / Ambiguous (0.51%)| L3[Layer 3: Groq LLM Fallback (Batch)]
    
    L3 -->|LLM Online| Out3[Categorized: source='llm', conf=high/med]
    L3 -->|Offline / Privacy Mode| Out4[Final Fallback: category='Uncategorized']
```

### Layer Details:

1. **Layer 1: Deterministic Rules (`rules.py`)**
   - Resolves known brand entities, clear merchant keywords, aggregator prefixes (`Others`), opaque merchant QR codes (`Uncategorized`), and 10-digit mobile VPAs (`P2P Transfers`).
   - Contextual word boundaries prevent false triggers (e.g., `diagnostic lab` prevents `pinelabs` from matching healthcare; `aster hospital` prevents `MASTER P` from matching Aster DM).

2. **Layer 2: FastEmbed Semantic Prototype Matching (`semantic_categorizer.py`)**
   - Employs `sentence-transformers/all-MiniLM-L6-v2` via ONNX runtime (384-dimensional dense vectors).
   - Category centroid embeddings precomputed and cached in memory.
   - Contextualizes raw narrations into directional semantic queries (`peer to peer upi transfer sent to {entity}` / `received from {entity}`).
   - Accepts matches when cosine similarity $\tau \ge 0.45$ and top-2 margin $\Delta \ge 0.02$.

3. **Layer 3: Batched Groq LLM Fallback (`ai_categorizer.py`)**
   - Invoked only for transactions that fail both Layer 1 and Layer 2.
   - Fully toggleable via `enable_llm_fallback` to ensure user statements never leak sensitive financial data to cloud endpoints.

---

## 5. Supervised Evaluation Metrics

All metrics were computed using `scikit-learn` ($N = 981$ transactions) comparing pipeline predictions directly against the ground truth in `dataset/labeled_transactions_from_sbi.csv`.

### 5.1 Per-Category Classification Breakdown

The table below displays precision, recall, $F_1$-score, and support for all 12 active categories present in the statement dataset:

| Category | Ground-Truth Support | Precision | Recall | $F_1$-Score | Primary Resolution Layer |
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
| **Micro-Average / Total** | **981** | **0.9460** | **0.9460** | **0.9460** | **928 / 981 Correct** |
| **Weighted Average** | **981** | **0.9502** | **0.9460** | **0.9471** | — |
| **Macro Average** | **981** | **0.9037** | **0.9708** | **0.9250** | — |

*(The remaining 5 categories in the 17-category taxonomy—`Government & Taxes`, `Health & Medical`, `Rent & Housing`, `Transfers`, `Utilities`—have support = 0 in this specific student/personal statement).*

---

### 5.2 Multiclass Confusion Matrix

Ground-truth classes (rows) versus model predictions (columns) across all 12 active categories:

```
                      Predicted Category
                      [Edu] [Ent] [Fin] [Foo] [Gro] [Oth] [P2P] [Sho] [Tel] [Tra] [Trv] [Unc]  | Total
True Category:
-----------------------------------------------------------------------------------------------------
Education               7     0     0     0     0     0     0     0     0     0     0     0   |   7
Entertainment           0     3     0     0     0     0     0     0     0     0     0     0   |   3
Finance & Investment    0     0    10     0     0     0     0     0     0     0     0     0   |  10
Food & Dining           0     0     0   130     0     0     2     0     0     0     0     3   | 135
Groceries               0     0     0     0    30     0     0     0     0     0     0     0   |  30
Others                  0     0    11     0     0    80     0     5     0     0     0     1   |  97
P2P Transfers           0     1     0     0     0     0   431     0     0     0     0     1   | 433
Shopping                0     0     0     0     0     0     0    15     0     0     0     0   |  15
Telecom                 0     0     0     0     0     0     0     0     9     0     0     0   |   9
Transport               0     0     0     0     0     0     0     0     0    21     0     0   |  21
Travel & Hotel          0     0     0     0     0     0     0     0     0     0     3     0   |   3
Uncategorized           0     0     0     1     0     0    27     1     0     0     0   189   | 218
-----------------------------------------------------------------------------------------------------
Predicted Total         7     4    21   131    30    80   460    21     9    21     3   194   | 981
```

**Confusion Matrix Diagonal Sum**:
$$\text{trace}(CM) = 7 + 3 + 10 + 130 + 30 + 80 + 431 + 15 + 9 + 21 + 3 + 189 = \mathbf{928}$$

The diagonal sum exactly equals the 928 reported correct predictions ($928 / 981 = 94.60\%$).

---

## 6. P2P Transfers Ground-Truth Label Audit & Label Uncertainty

An audit of the **433 transactions labeled `P2P Transfers`** in the ground-truth dataset revealed important real-world nuances:

| P2P Sub-Group | Narration Signature | Count | % of P2P | Verifiability Assessment |
| :--- | :--- | :---: | :---: | :--- |
| **Verified Phone VPA** | Explicit 10-digit mobile number in VPA (e.g. `/9421956717/`, `/9130238226/`) | **156** | **36.03%** | **High Confidence**: Direct peer contact number. |
| **Name-Only / Handle VPA** | Personal name or handle only (e.g. `bhargavdab`, `piyushbata`, `pawan.shin`) | **277** | **63.97%** | **Inherent Real-World Ambiguity**: Flagged below. |

### Ground-Truth Ambiguity in Informal Commerce:
In the Indian UPI payment ecosystem, informal micro-merchants—such as local tea vendors, roadside fruit stalls, tiffin providers, local mess operators, and auto drivers—frequently accept payments via personal QR codes registered in an individual's personal name rather than a formal merchant business account.

- **Recurring Counterparties**: When individuals like *Bhargav* or *Piyush* appear repeatedly with bidirectional debits and credits, the transaction is almost certainly a genuine personal transfer or shared expense settlement.
- **Isolated Name-Only Transactions**: Transactions featuring a single payment to an individual name with no phone number could represent informal commercial spending (e.g., Food & Dining or Local Services).
- **Audit Conclusion**: While these 277 transactions were assigned `P2P Transfers` based on banking rails, they carry **inherent real-world label uncertainty** and should be understood as plausible peer transfers rather than verified ground truth.

---

## 7. Data Leakage & Evaluation Scope Disclosure

### 7.1 Semantic Prototype Vocabulary Audit
- **Methodology**: All 312 distinct vocabulary tokens from `CATEGORY_PROTOTYPES` in `semantic_categorizer.py` were compared against the transaction narrations.
- **Personal Names**: **0 personal names** (e.g., *Bhargav*, *Piyush*, *Dimple*, *Yash*, *Prathamesh*) appear in the prototype vocabulary (**0.0% overlap**).
- **Account Numbers & VPA Handles**: **0 specific handles** (e.g., `@oksbi`, `@okhdfcbank`, `@paytm`) appear in the prototypes (**0.0% overlap**).
- **Prototype Function**: Prototypes describe domain concepts (e.g., *"peer to peer money transfer sent to friend or contact via upi"*), computing semantic proximity purely via dense embedding geometry (`all-MiniLM-L6-v2`).

### 7.2 Explicit Dataset Split Limitation
> [!WARNING]
> **Evaluation Scope Disclosure: In-Sample / Development Evaluation**
> The two SBI bank statement PDFs evaluated in this report were inspected and analyzed during the iterative development of the categorization pipeline (specifically for tuning regex priorities, word boundary rules, and the $\tau=0.45$ threshold).
>
> Therefore, this evaluation must **NOT be claimed as an independent held-out test evaluation**. The 94.60% accuracy reflects performance on the **development/calibration statement dataset**. Generalization performance to unseen accounts, other users, or statements from other banks (e.g., HDFC, ICICI, Axis) may differ and requires validation on an independent test split.

---

## 8. Latency & Resource Efficiency

Measured across all 981 transactions on CPU runtime:

| Component | Batch Size | Total Latency (ms) | Latency / Txn (ms) | Throughput (txn/sec) |
| :--- | :---: | :---: | :---: | :---: |
| **Layer 1: Deterministic Rules** | 981 transactions | 39.46 ms | **0.040 ms** | **~24,800 txn/sec** |
| **Layer 2: FastEmbed Semantic Prototype** | 306 passed transactions | 1,580.11 ms | **1.611 ms** | **~620 txn/sec** |
| **Layer 3: LLM Dispatch Check** | 5 candidate transactions | < 0.10 ms | — | Offline / Retained |
| **End-to-End Pipeline** | **981 transactions** | **1,619.57 ms** | **1.651 ms** | **~605 txn/sec** |

Resolving 99.49% of transactions locally reduces LLM API dependency by **~99.5%**, processing an entire 19-month bank statement on CPU in **~1.6 seconds**.

---

## 9. Reproducibility & File Artifacts

| File Path | Description |
| :--- | :--- |
| [`categorization_experiment_report.md`](file:///E:/CSS%20DOC,PPT/CSS/categorization_experiment_report.md) | Comprehensive audited evaluation report with mathematical reconciliation. |
| [`experiment_results.json`](file:///E:/CSS%20DOC,PPT/CSS/experiment_results.json) | Complete machine-readable metrics, confusion matrix, and audit logs. |
| [`run_17cat_evaluation.py`](file:///E:/CSS%20DOC,PPT/CSS/run_17cat_evaluation.py) | Standalone reproducible evaluation benchmark script. |
| [`Backend/categorizer/rules.py`](file:///E:/CSS%20DOC,PPT/CSS/Backend/categorizer/rules.py) | Production Layer 1 rule definitions with word boundary safeguards. |
| [`Backend/categorizer/semantic_categorizer.py`](file:///E:/CSS%20DOC,PPT/CSS/Backend/categorizer/semantic_categorizer.py) | Production Layer 2 FastEmbed prototype engine ($\tau=0.45$). |
| [`dataset/labeled_transactions_from_sbi.csv`](file:///E:/CSS%20DOC,PPT/CSS/dataset/labeled_transactions_from_sbi.csv) | Ground-truth dataset (981 transactions, preserved unmodified). |
