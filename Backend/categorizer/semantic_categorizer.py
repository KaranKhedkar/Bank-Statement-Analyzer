import re
import logging
from typing import List, Dict, Any, Optional
import numpy as np

from services.embeddings import get_embedding_model

logger = logging.getLogger("semantic_categorizer")

# Finalized Configuration (Experiment C)
DEFAULT_CONFIDENCE_THRESHOLD = 0.45
DEFAULT_MARGIN_THRESHOLD = 0.02

# Canonical Category Prototype Anchors
CATEGORY_PROTOTYPES = {
    "Food & Dining": [
        "restaurant cafe dining meals lunch dinner food pizza burger biryani snacks eatery bakery tea stall coffee dhaba canteen",
        "swiggy food delivery zomato order fast food bistro breakfast cloud kitchen chaat sweets mess",
    ],
    "Shopping": [
        "shopping retail store clothing fashion apparel footwear electronics gadgets ecommerce amazon flipkart myntra department store",
        "retail purchase mall boutique general store mart consumer goods appliances accessories",
    ],
    "Transport": [
        "transport taxi cab ride uber ola auto rickshaw petrol fuel diesel pump toll plaza parking metro bus train irctc flight transit fare",
        "fuel station gas petrol diesel highway toll ticket booking commute rail air travel",
    ],
    "Health & Medical": [
        "pharmacy medicine chemist medical store clinic doctor consultation hospital pathology lab diagnostics healthcare drugs tablets wellness",
        "medical dispensary health clinic prescription hospital charges dental care ambulance optical",
    ],
    "Utilities": [
        "electricity bill power water gas cylinder piped gas municipal utility service board bill payment society maintenance electricity charge",
        "utility bill water supply power corporation electricity board mahanagar gas cylinder booking",
    ],
    "Telecom": [
        "mobile recharge prepaid postpaid cellular broadband wifi internet airtel jio vi bsnl talktime data pack phone bill payment",
        "cellular network broadband fiber internet recharge phone top up dth cable tv",
    ],
    "Entertainment": [
        "movie theater cinema pvr inox film netflix prime spotify subscription amusement park streaming gaming video games bookmyshow",
        "entertainment ott subscription music streaming video gaming cinema ticket sports recreation",
    ],
    "Finance & Investment": [
        "investment mutual fund sip stock trading shares broker emi loan repayment interest credit bank fixed deposit insurance premium policy",
        "loan emi payment bank interest credit financial securities wealth management recurring deposit ppf",
    ],
    "Education": [
        "school fees college university tuition classes coaching exam education courses books learning training coaching center academy",
        "tuition fees institute academic admission study materials school college educational institution",
    ],
    "Rent & Housing": [
        "house rent apartment lease maintenance society accommodation pg paying guest property rental landlord flat rent residence",
        "residential rent flat rental apartment maintenance housing society security deposit",
    ],
    "Groceries": [
        "supermarket grocery store vegetable fruits kirana milk dairy provisions ration dmart blinkit zepto bigbasket daily essentials",
        "grocery provisions kirana store fruits vegetables supermarket delivery household supplies",
    ],
    "Travel & Hotel": [
        "hotel reservation resort booking room lodging stay homestay holiday trip oyo airbnb travel vacation accommodation tour",
        "travel stay hotel room lodge guest house resort accommodation booking tourism",
    ],
    "Transfers": [
        "bank transfer account transfer neft rtgs imps fund transfer self transfer own account transfer standing instruction wire transfer deposit",
        "interbank fund transfer institutional account transfer bank settlement credit transfer",
    ],
    "Government & Taxes": [
        "government tax income tax challan gst property tax rto passport challan penalty municipal duty official fine revenue",
        "tax payment government challan penalty fee stamp duty rto challan court fine legal fee",
    ],
    "P2P Transfers": [
        "peer to peer personal money transfer upi payment sent money to friend family person individual transfer mobile payment contact split bill sent to contact received credit from person friend",
        "p2p personal upi payment money sent to person received credit from person friend contact payment mobile transfer",
    ],
    "Others": [
        "miscellaneous merchant payment general vendor local business charges retail store other payment service fee merchant qr aggregator",
        "general business transaction miscellaneous retail merchant payment other expense general charges vendor payment",
    ]
}

_PROTOTYPE_VECTORS: Optional[Dict[str, np.ndarray]] = None

def get_prototype_vectors() -> Dict[str, np.ndarray]:
    """
    Computes and caches normalized centroid prototype vectors for all categories.
    Guarantees embeddings are generated only once in memory.
    """
    global _PROTOTYPE_VECTORS
    if _PROTOTYPE_VECTORS is not None:
        return _PROTOTYPE_VECTORS

    model = get_embedding_model()
    if model is None:
        logger.error("[SEMANTIC] Embedding model unavailable. Cannot compute prototypes.")
        return {}

    logger.info("[SEMANTIC] Precomputing category prototype vectors...")
    proto_dict = {}
    for cat, anchors in CATEGORY_PROTOTYPES.items():
        try:
            vecs = list(model.embed(anchors))
            centroid = np.mean(vecs, axis=0)
            norm = np.linalg.norm(centroid)
            if norm > 0:
                centroid = centroid / norm
            proto_dict[cat] = centroid
        except Exception as e:
            logger.error(f"[SEMANTIC] Error generating prototype vector for {cat}: {e}")

    _PROTOTYPE_VECTORS = proto_dict
    logger.info(f"[SEMANTIC] Cached {len(_PROTOTYPE_VECTORS)} category prototype vectors.")
    return _PROTOTYPE_VECTORS

def clean_transaction_context(txn: Dict[str, Any]) -> str:
    """
    Normalizes bank narration into a clean semantic query for embedding matching.
    Extracts counterparties, removes opaque bank reference numbers, and includes
    directional context (inflow deposit vs outflow payment).
    """
    desc = txn.get('description', '') or ''
    raw = txn.get('raw_description', '') or desc
    ttype = txn.get('type', 'debit')
    desc_clean = (desc + " " + raw).replace('\n', ' ')

    # Check for Indian UPI patterns: UPI/DR/ or UPI/CR/ in raw narration first, then desc
    upi_match = re.search(r'upi[/-](?:dr|cr)[/-]\d*[/-]?([^/\-]+)', raw, re.IGNORECASE)
    if not upi_match:
        upi_match = re.search(r'upi[/-](?:dr|cr)[/-]\d*[/-]?([^/\-]+)', desc, re.IGNORECASE)

    if upi_match:
        entity = upi_match.group(1).strip()
        if not entity or len(entity) <= 1:
            entity = desc
        if ttype == 'credit':
            return f"peer to peer upi transfer received from {entity}"
        else:
            return f"peer to peer upi transfer sent to {entity}"

    # Cash / ATM
    if any(w in desc_clean.lower() for w in ['atm wdl', 'atm cash', 'cash wdl', 'cash withdrawal']):
        return "ATM cash withdrawal from bank account"

    # Interest Credit
    if any(w in desc_clean.lower() for w in ['int.pd', 'int pd', 'interest credit', 'interest payment']):
        return "Bank interest credit deposit"

    # Generic Bank Narration: strip 6+ digit reference codes and symbols
    clean_desc = re.sub(r'\b\d{6,}\b', '', desc_clean)
    clean_desc = re.sub(r'[\/\\\-_:.]', ' ', clean_desc).strip()
    clean_desc = re.sub(r'\s+', ' ', clean_desc)
    return f"{ttype} payment: {clean_desc}"

def semantic_categorize_batch(
    transactions: List[Dict[str, Any]],
    threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
    margin_threshold: float = DEFAULT_MARGIN_THRESHOLD
) -> List[Dict[str, Any]]:
    """
    Layer 2: FastEmbed Semantic Prototype Matching.
    
    Args:
        transactions: List of transaction dicts from Layer 1.
        threshold: Minimum cosine similarity threshold (Experiment C: 0.45).
        margin_threshold: Minimum difference between top-1 and top-2 scores
                          to reject ambiguous multiclass overlap (default 0.02).
                          
    Returns:
        Updated transactions with category, categorization_source='embedding',
        and confidence score for confident semantic matches.
    """
    unmatched_indices = [
        i for i, t in enumerate(transactions)
        if t.get('needs_ai') or t.get('categorization_source') is None
    ]

    if not unmatched_indices:
        logger.info("[SEMANTIC] No unmatched transactions to process.")
        return transactions

    prototypes = get_prototype_vectors()
    model = get_embedding_model()

    if not prototypes or model is None:
        logger.warning("[SEMANTIC WARNING] Prototypes or embedding model unavailable. Skipping Layer 2.")
        return transactions

    unmatched_txns = [transactions[i] for i in unmatched_indices]
    semantic_texts = [clean_transaction_context(t) for t in unmatched_txns]

    logger.info(f"[SEMANTIC] Embedding {len(semantic_texts)} transactions for prototype matching...")
    try:
        embeddings = list(model.embed(semantic_texts))
    except Exception as e:
        logger.error(f"[SEMANTIC ERROR] Batch embedding failed: {e}")
        return transactions

    matched_count = 0
    rejected_margin_count = 0
    sub_threshold_count = 0

    for orig_idx, t, emb, txt in zip(unmatched_indices, unmatched_txns, embeddings, semantic_texts):
        # Normalize transaction vector
        emb_norm = emb / (np.linalg.norm(emb) + 1e-9)

        # Compute cosine similarity across all category prototypes
        scores = {cat: float(np.dot(emb_norm, pvec)) for cat, pvec in prototypes.items()}
        sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)

        best_cat, best_score = sorted_scores[0]
        second_cat, second_score = sorted_scores[1]
        score_margin = best_score - second_score

        # Experiment C Logic: Threshold >= 0.45 AND Margin >= 0.02
        if best_score >= threshold:
            if score_margin >= margin_threshold:
                t['category'] = best_cat
                t['categorization_source'] = 'embedding'
                t['confidence'] = round(best_score, 4)
                t.pop('needs_ai', None)
                matched_count += 1
            else:
                # Ambiguous overlap between two categories: reject and leave for Layer 3 (LLM)
                t['category'] = 'Uncategorized'
                t['needs_ai'] = True
                rejected_margin_count += 1
        else:
            # Sub-threshold: leave for Layer 3 (LLM)
            t['category'] = 'Uncategorized'
            t['needs_ai'] = True
            sub_threshold_count += 1

    logger.info(
        f"[SEMANTIC] Layer 2 Results: {matched_count} matched (threshold={threshold}) | "
        f"{rejected_margin_count} rejected by margin | {sub_threshold_count} below threshold"
    )
    return transactions

