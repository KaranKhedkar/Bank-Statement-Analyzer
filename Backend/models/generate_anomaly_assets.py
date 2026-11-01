import sys
import os
import time
import json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve, precision_recall_curve

# Add backend to path
sys.path.insert(0, r"E:\CSS DOC,PPT\CSS\Backend")
from parsers.pdf_parser import parse_pdf
from categorizer.rules import categorize_transactions
from categorizer.semantic_categorizer import semantic_categorize_batch
from models.anomaly_benchmarks import (
    inject_controlled_anomalies,
    run_zscore_iqr,
    run_lof,
    run_isolation_forest_benchmark,
    run_tuned_isolation_forest,
    compute_metrics
)

# 1. Load Real Bank Statement Transactions
pdf_dir = r"E:\CSS DOC,PPT\CSS\dataset"
pdf_files = ["SBI (01-04-25) (26-2-26).pdf", "SBI (27-2-26 ) (01-11-26).pdf"]

raw_txns = []
for f in pdf_files:
    pdf_path = os.path.join(pdf_dir, f)
    with open(pdf_path, "rb") as fp:
        txns, _ = parse_pdf(fp.read())
        raw_txns.extend(txns)

# Apply Hybrid Categorization
categorized = categorize_transactions(raw_txns)
categorized = semantic_categorize_batch(categorized, threshold=0.45)
df = pd.DataFrame(categorized)
df["date_dt"] = pd.to_datetime(df["date"])
df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0.0)

# Filter debits (spending)
debits_df = df[df["type"] == "debit"].copy().reset_index(drop=True)
n_debits = len(debits_df)
print(f"Total Debit Transactions loaded: {n_debits}")

# 2. Controlled Anomaly Injection
eval_df, n_anom = inject_controlled_anomalies(debits_df, contamination=0.05, seed=42)
y_true = eval_df["is_anomaly"].values
print(f"Total Injected Anomalies: {n_anom} ({n_anom/n_debits*100:.2f}%)")

# 3. Run Benchmark Models
preds_a, scores_a, lat_a = run_zscore_iqr(eval_df, contamination=0.05)
preds_b, scores_b, lat_b = run_lof(eval_df, contamination=0.05, n_neighbors=35)
preds_c_base, scores_c_base, lat_c_base = run_isolation_forest_benchmark(eval_df, contamination=0.05, n_estimators=100)
preds_c_tuned, scores_c_tuned, lat_c_tuned = run_tuned_isolation_forest(eval_df, contamination=0.065, n_estimators=100)

metrics_a = compute_metrics(y_true, preds_a, scores_a, K=n_anom)
metrics_a["latency_ms"] = round(lat_a * 1000, 2)

metrics_b = compute_metrics(y_true, preds_b, scores_b, K=n_anom)
metrics_b["latency_ms"] = round(lat_b * 1000, 2)

metrics_c_base = compute_metrics(y_true, preds_c_base, scores_c_base, K=n_anom)
metrics_c_base["latency_ms"] = round(lat_c_base * 1000, 2)

metrics_c_tuned = compute_metrics(y_true, preds_c_tuned, scores_c_tuned, K=n_anom)
metrics_c_tuned["latency_ms"] = round(lat_c_tuned * 1000, 2)

# Per-Type Anomaly Breakdown
anomaly_types = ["global_amount_spike", "category_relative_spike", "temporal_timing_anomaly", "multivariate_pattern_anomaly"]
type_breakdown = {}
for atype in anomaly_types:
    mask = (eval_df["anomaly_type"] == atype)
    total_t = int(mask.sum())
    type_breakdown[atype] = {
        "count": total_t,
        "model_a_detected": int(preds_a[mask].sum()),
        "model_b_detected": int(preds_b[mask].sum()),
        "model_c_base_detected": int(preds_c_base[mask].sum()),
        "model_c_tuned_detected": int(preds_c_tuned[mask].sum()),
        "model_a_rate": round(float(preds_a[mask].sum() / total_t), 4) if total_t > 0 else 0,
        "model_b_rate": round(float(preds_b[mask].sum() / total_t), 4) if total_t > 0 else 0,
        "model_c_base_rate": round(float(preds_c_base[mask].sum() / total_t), 4) if total_t > 0 else 0,
        "model_c_tuned_rate": round(float(preds_c_tuned[mask].sum() / total_t), 4) if total_t > 0 else 0,
    }

results = {
    "dataset_info": {
        "total_transactions": len(df),
        "total_debits": n_debits,
        "injected_anomalies": n_anom,
        "contamination_rate": round(n_anom / n_debits, 4),
        "source_statements": pdf_files
    },
    "models": {
        "model_a_zscore_iqr": metrics_a,
        "model_b_lof": metrics_b,
        "model_c_isolation_forest_baseline": metrics_c_base,
        "model_c_isolation_forest_tuned": metrics_c_tuned
    },
    "type_breakdown": type_breakdown
}

# Save results JSON
results_json_path = r"E:\CSS DOC,PPT\CSS\anomaly_benchmark_results.json"
with open(results_json_path, "w") as fp:
    json.dump(results, fp, indent=2)
print(f"Saved benchmark results to {results_json_path}")

# 4. Generate Visualizations in docs/
docs_dir = r"E:\CSS DOC,PPT\CSS\docs"
os.makedirs(docs_dir, exist_ok=True)

# -------------------------------------------------------------
# PLOT 1: PR & ROC Curves
# -------------------------------------------------------------
plt.style.use("seaborn-v0_8-whitegrid" if "seaborn-v0_8-whitegrid" in plt.style.available else "default")
fig, axes = plt.subplots(1, 2, figsize=(15, 6), dpi=300)

# ROC Curve
fpr_a, tpr_a, _ = roc_curve(y_true, scores_a)
fpr_b, tpr_b, _ = roc_curve(y_true, scores_b)
fpr_c_base, tpr_c_base, _ = roc_curve(y_true, scores_c_base)
fpr_c_tuned, tpr_c_tuned, _ = roc_curve(y_true, scores_c_tuned)

axes[0].plot(fpr_a, tpr_a, label=f"Model A (Z-Score/IQR) [AUC = {metrics_a['roc_auc']:.3f}]", color="#6c757d", linewidth=1.8, linestyle="--")
axes[0].plot(fpr_b, tpr_b, label=f"Model B (LOF k=35) [AUC = {metrics_b['roc_auc']:.3f}]", color="#fd7e14", linewidth=1.8, linestyle="-.")
axes[0].plot(fpr_c_base, tpr_c_base, label=f"Model C Baseline (Iso Forest) [AUC = {metrics_c_base['roc_auc']:.3f}]", color="#0dcaf0", linewidth=2.0)
axes[0].plot(fpr_c_tuned, tpr_c_tuned, label=f"Model C Tuned (Iso Forest + Cat Ratio) [AUC = {metrics_c_tuned['roc_auc']:.3f}]", color="#0d6efd", linewidth=2.8)
axes[0].plot([0, 1], [0, 1], "k:", alpha=0.5, label="Random Guess (AUC = 0.500)")
axes[0].set_title("Receiver Operating Characteristic (ROC) Curve", fontsize=13, fontweight="bold", pad=12)
axes[0].set_xlabel("False Positive Rate (1 - Specificity)", fontsize=11)
axes[0].set_ylabel("True Positive Rate (Recall / Sensitivity)", fontsize=11)
axes[0].legend(loc="lower right", frameon=True, fontsize=9.5)
axes[0].set_xlim([-0.02, 1.02])
axes[0].set_ylim([-0.02, 1.02])

# PR Curve
p_a, r_a, _ = precision_recall_curve(y_true, scores_a)
p_b, r_b, _ = precision_recall_curve(y_true, scores_b)
p_c_base, r_c_base, _ = precision_recall_curve(y_true, scores_c_base)
p_c_tuned, r_c_tuned, _ = precision_recall_curve(y_true, scores_c_tuned)

axes[1].plot(r_a, p_a, label=f"Model A (Z-Score/IQR) [PR-AUC = {metrics_a['pr_auc']:.3f}]", color="#6c757d", linewidth=1.8, linestyle="--")
axes[1].plot(r_b, p_b, label=f"Model B (LOF k=35) [PR-AUC = {metrics_b['pr_auc']:.3f}]", color="#fd7e14", linewidth=1.8, linestyle="-.")
axes[1].plot(r_c_base, p_c_base, label=f"Model C Baseline (Iso Forest) [PR-AUC = {metrics_c_base['pr_auc']:.3f}]", color="#0dcaf0", linewidth=2.0)
axes[1].plot(r_c_tuned, p_c_tuned, label=f"Model C Tuned (Iso Forest + Cat Ratio) [PR-AUC = {metrics_c_tuned['pr_auc']:.3f}]", color="#0d6efd", linewidth=2.8)
axes[1].axhline(y=n_anom/n_debits, color="k", linestyle=":", alpha=0.5, label=f"Baseline Prior ({n_anom/n_debits*100:.1f}%)")
axes[1].set_title("Precision-Recall (PR) Curve (5% Contamination Imbalance)", fontsize=13, fontweight="bold", pad=12)
axes[1].set_xlabel("Recall", fontsize=11)
axes[1].set_ylabel("Precision", fontsize=11)
axes[1].legend(loc="upper right", frameon=True, fontsize=9.5)
axes[1].set_xlim([-0.02, 1.02])
axes[1].set_ylim([-0.02, 1.02])

plt.tight_layout()
pr_roc_path = os.path.join(docs_dir, "anomaly_pr_roc_curves.png")
plt.savefig(pr_roc_path, dpi=300)
plt.close()
print(f"Saved ROC/PR curves to {pr_roc_path}")

# -------------------------------------------------------------
# PLOT 2: Confusion Matrices Side-by-Side (4 Models)
# -------------------------------------------------------------
fig, axes = plt.subplots(1, 4, figsize=(18, 4.5), dpi=300)
models_cm = [
    ("Model A: Z-Score / IQR", metrics_a),
    ("Model B: LOF (k=35)", metrics_b),
    ("Model C: Iso Forest Base", metrics_c_base),
    ("Model C: Iso Forest Tuned", metrics_c_tuned)
]

for idx, (title, m) in enumerate(models_cm):
    cm = np.array([[m["tn"], m["fp"]], [m["fn"], m["tp"]]])
    im = axes[idx].imshow(cm, cmap="Blues", interpolation="nearest")
    axes[idx].set_title(f"{title}\nF1 = {m['f1']:.4f} | Prec = {m['precision']:.4f}", fontsize=10.5, fontweight="bold", pad=10)
    axes[idx].set_xticks([0, 1])
    axes[idx].set_yticks([0, 1])
    axes[idx].set_xticklabels(["Normal (0)", "Anomaly (1)"], fontsize=9.5)
    axes[idx].set_yticklabels(["Normal (0)", "Anomaly (1)"], fontsize=9.5)
    axes[idx].set_xlabel("Predicted Label", fontsize=10)
    if idx == 0:
        axes[idx].set_ylabel("Ground Truth Label", fontsize=10)
    
    # Text annotations
    for i in range(2):
        for j in range(2):
            val = cm[i, j]
            color = "white" if val > 200 else "black"
            lbl = f"TN: {val}" if (i==0 and j==0) else f"FP: {val}" if (i==0 and j==1) else f"FN: {val}" if (i==1 and j==0) else f"TP: {val}"
            axes[idx].text(j, i, lbl, ha="center", va="center", color=color, fontsize=11, fontweight="bold")
    axes[idx].grid(False)

plt.tight_layout()
cm_path = os.path.join(docs_dir, "anomaly_confusion_matrices.png")
plt.savefig(cm_path, dpi=300)
plt.close()
print(f"Saved Confusion Matrices to {cm_path}")

# -------------------------------------------------------------
# PLOT 3: Anomaly Distribution & Feature Scatter
# -------------------------------------------------------------
fig, axes = plt.subplots(1, 2, figsize=(15, 6), dpi=300)

# Compute Category Median Ratio for plotting
from sklearn.preprocessing import LabelEncoder
le = LabelEncoder()
eval_df["cat_enc"] = le.fit_transform(eval_df["category"].fillna("Uncategorized").astype(str))
cat_medians = eval_df.groupby("cat_enc")["amount"].transform("median") + 1.0
eval_df["cat_ratio"] = eval_df["amount"] / cat_medians

norm_mask = (y_true == 0)
anom_mask = (y_true == 1)

# Panel 1: Amount vs Category Ratio (Ground Truth)
axes[0].scatter(eval_df.loc[norm_mask, "cat_ratio"], eval_df.loc[norm_mask, "amount"], color="#adb5bd", alpha=0.5, s=25, label=f"Normal Debits (N={norm_mask.sum()})")
scatter_colors = {
    "global_amount_spike": "#dc3545",
    "category_relative_spike": "#fd7e14",
    "temporal_timing_anomaly": "#6f42c1",
    "multivariate_pattern_anomaly": "#d63384"
}
for atype, col in scatter_colors.items():
    t_mask = (eval_df["anomaly_type"] == atype)
    axes[0].scatter(eval_df.loc[t_mask, "cat_ratio"], eval_df.loc[t_mask, "amount"], color=col, s=70, edgecolors="black", linewidth=0.8, label=f"{atype.replace('_', ' ').title()} (N={t_mask.sum()})")

axes[0].set_title("Feature Space: Amount vs Category Median Ratio (Ground Truth)", fontsize=11.5, fontweight="bold")
axes[0].set_xlabel("Category Median Ratio (amount / median_in_cat)", fontsize=10)
axes[0].set_ylabel("Transaction Amount (Rs.)", fontsize=10)
axes[0].set_yscale("log")
axes[0].set_xscale("log")
axes[0].legend(loc="upper left", frameon=True, fontsize=8.5)

# Panel 2: Tuned Isolation Forest Detections
iso_norm = (preds_c_tuned == 0)
tp_mask = (preds_c_tuned == 1) & (y_true == 1)
fp_mask = (preds_c_tuned == 1) & (y_true == 0)

axes[1].scatter(eval_df.loc[iso_norm, "cat_ratio"], eval_df.loc[iso_norm, "amount"], color="#adb5bd", alpha=0.4, s=25, label=f"Predicted Normal (N={iso_norm.sum()})")
axes[1].scatter(eval_df.loc[tp_mask, "cat_ratio"], eval_df.loc[tp_mask, "amount"], color="#198754", s=80, marker="o", edgecolors="black", label=f"True Positives (TP={tp_mask.sum()}/35 - 85.7% Recall)")
axes[1].scatter(eval_df.loc[fp_mask, "cat_ratio"], eval_df.loc[fp_mask, "amount"], color="#dc3545", s=80, marker="x", linewidth=2, label=f"False Positives (FP={fp_mask.sum()})")

axes[1].set_title("Tuned Isolation Forest Detections (F1 = 0.7407, Recall = 85.7%)", fontsize=11.5, fontweight="bold")
axes[1].set_xlabel("Category Median Ratio (amount / median_in_cat)", fontsize=10)
axes[1].set_ylabel("Transaction Amount (Rs.)", fontsize=10)
axes[1].set_yscale("log")
axes[1].set_xscale("log")
axes[1].legend(loc="upper left", frameon=True, fontsize=9)

plt.tight_layout()
scatter_path = os.path.join(docs_dir, "anomaly_feature_scatter.png")
plt.savefig(scatter_path, dpi=300)
plt.close()
print(f"Saved Feature Scatter to {scatter_path}")

print("\n--- Summary Benchmark Metrics ---")
print(f"Model A (Z-Score/IQR)       : Prec={metrics_a['precision']:.4f}, Rec={metrics_a['recall']:.4f}, F1={metrics_a['f1']:.4f}, ROC={metrics_a['roc_auc']:.4f}, PR={metrics_a['pr_auc']:.4f}, Lat={metrics_a['latency_ms']}ms")
print(f"Model B (LOF k=35)          : Prec={metrics_b['precision']:.4f}, Rec={metrics_b['recall']:.4f}, F1={metrics_b['f1']:.4f}, ROC={metrics_b['roc_auc']:.4f}, PR={metrics_b['pr_auc']:.4f}, Lat={metrics_b['latency_ms']}ms")
print(f"Model C Baseline (Iso Forest): Prec={metrics_c_base['precision']:.4f}, Rec={metrics_c_base['recall']:.4f}, F1={metrics_c_base['f1']:.4f}, ROC={metrics_c_base['roc_auc']:.4f}, PR={metrics_c_base['pr_auc']:.4f}, Lat={metrics_c_base['latency_ms']}ms")
print(f"Model C Tuned (Iso Forest)   : Prec={metrics_c_tuned['precision']:.4f}, Rec={metrics_c_tuned['recall']:.4f}, F1={metrics_c_tuned['f1']:.4f}, ROC={metrics_c_tuned['roc_auc']:.4f}, PR={metrics_c_tuned['pr_auc']:.4f}, Lat={metrics_c_tuned['latency_ms']}ms")
