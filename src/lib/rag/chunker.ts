/**
 * Text Chunking Utility for RAG Pipeline
 *
 * Implements multiple chunking strategies:
 * - Fixed-size chunking with overlap
 * - Sentence-based chunking
 * - Semantic paragraph chunking
 */

export interface Chunk {
  content: string;
  index: number;
  tokenCount: number;
}

const TOKENS_PER_WORD = 1.3; // Average tokens per word for English

/**
 * Split text into chunks using fixed-size windows with overlap.
 */
export function chunkText(
  text: string,
  options: {
    chunkSize?: number;    // Target chunk size in tokens
    overlap?: number;      // Overlap between chunks in tokens
    separator?: string;    // Preferred split point
  } = {}
): Chunk[] {
  const {
    chunkSize = 500,
    overlap = 100,
  } = options;

  if (!text || text.trim().length === 0) return [];

  // Normalize whitespace
  const normalized = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n");

  // Split into paragraphs first
  const paragraphs = normalized
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: Chunk[] = [];
  let buffer = "";
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    const bufferTokens = estimateTokens(buffer);
    const paraTokens = estimateTokens(paragraph);

    if (bufferTokens + paraTokens > chunkSize && buffer.length > 0) {
      // Save current buffer as a chunk
      chunks.push({
        content: buffer.trim(),
        index: chunkIndex++,
        tokenCount: estimateTokens(buffer),
      });

      // Keep overlap from the end of the buffer
      const overlapTokens = Math.min(overlap, estimateTokens(buffer));
      const overlapWords = buffer.split(/\s+/);
      const overlapWordCount = Math.ceil(overlapTokens / TOKENS_PER_WORD);
      buffer = overlapWords.slice(-overlapWordCount).join(" ") + "\n\n";
    }

    buffer += paragraph + "\n\n";
  }

  // Don't forget the remaining buffer
  if (buffer.trim().length > 0) {
    chunks.push({
      content: buffer.trim(),
      index: chunkIndex,
      tokenCount: estimateTokens(buffer),
    });
  }

  return chunks;
}

/**
 * Extract raw text content from uploaded files.
 * Supports .txt, .md, .json, .csv, .tsv files.
 */
export function extractTextFromFile(
  buffer: ArrayBuffer,
  filename: string,
  mimeType: string
): string {
  const decoder = new TextDecoder("utf-8");
  const text = decoder.decode(buffer);
  return text;
}

/**
 * Estimate token count for a piece of text.
 * Uses a simple word-based heuristic (1.3 tokens per word average).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const words = text.split(/\s+/).filter(Boolean);
  return Math.ceil(words.length * TOKENS_PER_WORD);
}
