# Learning guide — explain this project in an interview

## The 30-second pitch
"I built a RAG document Q&A system in Node.js with hybrid retrieval, grounded citations, and a retrieval evaluation harness measuring Recall@k and MRR. It runs offline with a local embedder and switches to OpenAI embeddings and generation behind provider interfaces, so the pipeline code doesn't change between demo and production."

## Concepts to be able to explain
1. **Chunking** — why 600 chars with 120 overlap; boundary-aware splitting; too-large chunks dilute relevance, too-small chunks lose context.
2. **Embeddings** — text → vector; similar meaning → nearby vectors; cosine similarity on L2-normalized vectors is just a dot product. Local hashed bag-of-words captures lexical similarity only; real embedding models capture semantics ("car" ≈ "automobile").
3. **Hybrid retrieval** — dense search misses exact identifiers; lexical overlap fixes that. Weighting 0.75/0.25 is a tunable trade-off you would validate with the eval set.
4. **Grounding & citations** — the model may only answer from retrieved context and must cite; extractive fallback cannot hallucinate because it quotes retrieved sentences.
5. **Evaluation** — Recall@3: was the right document in the top 3? MRR: how high did it rank on average (1/rank)? Retrieval quality gates answer quality.
6. **Production scaling** — pgvector + HNSW index instead of in-memory scan; Kafka-backed ingestion with idempotent chunk IDs (content hash) so reprocessing is safe; log chunk IDs, latency, tokens and cost per request.

## Likely interview questions
- How would you handle PDFs/tables? (parser → layout-aware chunking, keep table rows together, store page metadata for citations)
- How do you stop hallucinations? (grounding prompt, citations, refusal when retrieval score is low, groundedness evaluation)
- Dense vs sparse retrieval? (semantic vs exact-match; hybrid + reranking with a cross-encoder for top candidates)
- How would you evaluate answer quality, not just retrieval? (labelled QA pairs, faithfulness/groundedness scoring, human review sampling)
- Cost/latency trade-offs? (smaller embedding model, cache embeddings by content hash, topK tuning, streaming generation)

## Honest framing
This is a personal learning project, not production experience. Say exactly that, then talk about what you measured and what you would change at scale. Interviewers respect that far more than inflated claims.
