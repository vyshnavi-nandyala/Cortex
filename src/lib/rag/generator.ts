/**
 * RAG Answer Generator
 *
 * Uses z-ai-web-dev-sdk to generate answers grounded in retrieved context.
 */

import ZAI from "z-ai-web-dev-sdk";
import type { RetrievalResult } from "./retriever";

export interface RAGResponse {
  answer: string;
  sources: Array<{
    documentTitle: string;
    content: string;
    score: number;
    chunkIndex: number;
  }>;
}

const RAG_SYSTEM_PROMPT = `You are an intelligent RAG (Retrieval-Augmented Generation) assistant. Your role is to answer questions based ONLY on the provided context documents.

CRITICAL RULES:
1. Answer using ONLY information from the provided context. Do not use outside knowledge.
2. If the context does not contain enough information to answer the question, say: "Based on the provided documents, I don't have enough information to answer this question."
3. Cite your sources by referencing [Document Title - Chunk N] when using specific information.
4. Be concise but thorough. Provide specific details from the context when available.
5. If the context contradicts itself, acknowledge the contradiction.
6. Format your answer with clear structure: use bullet points or numbered lists when appropriate.

FORMAT YOUR RESPONSE AS:

**Answer:**
[Your detailed answer here]

**Sources:**
- [Document Title - Chunk N]: [Relevance score]
`;

/**
 * Generate a RAG answer from retrieved context.
 */
export async function generateAnswer(
  question: string,
  context: RetrievalResult[]
): Promise<RAGResponse> {
  if (context.length === 0) {
    return {
      answer:
        "I don't have any documents to search through. Please upload some documents first, and then ask your question.",
      sources: [],
    };
  }

  // Build the context block
  const contextBlock = context
    .map(
      (c, i) =>
        `[Document: ${c.documentTitle} | Chunk ${c.index + 1} | Relevance: ${(c.score * 100).toFixed(1)}%]\n${c.content}`
    )
    .join("\n\n---\n\n");

  const userMessage = `**Question:** ${question}

**Retrieved Context:**
${contextBlock}

Please answer the question based on the context above. Cite your sources.`;

  try {
    const zai = await ZAI.create();

    const completion = await zai.chat.completions.create({
      messages: [
        { role: "system", content: RAG_SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      temperature: 0.3, // Low temperature for factual answers
      max_tokens: 2048,
    });

    const answer =
      completion.choices?.[0]?.message?.content ||
      "Sorry, I was unable to generate an answer.";

    const sources = context.map((c) => ({
      documentTitle: c.documentTitle,
      content: c.content.slice(0, 300) + (c.content.length > 300 ? "..." : ""),
      score: c.score,
      chunkIndex: c.index,
    }));

    return { answer, sources };
  } catch (error: any) {
    console.error("RAG Generation Error:", error);
    return {
      answer: `An error occurred while generating the answer: ${error.message}. Please try again.`,
      sources: context.map((c) => ({
        documentTitle: c.documentTitle,
        content: c.content.slice(0, 300) + "..." ,
        score: c.score,
        chunkIndex: c.index,
      })),
    };
  }
}

/**
 * Generate a welcome summary based on uploaded documents.
 */
export async function generateDocumentSummary(
  documentTitles: string[],
  totalChunks: number
): Promise<string> {
  if (documentTitles.length === 0) {
    return "Welcome! Upload some documents to get started. I can answer questions based on the content of your uploaded files.";
  }

  const zai = await ZAI.create();
  const titleList = documentTitles.map((t) => `- ${t}`).join("\n");

  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant. Provide a brief, friendly welcome message.",
      },
      {
        role: "user",
        content: `I have ${documentTitles.length} document(s) with ${totalChunks} chunks loaded:\n${titleList}\n\nGive me a brief 2-sentence summary of what I can do with this knowledge base.`,
      },
    ],
    temperature: 0.7,
    max_tokens: 200,
  });

  return (
    completion.choices?.[0]?.message?.content ||
    `I have ${documentTitles.length} document(s) loaded. Ask me anything about them!`
  );
}
