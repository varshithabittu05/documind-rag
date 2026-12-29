import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkText } from '../src/chunker.js';
import { LocalEmbedder, cosineSimilarity } from '../src/embeddings.js';
import { RagPipeline } from '../src/rag.js';
import { loadSampleCorpus, evaluate } from '../src/eval.js';
import { readFile } from 'node:fs/promises';

test('chunker produces overlapping chunks and rejects bad overlap', () => {
  const chunks = chunkText('word '.repeat(400), { chunkSize: 200, overlap: 50 });
  assert.ok(chunks.length > 3);
  assert.throws(() => chunkText('x', { chunkSize: 10, overlap: 10 }));
  assert.deepEqual(chunkText('   '), []);
});

test('embeddings are normalized and similar text scores higher', async () => {
  const embedder = new LocalEmbedder();
  const [a, b, c] = await embedder.embed([
    'Kafka consumers process events from topics',
    'Kafka topics deliver events to consumers',
    'PostgreSQL indexes speed up queries',
  ]);
  assert.ok(Math.abs(Math.sqrt(a.reduce((s, v) => s + v * v, 0)) - 1) < 1e-9);
  assert.ok(cosineSimilarity(a, b) > cosineSimilarity(a, c));
});

test('pipeline retrieves the right document and cites it', async () => {
  const pipeline = new RagPipeline();
  await pipeline.ingest(await loadSampleCorpus());
  const result = await pipeline.answer('How does Kafka decouple LLM localisation from user latency?');
  assert.equal(result.citations[0].source, 'kafka-event-streaming');
  assert.match(result.answer, /\[1\]/);
});

test('retrieval evaluation meets the quality bar', async () => {
  const pipeline = new RagPipeline();
  await pipeline.ingest(await loadSampleCorpus());
  const questions = JSON.parse(await readFile(new URL('../eval/questions.json', import.meta.url), 'utf8'));
  const result = await evaluate(pipeline, questions, 3);
  assert.ok(result['recall@3'] >= 0.85, `recall@3 was ${result['recall@3']}`);
  assert.ok(result.mrr >= 0.7, `mrr was ${result.mrr}`);
});
