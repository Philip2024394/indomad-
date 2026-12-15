// Quick probe of tesseract.js v7 return shape
import { createWorker } from 'tesseract.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IMG = path.resolve(HERE, '..', '..', '..', 'apps', 'web', 'public', 'product-images', 'adjustable-digital-soldering-iron-60w', '1.jpg');

const worker = await createWorker(['ind', 'eng']);
const { data } = await worker.recognize(IMG, {}, { blocks: true });
console.log('Top-level keys:', Object.keys(data));
console.log('confidence:', data.confidence);
console.log('blocks?', Array.isArray(data.blocks) ? data.blocks.length : typeof data.blocks);
if (Array.isArray(data.blocks) && data.blocks[0]) {
  console.log('block[0] keys:', Object.keys(data.blocks[0]));
  console.log('block[0] text:', (data.blocks[0].text ?? '').slice(0,100));
  if (data.blocks[0].paragraphs?.[0]?.lines?.[0]?.words?.[0]) {
    console.log('sample word:', data.blocks[0].paragraphs[0].lines[0].words[0]);
  }
}
await worker.terminate();
