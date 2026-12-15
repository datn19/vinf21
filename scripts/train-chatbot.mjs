import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products } from '../data/products.js';
import { accessories } from '../data/accessories.js';
import { vehicleSpecifications } from '../data/vehicle-specifications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const corpusPath = path.join(root, 'data', 'chatbot-corpus.json');
const outputPath = path.join(root, 'data', 'chatbot-model.js');

const STOPWORDS = new Set([
  'la',
  'va',
  'cua',
  'co',
  'cho',
  'voi',
  'trong',
  'duoc',
  'nhung',
  'cac',
  'mot',
  'nhu',
  'the',
  'nao',
  'khong',
  'toi',
  'minh',
  'ban',
  'em',
  'anh',
  'chi',
  'gi',
  'a',
  'oi',
  'nhe',
  'nha',
  'vay',
  'thi',
  'den',
  'tu',
  've',
  'tai',
  'de',
  'khi',
  'ma',
  'hay',
  'hoac',
  'bi',
  'se',
  'da',
  'dang',
  'is',
  'are',
  'the',
  'a',
  'an',
  'to',
  'of',
  'for',
  'in',
  'on',
  'with',
  'and',
  'or',
  'how',
  'what',
  'can',
  'do',
  'you',
  'me',
  'my',
]);

export function normalizeText(text, synonyms = {}) {
  let clean = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.]/g, ' ')
    .replace(/\b(vf)\s*(\d+|wild|mpv\s*7)\b/g, (_, prefix, rest) =>
      `${prefix}${rest.replace(/\s+/g, '')}`,
    )
    .replace(/\s+/g, ' ')
    .trim();

  for (const [from, to] of Object.entries(synonyms)) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`\\b${escaped}\\b`, 'g'), to);
  }
  return clean.replace(/\s+/g, ' ').trim();
}

export function tokenize(text, synonyms = {}) {
  const clean = normalizeText(text, synonyms);
  if (!clean) return [];
  const rawWords = clean.split(' ').filter(Boolean);
  const words = rawWords.filter((w) => w.length > 1 && !STOPWORDS.has(w));
  const base = words.length ? words : rawWords;
  const tokens = [...base];
  for (let i = 0; i < base.length - 1; i++) {
    tokens.push(`${base[i]}_${base[i + 1]}`);
  }
  return tokens;
}

function buildTfVector(tokens, idf) {
  const counts = new Map();
  for (const token of tokens) {
    if (!idf.has(token)) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  const vec = {};
  let normSq = 0;
  for (const [token, count] of counts) {
    const weight = (1 + Math.log(count)) * idf.get(token);
    vec[token] = weight;
    normSq += weight * weight;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const token of Object.keys(vec)) {
      vec[token] = Number((vec[token] / norm).toFixed(4));
    }
  }
  return vec;
}

function cosine(a, b) {
  let sum = 0;
  for (const [k, v] of Object.entries(a)) {
    if (b[k]) sum += v * b[k];
  }
  return sum;
}

function buildVehicleAliases(product) {
  const aliases = new Set();
  const add = (value) => {
    const norm = normalizeText(value);
    if (norm && norm.length >= 2) aliases.add(norm);
  };
  add(product.name);
  add(product.id.replace(/-/g, ' '));
  add(product.name.replace(/^VinFast\s+/i, ''));
  if (/^vf\d+/i.test(product.id)) {
    add(product.id);
    add(product.id.replace(/^vf/i, 'vf '));
  }
  if (product.id === 'vf8-new') {
    add('vf8 new');
    add('vf8 2026');
    add('vf 8 2026');
    add('vf8 the all new');
  }
  if (product.id === 'vf-mpv7') {
    add('vfmpv7');
    add('mpv7');
    add('mpv 7');
  }
  if (product.id === 'vf-wild') {
    add('vfwild');
    add('wild');
  }
  if (product.id === 'drgnfly') {
    add('dragonfly');
    add('vf drgnfly');
    add('xe dap dien');
  }
  if (product.id === 'lux-a') {
    add('lux a');
    add('lux a2.0');
    add('lux a 2.0');
  }
  if (product.id === 'lux-sa') {
    add('lux sa');
    add('lux sa2.0');
    add('lux sa 2.0');
  }
  return [...aliases];
}

async function main() {
  const corpus = JSON.parse(await fs.readFile(corpusPath, 'utf8'));
  const synonyms = corpus.synonyms || {};

  // Build document frequency across all training utterances
  const docs = [];
  for (const intent of corpus.intents) {
    for (const utterance of intent.utterances) {
      docs.push({
        intentId: intent.id,
        utterance,
        tokens: tokenize(utterance, synonyms),
      });
    }
  }

  // Build intent-level document frequency (discriminative across intents)
  const intentDf = new Map();
  for (const intent of corpus.intents) {
    const intentTokens = new Set();
    for (const utterance of intent.utterances) {
      for (const token of tokenize(utterance, synonyms)) {
        intentTokens.add(token);
      }
    }
    for (const token of intentTokens) {
      intentDf.set(token, (intentDf.get(token) || 0) + 1);
    }
  }

  const totalIntents = corpus.intents.length;
  const idf = new Map();
  for (const [token, freq] of intentDf) {
    idf.set(
      token,
      Number((Math.log((totalIntents + 1) / (freq + 1)) + 1).toFixed(4)),
    );
  }

  // Build per-intent centroid + utterance vectors
  const trainedIntents = corpus.intents.map((intent) => {
    const intentDocs = docs.filter((d) => d.intentId === intent.id);
    const utteranceVectors = intentDocs.map((d) => buildTfVector(d.tokens, idf));

    // Centroid vector (average of utterance vectors, L2-normalized)
    const centroidRaw = {};
    for (const vec of utteranceVectors) {
      for (const [k, v] of Object.entries(vec)) {
        centroidRaw[k] = (centroidRaw[k] || 0) + v;
      }
    }
    let normSq = 0;
    for (const v of Object.values(centroidRaw)) normSq += v * v;
    const norm = Math.sqrt(normSq);
    const centroid = {};
    if (norm > 0) {
      for (const [k, v] of Object.entries(centroidRaw)) {
        centroid[k] = Number((v / norm).toFixed(4));
      }
    }

    return {
      id: intent.id,
      category: intent.category,
      answer: intent.answer,
      links: intent.links || [],
      suggestions: intent.suggestions || [],
      centroid,
      utteranceVectors,
    };
  });

  // Leave-One-Out Cross-Validation (LOOCV)
  let correct = 0;
  for (let i = 0; i < docs.length; i++) {
    const testDoc = docs[i];
    const queryVec = buildTfVector(testDoc.tokens, idf);
    let bestIntent = null;
    let bestScore = -1;

    for (const intent of corpus.intents) {
      const candidates = docs.filter(
        (d, idx) => d.intentId === intent.id && idx !== i,
      );
      if (!candidates.length) continue;
      let maxSim = 0;
      const centroidRaw = {};
      for (const cand of candidates) {
        const vec = buildTfVector(cand.tokens, idf);
        const sim = cosine(queryVec, vec);
        if (sim > maxSim) maxSim = sim;
        for (const [k, v] of Object.entries(vec)) {
          centroidRaw[k] = (centroidRaw[k] || 0) + v;
        }
      }
      let normSq = 0;
      for (const v of Object.values(centroidRaw)) normSq += v * v;
      const norm = Math.sqrt(normSq) || 1;
      const centroid = {};
      for (const [k, v] of Object.entries(centroidRaw)) centroid[k] = v / norm;
      const centroidSim = cosine(queryVec, centroid);
      const score = 0.65 * maxSim + 0.35 * centroidSim;
      if (score > bestScore) {
        bestScore = score;
        bestIntent = intent.id;
      }
    }
    if (bestIntent === testDoc.intentId) correct++;
  }

  const accuracy = Number(((correct / docs.length) * 100).toFixed(1));

  // Build compact vehicle alias lookup from live project data
  const vehicleIndex = products.map((product) => {
    const spec = vehicleSpecifications.find(
      (s) => s.id === (product.detailPath || product.id),
    );
    return {
      id: product.id,
      name: product.name,
      group: product.group,
      segment: product.segment || '',
      seats: product.seats || null,
      price: Number.isFinite(product.price) ? product.price : null,
      range: product.range || '',
      detailPath: product.detailPath || '',
      aliases: buildVehicleAliases(product),
      variantCount: spec?.variants?.length || product.versions?.length || 1,
    };
  });

  const model = {
    meta: {
      trainedAt: new Date().toISOString(),
      corpusVersion: corpus.version,
      intentCount: trainedIntents.length,
      utteranceCount: docs.length,
      vocabularySize: idf.size,
      vehicleCount: vehicleIndex.length,
      accessoryCount: accessories.length,
      loocvAccuracy: accuracy,
    },
    synonyms,
    idf: Object.fromEntries(idf),
    intents: trainedIntents,
    vehicleIndex,
  };

  const fileContent = `// Auto-generated by scripts/train-chatbot.mjs — do not edit manually.\n// Run "npm run chatbot:train" to retrain after updating data/chatbot-corpus.json or product data.\nexport const chatbotModel = ${JSON.stringify(model)};\n`;

  await fs.writeFile(outputPath, fileContent, 'utf8');

  console.log('Chatbot model trained successfully!');
  console.log(`- Intents: ${model.meta.intentCount}`);
  console.log(`- Training utterances: ${model.meta.utteranceCount}`);
  console.log(`- Vocabulary size (unigrams + bigrams): ${model.meta.vocabularySize}`);
  console.log(`- Vehicles indexed: ${model.meta.vehicleCount}`);
  console.log(`- Accessories indexed: ${model.meta.accessoryCount}`);
  console.log(`- Leave-One-Out CV accuracy: ${model.meta.loocvAccuracy}% (${correct}/${docs.length})`);
  console.log(`- Output written to: ${path.relative(root, outputPath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
