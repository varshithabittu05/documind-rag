import { cosineSimilarity } from './embeddings.js';

// In-memory vector store with the same interface a pgvector-backed store
// would expose (upsert chunks, similarity search with metadata filters).
// Swapping this class for PostgreSQL + pgvector is the production step;
// the RAG pipeline above it does not change.
export class VectorStore {
  constructor() { this.chunks = []; }

  upsert(chunks) {
    const byId = new Map(this.chunks.map((c) => [c.id, c]));
    for (const chunk of chunks) byId.set(chunk.id, chunk);
    this.chunks = [...byId.values()];
    return chunks.length;
  }

  search(queryVector, { topK = 5, filter = null } = {}) {
    return this.chunks
      .filter((c) => !filter || Object.entries(filter).every(([k, v]) => c.metadata[k] === v))
      .map((chunk) => ({ chunk, score: cosineSimilarity(queryVector, chunk.embedding) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  get size() { return this.chunks.length; }
  clear() { this.chunks = []; }
}
