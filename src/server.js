import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { RagPipeline } from './rag.js';
import { loadSampleCorpus } from './eval.js';

const pipeline = new RagPipeline();
const docs = await loadSampleCorpus();
const indexed = await pipeline.ingest(docs);
console.log(`Indexed ${indexed.documents} documents / ${indexed.chunks} chunks (${pipeline.embedder.name})`);

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

async function readJson(req) {
  const parts = [];
  for await (const part of req) parts.push(part);
  return JSON.parse(Buffer.concat(parts).toString() || '{}');
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/') {
      return send(res, 200, await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), 'text/html');
    }
    if (req.method === 'GET' && url.pathname === '/health') {
      return send(res, 200, { status: 'ok', chunks: pipeline.store.size, embedder: pipeline.embedder.name });
    }
    if (req.method === 'POST' && url.pathname === '/api/ask') {
      const { question } = await readJson(req);
      if (!question?.trim()) return send(res, 400, { error: 'question is required' });
      return send(res, 200, await pipeline.answer(question));
    }
    if (req.method === 'POST' && url.pathname === '/api/ingest') {
      const { id, title, text } = await readJson(req);
      if (!id || !text) return send(res, 400, { error: 'id and text are required' });
      return send(res, 201, await pipeline.ingest([{ id, title: title ?? id, text }]));
    }
    return send(res, 404, { error: 'not found' });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: error.message });
  }
});

const port = process.env.PORT ?? 3000;
server.listen(port, () => console.log(`DocuMind RAG listening on http://localhost:${port}`));
