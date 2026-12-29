// Embedding providers.
//
// LocalEmbedder is a dependency-free hashed bag-of-words embedder so the
// project runs and can be evaluated with no API key. It captures lexical
// similarity, not deep semantics. OpenAIEmbedder is the production path:
// set OPENAI_API_KEY and EMBEDDING_PROVIDER=openai.

const STOP = new Set('a an the and or of to in is are was were for on with as by at from that this it be can how what why when which who'.split(' '));

export function tokenize(text) {
  return text.toLowerCase().match(/[a-z0-9]+/g)?.filter((t) => !STOP.has(t) && t.length > 1) ?? [];
}

function hash(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export class LocalEmbedder {
  constructor(dimensions = 512) { this.dimensions = dimensions; this.name = 'local-hashed-bow'; }
  async embed(texts) {
    return texts.map((text) => {
      const vector = new Array(this.dimensions).fill(0);
      const tokens = tokenize(text);
      const counts = new Map();
      for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
      for (const [token, count] of counts) {
        // Sublinear term frequency dampens repeated common words.
        vector[hash(token) % this.dimensions] += 1 + Math.log(count);
      }
      return normalize(vector);
    });
  }
}

export class OpenAIEmbedder {
  constructor(apiKey = process.env.OPENAI_API_KEY, model = process.env.EMBEDDING_MODEL ?? 'text-embedding-3-small') {
    if (!apiKey) throw new Error('OPENAI_API_KEY is required for OpenAIEmbedder');
    this.apiKey = apiKey; this.model = model; this.name = `openai:${model}`;
  }
  async embed(texts) {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: this.model, input: texts }),
    });
    if (!res.ok) throw new Error(`Embedding request failed: ${res.status} ${await res.text()}`);
    const json = await res.json();
    return json.data.sort((a, b) => a.index - b.index).map((d) => normalize(d.embedding));
  }
}

export function createEmbedder() {
  return process.env.EMBEDDING_PROVIDER === 'openai' ? new OpenAIEmbedder() : new LocalEmbedder();
}

export function normalize(vector) {
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

export function cosineSimilarity(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum; // vectors are L2-normalized, so dot product == cosine
}
