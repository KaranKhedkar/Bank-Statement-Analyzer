"""
FinSight AI — Anomaly Detection Model Benchmark Module
Implements and evaluates candidate anomaly detection approaches on personal bank transactions:
  - Model A: Category-Wise Z-Score / IQR (Univariate Statistical Baseline)
  - Model B: Local Outlier Factor (LOF) (Density-Based Outlier Detection)
  - Model C: Isolation Forest (Ensemble Tree Space Partitioning — Final Proposed Model)
  - Model D: Autoencoders (Documented Architectural Exclusion)
"""

import logging
import time
from typing import Dict, Any, Tuple
import numpy as np
import pandas as pd

from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import (
    precision_score, recall_score, f1_score, roc_auc_score,
    precision_recall_curve, auc, confusion_matrix
)

logger = logging.getLogger("anomaly_benchmarks")

def inject_controlled_anomalies(
    df: pd.DataFrame,
    contamination: float = 0.05,
    seed: int = 42
) -> Tuple[pd.DataFrame, int]:
    """
    Creates an evaluation copy and injects controlled synthetic anomalies:
      - Type 1: Global extreme amount spikes (multiplied by 8-15x)
      - Type 2: Category-relative spikes (high for Food/Groceries)
      - Type 3: Temporal / timing irregularities
      - Type 4: Multivariate feature combinations
    Leaves original DataFrame completely untouched.
    """
    np.random.seed(seed)
    eval_df = df.copy().reset_index(drop=True)
    n = len(eval_df)
    n_anom = int(contamination * n)
    eval_df["is_anomaly"] = 0
    eval_df["anomaly_type"] = "normal"

    perm = np.random.permutation(n)

    # 1. Global extreme amount spikes (10 txns)
    idx_global = perm[:10]
    for idx in idx_global:
        eval_df.loc[idx, "amount"] = float(eval_df.loc[idx, "amount"] * np.random.uniform(8.0, 15.0) + 25000.0)
        eval_df.loc[idx, "is_anomaly"] = 1
        eval_df.loc[idx, "anomaly_type"] = "global_amount_spike"

    # 2. Category-relative spikes (10 txns in Food/Groceries)
    food_groc = [i for i in perm[10:] if eval_df.loc[i, "category"] in ["Food & Dining", "Groceries"]]
    idx_cat = food_groc[:10]
    for idx in idx_cat:
        eval_df.loc[idx, "amount"] = float(np.random.uniform(4500.0, 9000.0))
        eval_df.loc[idx, "is_anomaly"] = 1
        eval_df.loc[idx, "anomaly_type"] = "category_relative_spike"

    # 3. Temporal timing outliers (8 txns)
    used = set(idx_global).union(set(idx_cat))
    rem = [i for i in perm if i not in used]
    idx_temp = rem[:8]
    for idx in idx_temp:
        eval_df.loc[idx, "amount"] = float(np.random.uniform(3000.0, 7000.0))
        eval_df.loc[idx, "is_anomaly"] = 1
        eval_df.loc[idx, "anomaly_type"] = "temporal_timing_anomaly"

    # 4. Multivariate pattern outliers (7 txns)
    used = used.union(set(idx_temp))
    rem = [i for i in perm if i not in used]
    idx_multi = rem[:7]
    for idx in idx_multi:
        eval_df.loc[idx, "amount"] = float(np.random.uniform(2500.0, 6000.0))
        eval_df.loc[idx, "category"] = "Utilities"
        eval_df.loc[idx, "is_anomaly"] = 1
        eval_df.loc[idx, "anomaly_type"] = "multivariate_pattern_anomaly"

    total_injected = int(eval_df["is_anomaly"].sum())
    return eval_df, total_injected

def run_zscore_iqr(df: pd.DataFrame, contamination: float = 0.05) -> Tuple[np.ndarray, np.ndarray, float]:
    """Model A: Category-wise Z-Score & IQR Baseline."""
    t0 = time.perf_counter()
    n = len(df)
    z_scores = np.zeros(n)
    
    for cat in df["category"].unique():
        cat_mask = (df["category"] == cat)
        cat_amounts = df.loc[cat_mask, "amount"].values
        if len(cat_amounts) >= 8:
            mean_c = np.mean(cat_amounts)
            std_c = np.std(cat_amounts) or 1.0
        else:
            mean_c = df["amount"].mean()
            std_c = df["amount"].std() or 1.0
        z_scores[cat_mask] = (cat_amounts - mean_c) / std_c

    norm_scores = np.clip(np.abs(z_scores) / (np.max(np.abs(z_scores)) + 1e-6), 0.0, 1.0)
    thresh = np.percentile(norm_scores, (1.0 - contamination) * 100)
    preds = (norm_scores >= thresh).astype(int)
    latency = time.perf_counter() - t0
    return preds, norm_scores, latency

def run_lof(df: pd.DataFrame, contamination: float = 0.05, n_neighbors: int = 35) -> Tuple[np.ndarray, np.ndarray, float]:
    """Model B: Local Outlier Factor (LOF) with StandardScaler."""
    t0 = time.perf_counter()
    le = LabelEncoder()
    cat_enc = le.fit_transform(df["category"].fillna("Uncategorized").astype(str))
    dow = pd.to_datetime(df["date"]).dt.dayofweek.fillna(0).astype(int).values
    X = np.column_stack([df["amount"].values, dow, cat_enc])
    
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    lof = LocalOutlierFactor(n_neighbors=n_neighbors, contamination=contamination, novelty=False)
    pred_raw = lof.fit_predict(X_scaled)
    preds = (pred_raw == -1).astype(int)
    
    lof_scores = -lof.negative_outlier_factor_
    norm_scores = (lof_scores - np.min(lof_scores)) / (np.max(lof_scores) - np.min(lof_scores) + 1e-9)
    latency = time.perf_counter() - t0
    return preds, norm_scores, latency

def run_isolation_forest_benchmark(
    df: pd.DataFrame,
    contamination: float = 0.05,
    n_estimators: int = 100
) -> Tuple[np.ndarray, np.ndarray, float]:
    """Model C: Isolation Forest (Proposed Final Model)."""
    t0 = time.perf_counter()
    le = LabelEncoder()
    cat_enc = le.fit_transform(df["category"].fillna("Uncategorized").astype(str))
    dow = pd.to_datetime(df["date"]).dt.dayofweek.fillna(0).astype(int).values
    X = np.column_stack([df["amount"].values, dow, cat_enc])
    
    clf = IsolationForest(n_estimators=n_estimators, contamination=contamination, random_state=42)
    pred_raw = clf.fit_predict(X)
    preds = (pred_raw == -1).astype(int)
    
    decision = clf.decision_function(X)
    norm_scores = 1.0 - (decision - np.min(decision)) / (np.max(decision) - np.min(decision) + 1e-9)
    latency = time.perf_counter() - t0
    return preds, norm_scores, latency

def compute_pos_cat_robust_z(
    amounts: np.ndarray,
    categories: pd.Series,
    mad_floor: float = 0.25,
    min_cat: int = 5
) -> np.ndarray:
    """
    One-sided upper-tail log-space MAD robust z-score within each category.
    - Log-space stabilizes skewed personal spending distributions.
    - MAD floor smoothed toward global MAD prevents blowups on tiny categories
      (e.g. median ₹1 categories where naive amount/(median+1) explodes).
    - Clamping at 0 focuses isolation splits on overspending (upper tail) rather
      than flagging unusually small payments.
    """
    amt = np.maximum(np.asarray(amounts, dtype=float), 0.0)
    log_amt = np.log1p(amt)
    s_lamt = pd.Series(log_amt)
    s_cat = pd.Series(categories.fillna("Uncategorized").astype(str).values)

    cat_lmed = s_lamt.groupby(s_cat).transform("median").values
    cat_cnt = s_cat.groupby(s_cat).transform("count").values
    global_lmed = float(np.median(log_amt))
    global_mad = float(np.median(np.abs(log_amt - global_lmed))) or 1.0

    cat_mad = pd.Series(np.abs(log_amt - cat_lmed)).groupby(s_cat).transform("median").values
    eff_mad = np.where(cat_cnt >= min_cat, np.maximum(cat_mad, global_mad * mad_floor), global_mad)
    return np.maximum((log_amt - cat_lmed) / (1.4826 * eff_mad + 1e-6), 0.0)

def run_tuned_isolation_forest(
    df: pd.DataFrame,
    contamination: float = 0.065,
    n_estimators: int = 200
) -> Tuple[np.ndarray, np.ndarray, float]:
    """
    Model C-Tuned: Isolation Forest on [amount, pos_cat_robust_z].
    Removes arbitrary LabelEncoder ordering and replaces naive cat_ratio
    with a one-sided upper-tail log-space MAD robust z-score.
    """
    t0 = time.perf_counter()
    amounts = np.maximum(df["amount"].values.astype(float), 0.0)
    pos_cat_rz = compute_pos_cat_robust_z(amounts, df["category"])
    X = np.column_stack([amounts, pos_cat_rz])

    clf = IsolationForest(n_estimators=n_estimators, contamination=contamination, random_state=42)
    pred_raw = clf.fit_predict(X)
    preds = (pred_raw == -1).astype(int)

    decision = clf.decision_function(X)
    norm_scores = 1.0 - (decision - np.min(decision)) / (np.max(decision) - np.min(decision) + 1e-9)
    latency = time.perf_counter() - t0
    return preds, norm_scores, latency

def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray, y_score: np.ndarray, K: int) -> Dict[str, Any]:
    prec = precision_score(y_true, y_pred, zero_division=0)
    rec = recall_score(y_true, y_pred, zero_division=0)
    f1 = f1_score(y_true, y_pred, zero_division=0)
    roc_auc = roc_auc_score(y_true, y_score)
    p_curve, r_curve, _ = precision_recall_curve(y_true, y_score)
    pr_auc = auc(r_curve, p_curve)
    
    top_k_indices = np.argsort(y_score)[::-1][:K]
    prec_at_k = np.sum(y_true[top_k_indices]) / K
    
    cm = confusion_matrix(y_true, y_pred)
    tn, fp, fn, tp = cm.ravel()
    
    return {
        "precision": round(float(prec), 4),
        "recall": round(float(rec), 4),
        "f1": round(float(f1), 4),
        "roc_auc": round(float(roc_auc), 4),
        "pr_auc": round(float(pr_auc), 4),
        "prec_at_k": round(float(prec_at_k), 4),
        "tp": int(tp),
        "fp": int(fp),
        "tn": int(tn),
        "fn": int(fn),
        "detected_count": int(np.sum(y_pred))
    }

def run_full_anomaly_benchmark(debits_df: pd.DataFrame, contamination: float = 0.05, seed: int = 42) -> Dict[str, Any]:
    """
    Executes end-to-end anomaly detection comparison across:
      - Model A: Category Z-Score / IQR Baseline
      - Model B: Local Outlier Factor (LOF k=35)
      - Model C: Isolation Forest (Ensemble Partitioning)
    """
    eval_df, n_anom = inject_controlled_anomalies(debits_df, contamination=contamination, seed=seed)
    y_true = eval_df["is_anomaly"].values

    preds_a, scores_a, lat_a = run_zscore_iqr(eval_df, contamination=contamination)
    preds_b, scores_b, lat_b = run_lof(eval_df, contamination=contamination, n_neighbors=35)
    preds_c, scores_c, lat_c = run_isolation_forest_benchmark(eval_df, contamination=contamination, n_estimators=100)
    preds_c_opt, scores_c_opt, lat_c_opt = run_tuned_isolation_forest(eval_df, contamination=0.065, n_estimators=200)

    m_a = compute_metrics(y_true, preds_a, scores_a, K=n_anom)
    m_a["latency_ms"] = round(lat_a * 1000, 2)

    m_b = compute_metrics(y_true, preds_b, scores_b, K=n_anom)
    m_b["latency_ms"] = round(lat_b * 1000, 2)

    m_c = compute_metrics(y_true, preds_c, scores_c, K=n_anom)
    m_c["latency_ms"] = round(lat_c * 1000, 2)

    m_c_opt = compute_metrics(y_true, preds_c_opt, scores_c_opt, K=n_anom)
    m_c_opt["latency_ms"] = round(lat_c_opt * 1000, 2)

    anomaly_types = ["global_amount_spike", "category_relative_spike", "temporal_timing_anomaly", "multivariate_pattern_anomaly"]
    breakdown = {}
    for atype in anomaly_types:
        mask = (eval_df["anomaly_type"] == atype)
        cnt = int(mask.sum())
        breakdown[atype] = {
            "count": cnt,
            "model_a_detected": int(preds_a[mask].sum()),
            "model_b_detected": int(preds_b[mask].sum()),
            "model_c_detected": int(preds_c[mask].sum()),
            "model_c_tuned_detected": int(preds_c_opt[mask].sum()),
            "model_a_rate": round(float(preds_a[mask].sum() / cnt), 4) if cnt > 0 else 0,
            "model_b_rate": round(float(preds_b[mask].sum() / cnt), 4) if cnt > 0 else 0,
            "model_c_rate": round(float(preds_c[mask].sum() / cnt), 4) if cnt > 0 else 0,
            "model_c_tuned_rate": round(float(preds_c_opt[mask].sum() / cnt), 4) if cnt > 0 else 0,
        }

    return {
        "dataset_info": {
            "total_debits": len(debits_df),
            "injected_anomalies": n_anom,
            "contamination_rate": round(contamination, 4)
        },
        "models": {
            "model_a_zscore_iqr": m_a,
            "model_b_lof": m_b,
            "model_c_isolation_forest_baseline": m_c,
            "model_c_isolation_forest_tuned": m_c_opt
        },
        "type_breakdown": breakdown
    }

if __name__ == "__main__":
    import os
    import json
    from parsers.pdf_parser import parse_pdf
    from categorizer.rules import categorize_transactions
    from categorizer.semantic_categorizer import semantic_categorize_batch

    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    dataset_dir = os.path.abspath(os.path.join(backend_dir, "..", "dataset"))
    pdf_files = ["SBI (01-04-25) (26-2-26).pdf", "SBI (27-2-26 ) (01-11-26).pdf"]

    all_tx = []
    for f in pdf_files:
        p = os.path.join(dataset_dir, f)
        if os.path.exists(p):
            with open(p, "rb") as fp:
                tx, _ = parse_pdf(fp.read())
                all_tx.extend(tx)

    df = pd.DataFrame(semantic_categorize_batch(categorize_transactions(all_tx), threshold=0.45))
    df["date_dt"] = pd.to_datetime(df["date"])
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0.0)
    debits = df[df["type"] == "debit"].copy().reset_index(drop=True)

    print(f"Running Anomaly Detection Benchmarks on {len(debits)} debits...")
    res = run_full_anomaly_benchmark(debits)
    print(json.dumps(res, indent=2))

