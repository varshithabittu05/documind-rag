import { createHash } from 'node:crypto';
import { chunkText } from './chunker.js';
import { createEmbedder, tokenize } from './embeddings.js';
import { VectorStore } from './store.js';

export class RagPipeline {
  constructor({ embedder = createEmbedder(), store = new VectorStore() } = {}) {
    this.embedder = embedder;
    this.store = store;
  }

  async ingest(documents) {
    const pending = [];
    for (const doc of documents) {
      const pieces = chunkText(doc.text);
      pieces.forEach((text, index) => {
        pending.push({
          id: createHash('sha256').update(`${doc.id}:${index}:${text}`).digest('hex').slice(0, 16),
          documentId: doc.id,
          title: doc.title,
          text,
          metadata: { source: doc.id, chunkIndex: index, ...(doc.metadata ?? {}) },
        });
      });
    }
    const vectors = await this.embedder.embed(pending.map((c) => c.text));
    pending.forEach((chunk, i) => { chunk.embedding = vectors[i]; });
    this.store.upsert(pending);
    return { documents: documents.length, chunks: pending.length };
  }

  // Hybrid retrieval: dense vector similarity plus a lexical overlap boost.
  // Pure dense search can miss exact identifiers (job IDs, error codes);
  // the keyword term keeps those retrievable.
  async retrieve(question, { topK = 5 } = {}) {
    const [queryVector] = await this.embedder.embed([question]);
    const candidates = this.store.search(queryVector, { topK: Math.max(topK * 4, 20) });
    const queryTokens = new Set(tokenize(question));
    const rescored = candidates.map(({ chunk, score }) => {
      const chunkTokens = new Set(tokenize(chunk.text));
      const overlap = [...queryTokens].filter((t) => chunkTokens.has(t)).length;
      const lexical = queryTokens.size ? overlap / queryTokens.size : 0;
      return { chunk, score: 0.75 * score + 0.25 * lexical, vectorScore: score, lexicalScore: lexical };
    });
    return rescored.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  async answer(question, { topK = 4 } = {}) {
    const hits = await this.retrieve(question, { topK });
    const citations = hits.map((h, i) => ({
      ref: i + 1,
      title: h.chunk.title,
      source: h.chunk.documentId,
      score: Number(h.score.toFixed(4)),
      excerpt: h.chunk.text.slice(0, 280),
    }));
    if (!hits.length || hits[0].score < 0.05) {
      return { answer: "I don't have enough information in the indexed documents to answer that.", citations: [] };
    }
    const llmAnswer = await this.generateWithLlm(question, hits);
    return { answer: llmAnswer ?? extractiveAnswer(question, hits), citations, grounded: true };
  }

  // Optional generation step. Without an API key the pipeline falls back to
  // an extractive answer built only from retrieved text, so it can never
  // hallucinate beyond the corpus in local/demo mode.
  async generateWithLlm(question, hits) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || process.env.GENERATION_PROVIDER !== 'openai') return null;
    const context = hits.map((h, i) => `[${i + 1}] (${h.chunk.title})\n${h.chunk.text}`).join('\n\n');
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.CHAT_MODEL ?? 'gpt-4o-mini',
        temperature: 0,
        messages: [
          { role: 'system', content: 'Answer only from the provided context. Cite sources like [1]. If the context is insufficient, say so.' },
          { role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Chat request failed: ${res.status} ${await res.text()}`);
    const json = await res.json();
    return json.choices[0].message.content;
  }
}

function extractiveAnswer(question, hits) {
  const queryTokens = new Set(tokenize(question));
  const sentences = hits.flatMap((h, i) =>
    h.chunk.text.split(/(?<=[.!?])\s+/).map((sentence) => ({ sentence: sentence.trim(), ref: i + 1 })),
  );
  const ranked = sentences
    .map((s) => ({ ...s, hits: tokenize(s.sentence).filter((t) => queryTokens.has(t)).length }))
    .filter((s) => s.sentence.length > 20)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3);
  const chosen = (ranked.length ? ranked : sentences.slice(0, 2))
    .sort((a, b) => a.ref - b.ref)
    .map((s) => `${s.sentence} [${s.ref}]`);
  return chosen.join(' ');
}
