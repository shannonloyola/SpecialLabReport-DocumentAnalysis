const DEFAULT_STOP_WORDS = new Set([
  "the", "is", "in", "and", "to", "of", "a", "an", "it", "for", "on", "with", "by", "that",
  "this", "as", "are", "from", "or", "be", "at", "which", "was", "has", "have", "their",
  "into", "than", "then", "them", "they", "will", "would", "should", "can", "could", "what",
  "when", "where", "why", "how", "your", "about", "between", "also", "there", "these", "those",
]);

export interface TfIdfDocument {
  id: string;
  text: string;
}

export interface TfIdfModel {
  vocabulary: string[];
  idf: Record<string, number>;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u201c\u201d\u2014]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .map((t) => {
      if (t.endsWith("ies") && t.length > 4) return t.slice(0, -3) + "y";
      if (t.endsWith("s") && t.length > 3 && !t.endsWith("ss") && !t.endsWith("us") && !t.endsWith("is")) return t.slice(0, -1);
      return t;
    })
    .filter((token) => token && !DEFAULT_STOP_WORDS.has(token) && token.length > 1);
}

export function buildTfIdfModel(documents: TfIdfDocument[]): TfIdfModel {
  const tokenizedDocs = documents.map((doc) => Array.from(new Set(tokenize(doc.text))));
  const vocabSet = new Set<string>();
  const docFreq: Record<string, number> = {};

  tokenizedDocs.forEach((tokens) => {
    tokens.forEach((token) => {
      vocabSet.add(token);
      docFreq[token] = (docFreq[token] || 0) + 1;
    });
  });

  const vocabulary = Array.from(vocabSet).sort();
  const totalDocs = Math.max(documents.length, 1);
  const idf = vocabulary.reduce<Record<string, number>>((acc, token) => {
    const df = docFreq[token] || 0;
    acc[token] = Math.log((1 + totalDocs) / (1 + df)) + 1;
    return acc;
  }, {});

  return { vocabulary, idf };
}

export function buildTfIdfVector(text: string, model: TfIdfModel): Record<string, number> {
  const tokens = tokenize(text);
  const termFreq = tokens.reduce<Record<string, number>>((acc, token) => {
    acc[token] = (acc[token] || 0) + 1;
    return acc;
  }, {});

  const tokenCount = Math.max(tokens.length, 1);
  return model.vocabulary.reduce<Record<string, number>>((acc, token) => {
    const tf = (termFreq[token] || 0) / tokenCount;
    acc[token] = tf * (model.idf[token] || 0);
    return acc;
  }, {});
}

export function cosineSimilarity(a: Record<string, number>, b: Record<string, number>): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  keys.forEach((key) => {
    const av = a[key] || 0;
    const bv = b[key] || 0;
    dot += av * bv;
    magnitudeA += av * av;
    magnitudeB += bv * bv;
  });

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

export function extractKeyTerms(text: string, limit = 8): string[] {
  const tokens = tokenize(text);
  const frequencies = tokens.reduce<Record<string, number>>((acc, token) => {
    acc[token] = (acc[token] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(frequencies)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([token]) => token);
}
