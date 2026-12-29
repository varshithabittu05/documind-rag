import { readFile, readdir } from 'node:fs/promises';
import { RagPipeline } from './rag.js';

// Retrieval evaluation: for each labelled question we know which document
// should be retrieved. We report Recall@k (was the right document in the
// top k?) and MRR (how high did it rank?). These measure the retriever,
// which is where most RAG quality is won or lost.
export async function loadSampleCorpus(dir = new URL('../data/sample-docs/', import.meta.url)) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  return Promise.all(files.map(async (file) => ({
    id: file.replace(/\.md$/, ''),
    title: file.replace(/\.md$/, '').replace(/-/g, ' '),
    text: await readFile(new URL(file, dir), 'utf8'),
  })));
}

export async function evaluate(pipeline, questions, k = 3) {
  let recallHits = 0;
  let reciprocalRankSum = 0;
  const rows = [];
  for (const q of questions) {
    const hits = await pipeline.retrieve(q.question, { topK: k });
    const docIds = hits.map((h) => h.chunk.documentId);
    const rank = docIds.indexOf(q.expectedDocument) + 1; // 0 if absent
    if (rank > 0) { recallHits++; reciprocalRankSum += 1 / rank; }
    rows.push({ question: q.question, expected: q.expectedDocument, retrieved: docIds, rank: rank || null });
  }
  return {
    questions: questions.length,
    [`recall@${k}`]: Number((recallHits / questions.length).toFixed(3)),
    mrr: Number((reciprocalRankSum / questions.length).toFixed(3)),
    rows,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pipeline = new RagPipeline();
  const docs = await loadSampleCorpus();
  const { chunks } = await pipeline.ingest(docs);
  const questions = JSON.parse(await readFile(new URL('../eval/questions.json', import.meta.url), 'utf8'));
  const result = await evaluate(pipeline, questions, 3);
  console.log(`Indexed ${docs.length} documents / ${chunks} chunks with ${pipeline.embedder.name}`);
  for (const row of result.rows) {
    console.log(`${row.rank ? 'PASS' : 'MISS'} rank=${row.rank ?? '-'} expected=${row.expected} got=[${row.retrieved.join(', ')}] :: ${row.question}`);
  }
  console.log(`\nRecall@3: ${result['recall@3']}  MRR: ${result.mrr}  (${result.questions} questions)`);
}
