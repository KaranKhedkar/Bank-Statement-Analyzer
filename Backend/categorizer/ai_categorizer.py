from groq import Groq
import json
import re
import os
import logging
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger("ai_categorizer")

def get_groq_client() -> Optional[Groq]:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return None
    try:
        return Groq(api_key=api_key)
    except Exception as e:
        logger.warning(f"[CATEGORIZER] Failed to initialize Groq client: {e}")
        return None

CATEGORIES = [
    "Food & Dining", "Shopping", "Transport", "Health & Medical",
    "Utilities", "Telecom", "Entertainment", "Finance & Investment",
    "Education", "Rent & Housing", "Groceries", "Travel & Hotel",
    "Transfers", "Government & Taxes", "P2P Transfers", "Local Merchants",
    "Others", "Uncategorized"
]

def ai_categorize_batch(
    transactions: List[Dict[str, Any]],
    enable_llm_fallback: Optional[bool] = None
) -> List[Dict[str, Any]]:
    """
    Layer 3: Groq LLM Fallback Categorization.
    Processes transactions unresolved by Layer 1 (Rules) and Layer 2 (Semantic Embeddings).
    
    If enable_llm_fallback is False (or ENABLE_LLM_FALLBACK env is 'false'),
    external LLM calls are skipped and unresolved transactions retain 'Uncategorized'.
    """
    # Only process transactions truly unresolved by Layer 1 (Rules) and Layer 2 (Semantic).
    # Do NOT re-send opaque QR codes explicitly marked Uncategorized with source='rule'.
    needs_ai = [
        t for t in transactions
        if t.get('needs_ai') or t.get('categorization_source') is None
    ]

    if not needs_ai:
        print("[LLM] All transactions resolved by L1/L2 -- skipping Layer 3")
        return transactions

    # Check toggle
    if enable_llm_fallback is None:
        env_val = os.getenv("ENABLE_LLM_FALLBACK", "true").lower()
        enable_llm_fallback = env_val not in ("false", "0", "no", "disabled")

    if not enable_llm_fallback:
        print(f"[LLM] Layer 3 disabled (offline mode). Keeping {len(needs_ai)} unresolved as Uncategorized.")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)
        return transactions

    client = get_groq_client()
    if not client:
        print("[LLM WARNING] GROQ_API_KEY not configured. Keeping unresolved as Uncategorized.")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)
        return transactions

    BATCH_SIZE = 25
    total_matched = 0
    print(f"[LLM] Sending {len(needs_ai)} unresolved transaction(s) to Groq (openai/gpt-oss-120b) in batches of {BATCH_SIZE}...")

    for start in range(0, len(needs_ai), BATCH_SIZE):
        batch = needs_ai[start:start + BATCH_SIZE]
        txn_list = "\n".join([
            f"{i+1}. Date: {t.get('date', '')} | Amount: Rs.{t.get('amount', 0)} | "
            f"Type: {t.get('type', 'debit')} | Description: {t.get('description', '')}"
            for i, t in enumerate(batch)
        ])

        prompt = f"""You are an expert Indian personal finance categorizer.

Categorize each transaction into exactly one category from this list:
{json.dumps(CATEGORIES)}

Transactions:
{txn_list}

Rules:
- Opaque merchant QR codes (Q-codes, paytm-xxxx, gpay-xxxx) = "Local Merchants"
- UPI transfers between people = "P2P Transfers"
- Institutional bank transfers (NEFT/RTGS/IMPS/self) = "Transfers"
- EMI or loan payments = "Finance & Investment"
- Unknown merchants = use context clues from description
- When truly unsure = "Uncategorized"

Respond ONLY with a JSON array in this exact format with no explanation:
[
  {{"index": 1, "category": "Food & Dining", "confidence": "high"}},
  {{"index": 2, "category": "Transport", "confidence": "medium"}}
]"""

        try:
            completion = client.chat.completions.create(
                model="openai/gpt-oss-120b",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_completion_tokens=4096,
                top_p=1,
                reasoning_effort="low"
            )
            response_text = (completion.choices[0].message.content or "").strip()

            if not response_text:
                raise ValueError(f"Empty LLM response (finish_reason={completion.choices[0].finish_reason})")

            if "```" in response_text:
                response_text = re.sub(r'```(?:json)?\n?', '', response_text)
                response_text = response_text.replace('```', '').strip()

            results = json.loads(response_text)

            matched = 0
            for result in results:
                idx = result.get('index', 0) - 1
                cat = result.get('category', 'Uncategorized')
                if cat not in CATEGORIES:
                    cat = 'Uncategorized'

                conf_str = str(result.get('confidence', 'medium')).lower()
                conf_val = 0.90 if conf_str == 'high' else (0.75 if conf_str == 'medium' else 0.50)

                if 0 <= idx < len(batch):
                    batch[idx]['category'] = cat
                    batch[idx]['categorization_source'] = 'llm'
                    batch[idx]['confidence'] = conf_val
                    batch[idx]['ai_categorized'] = True
                    batch[idx].pop('needs_ai', None)
                    matched += 1

            total_matched += matched

        except Exception as e:
            print(f"[LLM ERROR] Batch {start // BATCH_SIZE + 1} failed: {type(e).__name__}: {e}")
            for t in batch:
                if t.get('needs_ai'):
                    t['category'] = 'Uncategorized'
                    t['categorization_source'] = None
                    t['confidence'] = None
                    t.pop('needs_ai', None)

    print(f"[LLM] Layer 3 categorized {total_matched}/{len(needs_ai)} transaction(s)")
    return transactions
