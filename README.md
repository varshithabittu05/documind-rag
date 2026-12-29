# DocuMind RAG

Document question-answering with **retrieval-augmented generation (RAG)**, grounded citations, and a retrieval evaluation harness. Built with Node.js and zero runtime dependencies, so it runs anywhere with `node` alone — no API key required for the local demo.

## Why this project

Most RAG demos stop at "chat with your PDF". This one focuses on the parts that decide production quality:

- **Hybrid retrieval** — dense vector similarity plus a lexical-overlap boost, so exact identifiers (error codes, job IDs) stay retrievable.
- **Grounded answers with citations** — every answer references the retrieved passages it came from; with no LLM key it falls back to extractive answers built only from retrieved text, so it cannot hallucinate beyond the corpus.
- **Retrieval evaluation** — a labelled question set scored with Recall@k and MRR, wired into the test suite as a quality gate.
- **Provider abstraction** — embeddings and generation sit behind interfaces. Local hashed bag-of-words embedder for offline use; OpenAI embeddings + chat model when keys are provided. The in-memory vector store exposes the same interface a PostgreSQL + pgvector store would.

## Architecture

```
documents ──► chunker (600 chars, 120 overlap, boundary-aware)
          ──► embedder (local hashed BoW | OpenAI text-embedding-3-small)
          ──► vector store (cosine similarity, metadata filters)
question  ──► embed ──► hybrid retrieve (0.75·vector + 0.25·lexical)
          ──► generate (LLM with citation prompt | extractive fallback)
          ──► answer + citations
```

## Run it

```bash
npm start          # http://localhost:3000  (UI + API)
npm test           # unit + evaluation quality gate
npm run eval       # Recall@3 / MRR report on the labelled question set
```

API:

```bash
curl -X POST localhost:3000/api/ask -H 'Content-Type: application/json' \
  -d '{"question":"How does Kafka decouple LLM localisation from user latency?"}'

curl -X POST localhost:3000/api/ingest -H 'Content-Type: application/json' \
  -d '{"id":"my-doc","title":"My Doc","text":"..."}'
```

## Evaluation results

On the bundled corpus (6 engineering documents, 12 chunks, 8 labelled questions) with the local embedder:

```
Recall@3: 1.000   MRR: 1.000
```

That is a small, clean corpus, so treat it as a regression gate rather than a benchmark. The harness is the point: add harder questions, swap in OpenAI embeddings, and watch the metrics move.

## Production path

| Demo choice | Production upgrade |
|---|---|
| In-memory vector store | PostgreSQL + pgvector with HNSW index |
| Local hashed embedder | OpenAI / Azure OpenAI embeddings (`EMBEDDING_PROVIDER=openai`) |
| Extractive answers | LLM generation with citation enforcement (`GENERATION_PROVIDER=openai`) |
| Sync ingest endpoint | Queue-backed ingestion workers (Kafka) with idempotent chunk IDs |
| Recall@k / MRR only | + groundedness checks, latency/cost logging per request |

## Configuration

See `.env.example`. Everything is optional; defaults run fully offline.

## License

MIT
