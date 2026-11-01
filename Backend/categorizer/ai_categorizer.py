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
    "Transfers", "Government & Taxes", "Other"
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
    needs_ai = [
        t for t in transactions
        if t.get('needs_ai') or t.get('category') == 'Uncategorized'
    ]

    if not needs_ai:
        logger.info("[CATEGORIZER] All transactions categorized by earlier layers -- skipping AI")
        return transactions

    # Check toggle
    if enable_llm_fallback is None:
        env_val = os.getenv("ENABLE_LLM_FALLBACK", "true").lower()
        enable_llm_fallback = env_val not in ("false", "0", "no", "disabled")

    if not enable_llm_fallback:
        logger.info(f"[CATEGORIZER] LLM fallback disabled (privacy/offline mode). Retaining 'Uncategorized' for {len(needs_ai)} transactions.")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)
        return transactions

    client = get_groq_client()
    if not client:
        logger.warning("[CATEGORIZER WARNING] GROQ_API_KEY is not configured on server. Retaining 'Uncategorized'.")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)
        return transactions

    logger.info(f"[CATEGORIZER] Sending {len(needs_ai)} transactions to Groq (120B)...")

    txn_list = "\n".join([
        f"{i+1}. Date: {t.get('date', '')} | Amount: Rs.{t.get('amount', 0)} | "
        f"Type: {t.get('type', 'debit')} | Description: {t.get('description', '')}"
        for i, t in enumerate(needs_ai)
    ])

    prompt = f"""You are an expert Indian personal finance categorizer.

Categorize each transaction into exactly one category from this list:
{json.dumps(CATEGORIES)}

Transactions:
{txn_list}

Rules:
- UPI transfers between people = "Transfers"
- EMI or loan payments = "Finance & Investment"
- Unknown merchants = use context clues from description
- Salary or income credits = "Transfers"
- When truly unsure = "Other"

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
            max_completion_tokens=2048,
            top_p=1,
            reasoning_effort="low"
        )
        response_text = completion.choices[0].message.content.strip()

        if "```" in response_text:
            response_text = re.sub(r'```(?:json)?\n?', '', response_text)
            response_text = response_text.replace('```', '').strip()

        results = json.loads(response_text)

        matched = 0
        for result in results:
            idx = result.get('index', 0) - 1
            cat = result.get('category', 'Other')
            if cat not in CATEGORIES:
                cat = 'Other'

            conf_str = str(result.get('confidence', 'medium')).lower()
            conf_val = 0.90 if conf_str == 'high' else (0.75 if conf_str == 'medium' else 0.50)

            if 0 <= idx < len(needs_ai):
                needs_ai[idx]['category'] = cat
                needs_ai[idx]['categorization_source'] = 'llm'
                needs_ai[idx]['confidence'] = conf_val
                needs_ai[idx]['ai_categorized'] = True
                needs_ai[idx].pop('needs_ai', None)
                matched += 1

        logger.info(f"[CATEGORIZER] Groq LLM successfully categorized {matched} transactions")

    except json.JSONDecodeError as e:
        logger.error(f"[CATEGORIZER ERROR] JSON parse error from LLM response: {e}")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)

    except Exception as e:
        logger.error(f"[CATEGORIZER ERROR] Groq API error: {e}")
        for t in needs_ai:
            t['category'] = 'Uncategorized'
            t['categorization_source'] = None
            t['confidence'] = None
            t.pop('needs_ai', None)

    return transactions
