def fetch_all_rows(query_fn, page_size: int = 1000) -> list:
    """
    Paginate around Supabase PostgREST's default 1,000-row response cap.
    `query_fn` must be a zero-arg callable returning a fresh query builder
    with deterministic ordering applied.
    """
    rows = []
    offset = 0
    while True:
        res = query_fn().range(offset, offset + page_size - 1).execute()
        batch = res.data or []
        rows.extend(batch)
        if len(batch) < page_size:
            break
        offset += page_size
    return rows
