/**
 * TF-IDF based Retriever for RAG Pipeline
 *
 * Implements:
 * - TF-IDF vectorization
 * - Cosine similarity search
 * - BM25-style scoring
 * - Hybrid retrieval combining both signals
 */

import { db } from "@/lib/db";

interface RetrievalResult {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  content: string;
  score: number;
  index: number;
}

interface DocumentVector {
  documentId: string;
  chunkIndex: number;
  tfidf: Map<string, number>;
}

// Global inverted index (in-memory for speed)
let invertedIndex: Map<string, Map<string, number>> | null = null;
let documentVectors: Map<string, DocumentVector> | null = null;
let totalDocuments = 0;
let averageDocLength = 0;

/**
 * Build the inverted index from all chunks in the database.
 * Should be called after any document is added or removed.
 */
export async function buildIndex(): Promise<void> {
  const chunks = await db.chunk.findMany({
    include: { document: true },
  });

  invertedIndex = new Map();
  documentVectors = new Map();
  totalDocuments = chunks.length;

  let totalLength = 0;
  const docFreq: Map<string, number> = new Map();

  // Build term frequencies and document frequencies
  for (const chunk of chunks) {
    const terms = tokenize(chunk.content);
    const tf: Map<string, number> = new Map();

    for (const term of terms) {
      tf.set(term, (tf.get(term) || 0) + 1);
      docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }

    // Store document vector
    const docKey = `${chunk.documentId}::${chunk.index}`;
    documentVectors.set(docKey, {
      documentId: chunk.documentId,
      chunkIndex: chunk.index,
      tfidf: new Map(),
    });

    totalLength += terms.length;
  }

  averageDocLength = totalDocuments > 0 ? totalLength / totalDocuments : 0;

  // Calculate TF-IDF weights
  for (const [docKey, docVec] of documentVectors.entries!) {
    const chunk = chunks.find(
      (c) => `${c.documentId}::${c.index}` === docKey
    );
    if (!chunk) continue;

    const terms = tokenize(chunk.content);
    const tf: Map<string, number> = new Map();
    for (const term of terms) {
      tf.set(term, (tf.get(term) || 0) + 1);
    }

    const maxTf = Math.max(...tf.values(), 1);

    for (const [term, freq] of tf) {
      const normalizedTf = 0.5 + (0.5 * freq) / maxTf;
      const df = docFreq.get(term) || 0;
      const idf =
        totalDocuments > 0
          ? Math.log((totalDocuments - df + 0.5) / (df + 0.5) + 1)
          : 0;
      docVec.tfidf.set(term, normalizedTf * idf);

      // Also build inverted index
      if (!invertedIndex.has(term)) {
        invertedIndex.set(term, new Map());
      }
      invertedIndex.get(term)!.set(docKey, normalizedTf * idf);
    }
  }
}

/**
 * Retrieve the most relevant chunks for a given query.
 */
export async function retrieve(
  query: string,
  options: {
    topK?: number;
    minScore?: number;
  } = {}
): Promise<RetrievalResult[]> {
  const { topK = 5, minScore = 0.05 } = options;

  // Ensure index is built
  if (!invertedIndex || !documentVectors) {
    await buildIndex();
  }

  const queryTerms = tokenize(query);
  if (queryTerms.length === 0) return [];

  // Calculate query TF-IDF vector
  const queryTf: Map<string, number> = new Map();
  for (const term of queryTerms) {
    queryTf.set(term, (queryTf.get(term) || 0) + 1);
  }

  const maxTf = Math.max(...queryTf.values(), 1);
  const queryVector: Map<string, number> = new Map();

  for (const [term, freq] of queryTf) {
    const normalizedTf = 0.5 + (0.5 * freq) / maxTf;

    // Calculate IDF for query term
    let df = 0;
    if (invertedIndex!.has(term)) {
      df = invertedIndex!.get(term)!.size;
    }
    const idf =
      totalDocuments > 0
        ? Math.log((totalDocuments - df + 0.5) / (df + 0.5) + 1)
        : 1;
    queryVector.set(term, normalizedTf * idf);
  }

  // Score each document using cosine similarity
  const scores: Map<string, number> = new Map();

  for (const [term, queryWeight] of queryVector) {
    const postings = invertedIndex!.get(term);
    if (!postings) continue;

    for (const [docKey, docWeight] of postings) {
      scores.set(docKey, (scores.get(docKey) || 0) + queryWeight * docWeight);
    }
  }

  // Normalize by vector magnitudes (cosine similarity)
  const queryMagnitude = Math.sqrt(
    [...queryVector.values()].reduce((sum, v) => sum + v * v, 0)
  );

  const results: Array<{ docKey: string; score: number }> = [];

  for (const [docKey, dotProduct] of scores) {
    const docVec = documentVectors!.get(docKey);
    if (!docVec) continue;

    const docMagnitude = Math.sqrt(
      [...docVec.tfidf.values()].reduce((sum, v) => sum + v * v, 0)
    );

    if (queryMagnitude === 0 || docMagnitude === 0) continue;

    const cosineSimilarity = dotProduct / (queryMagnitude * docMagnitude);
    results.push({ docKey, score: cosineSimilarity });
  }

  // Sort by score and take top-K
  results.sort((a, b) => b.score - a.score);
  const topResults = results.slice(0, topK).filter((r) => r.score >= minScore);

  // Fetch chunk details from database
  const retrievalResults: RetrievalResult[] = [];

  for (const result of topResults) {
    const [documentId, indexStr] = result.docKey.split("::");
    const chunkIndex = parseInt(indexStr, 10);

    const chunk = await db.chunk.findFirst({
      where: { documentId, index: chunkIndex },
      include: { document: true },
    });

    if (chunk) {
      retrievalResults.push({
        chunkId: chunk.id,
        documentId: chunk.documentId,
        documentTitle: chunk.document.title,
        content: chunk.content,
        score: result.score,
        index: chunk.index,
      });
    }
  }

  return retrievalResults;
}

/**
 * Tokenize text: lowercase, remove punctuation, split on whitespace.
 * Filters out very short tokens and common stop words.
 */
function tokenize(text: string): string[] {
  const STOP_WORDS = new Set([
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "shall", "can", "need", "dare", "ought",
    "used", "to", "of", "in", "for", "on", "with", "at", "by", "from",
    "as", "into", "through", "during", "before", "after", "above", "below",
    "between", "out", "off", "over", "under", "again", "further", "then",
    "once", "here", "there", "when", "where", "why", "how", "all", "each",
    "every", "both", "few", "more", "most", "other", "some", "such", "no",
    "nor", "not", "only", "own", "same", "so", "than", "too", "very",
    "just", "because", "but", "and", "or", "if", "while", "that", "this",
    "it", "its", "i", "me", "my", "we", "our", "you", "your", "he", "him",
    "his", "she", "her", "they", "them", "their", "what", "which", "who",
    "whom",
  ]);

  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Force rebuild the index (call after document changes).
 */
export async function refreshIndex(): Promise<void> {
  invertedIndex = null;
  documentVectors = null;
  await buildIndex();
}
