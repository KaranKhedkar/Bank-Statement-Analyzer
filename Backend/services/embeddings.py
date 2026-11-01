import logging
from typing import List, Optional

logger = logging.getLogger("embeddings")

_embedding_model = None
_model_failed = False

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

def get_embedding_model():
    """
    Lazy-initializes the fastembed TextEmbedding model.
    Uses ONNX runtime for sub-second vector generation without heavy PyTorch.
    """
    global _embedding_model, _model_failed
    if _embedding_model is not None:
        return _embedding_model
    if _model_failed:
        return None

    try:
        from fastembed import TextEmbedding
        logger.info(f"[EMBEDDINGS] Initializing fastembed model: {MODEL_NAME}")
        _embedding_model = TextEmbedding(model_name=MODEL_NAME)
        logger.info("[EMBEDDINGS] Model loaded successfully.")
        return _embedding_model
    except Exception as e:
        logger.warning(f"[EMBEDDINGS] Failed to load fastembed model: {e}")
        _model_failed = True
        return None

def generate_embedding(text: str) -> Optional[List[float]]:
    """
    Generates a 384-dimensional dense embedding for a single text string.
    Returns None safely if model fails or text is empty.
    """
    if not text or not text.strip():
        return None

    model = get_embedding_model()
    if model is None:
        return None

    try:
        embeddings = list(model.embed([text.strip()]))
        if embeddings and len(embeddings) > 0:
            return embeddings[0].tolist()
    except Exception as e:
        logger.warning(f"[EMBEDDINGS] Error generating embedding: {e}")
    return None

def generate_embeddings_batch(texts: List[str]) -> List[Optional[List[float]]]:
    """
    Generates 384-dimensional dense embeddings for a batch of strings.
    Returns a list of vectors (or None for failures/empty strings).
    """
    if not texts:
        return []

    model = get_embedding_model()
    if model is None:
        return [None] * len(texts)

    cleaned_texts = [t.strip() if t and t.strip() else "" for t in texts]
    non_empty_indices = [i for i, t in enumerate(cleaned_texts) if t]

    results: List[Optional[List[float]]] = [None] * len(texts)
    if not non_empty_indices:
        return results

    try:
        inputs = [cleaned_texts[i] for i in non_empty_indices]
        batch_vectors = list(model.embed(inputs))
        for idx, vec in zip(non_empty_indices, batch_vectors):
            results[idx] = vec.tolist()
    except Exception as e:
        logger.warning(f"[EMBEDDINGS] Error generating batch embeddings: {e}")

    return results
