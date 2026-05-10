# RAG Toolkit — Retrieval-Augmented Generation System

<p align="center">
  <strong>Enterprise-grade RAG system with TF-IDF retrieval, LLM-powered generation, and source citations.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/RAG-1.0-emerald" alt="RAG" />
  <img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.x-cyan" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Prisma-SQLite-orange" alt="Prisma" />
  <img src="https://img.shields.io/badge/License-MIT-yellow" alt="License" />
</p>

---

## Overview

**RAG Toolkit** is a production-ready Retrieval-Augmented Generation system that enables AI-powered question answering over custom document collections. Upload documents, ask questions, and receive grounded answers with source citations.

Built with **Next.js 16**, **Prisma/SQLite**, and an LLM backend, this project demonstrates the complete RAG pipeline — from document ingestion and chunking to TF-IDF retrieval and LLM-generated responses.

> **Directly relevant to the agentic AI wave** — RAG is the #1 most requested skill in 2025-2026 AI/ML job postings. Every enterprise wants systems that let LLMs reason over proprietary data.

---

## Features

### Document Management
- **Multi-format support**: TXT, Markdown, CSV, TSV, JSON
- **Drag & drop upload** with progress indicators
- **Automatic chunking**: Semantic paragraph-aware splitting with configurable overlap
- **Token estimation**: Track token counts per chunk and per document
- **Document deletion** with cascade cleanup

### RAG Pipeline
- **TF-IDF Vectorization**: Full inverted index with term frequency–inverse document frequency weighting
- **Cosine Similarity Search**: Ranked retrieval of most relevant document chunks
- **Stop Word Filtering**: Noise reduction for better retrieval quality
- **Configurable Top-K**: Adjust how many chunks to retrieve per query
- **Minimum Score Thresholding**: Filter out low-relevance results

### LLM Generation
- **Context-grounded answers**: LLM generates responses strictly from retrieved document content
- **Source citations**: Every answer includes document title, chunk content, and relevance score
- **Hallucination prevention**: System prompt enforces "answer from context only" behavior
- **Conversation history**: Multi-turn conversations stored in database

### User Interface
- **Modern chat interface** with message bubbles, typing indicators, and auto-scroll
- **Document manager** with file size, chunk count, and creation date
- **System statistics dashboard**: documents, chunks, tokens, questions
- **Expandable source panels**: Click to reveal retrieved context for each answer
- **Responsive design**: Works on mobile and desktop

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js)                      │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Chat UI  │  │ Document Mgr │  │  Stats Dashboard     │  │
│  └────┬─────┘  └──────┬───────┘  └──────────┬───────────┘  │
│       └───────────────┬┘                     │              │
│                       ▼                      ▼              │
│              ┌────────────────────────────────────┐         │
│              │          API Routes                │         │
│              │  /api/chat  /api/documents  /stats │         │
│              └────────────────┬───────────────────┘         │
└───────────────────────────────┼─────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                    RAG ENGINE (TypeScript)                    │
│                                                              │
│  ┌──────────────┐  ┌───────────────┐  ┌────────────────┐   │
│  │   Chunker    │  │   Retriever   │  │   Generator    │   │
│  │              │  │               │  │                │   │
│  │ • Paragraph  │  │ • TF-IDF      │  │ • RAG Prompt   │   │
│  │   splitting  │  │ • Cosine Sim  │  │ • Source Cit.   │   │
│  │ • Overlap    │  │ • Inverted Idx│  │ • LLM API      │   │
│  │ • Token est. │  │ • Stop words  │  │                │   │
│  └──────────────┘  └───────────────┘  └────────────────┘   │
│         │                  │                    │            │
│         ▼                  ▼                    ▼            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                SQLite (via Prisma)                    │   │
│  │  Documents │ Chunks │ Conversations │ Messages        │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### RAG Flow

```
User Question
     │
     ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Query     │────▶│  TF-IDF      │────▶│  Cosine     │
│  Preprocess │     │  Vectorize   │     │  Similarity │
└─────────────┘     └──────────────┘     └──────┬──────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   Top-K Chunks        │
                                    │   (ranked by score)   │
                                    └───────────┬───────────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   RAG Prompt          │
                                    │   (context + query)   │
                                    └───────────┬───────────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   LLM Generation      │
                                    │   (grounded answer)   │
                                    └───────────┬───────────┘
                                                │
                                        ┌───────▼───────┐
                                        │  Answer +     │
                                        │  Sources +    │
                                        │  Citations    │
                                        └───────────────┘
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 16, React, TypeScript | Full-stack framework |
| **UI** | Tailwind CSS 4, shadcn/ui, Lucide Icons | Component library |
| **Database** | Prisma ORM, SQLite | Persistent storage |
| **Retrieval** | Custom TF-IDF engine | Document search |
| **Generation** | z-ai-web-dev-sdk (LLM API) | Answer generation |
| **Language** | TypeScript 5 | Type safety throughout |

---

## Getting Started

### Prerequisites
- **Node.js** >= 18.0.0
- **Bun** or npm

### Installation

```bash
# Clone the repository
git clone https://github.com/vyshnavi-nandyala/rag-toolkit.git
cd rag-toolkit

# Install dependencies
bun install

# Set up database
bun run db:push

# Start development server
bun run dev
```

### Quick Start with Sample Data

The `sample-docs/` folder contains 3 demo documents on AI/ML topics:

```bash
# Upload sample documents through the UI (Documents tab)
# Or use curl:
curl -X POST http://localhost:3000/api/documents/upload \
  -F "file=@sample-docs/ai-overview.md"
curl -X POST http://localhost:3000/api/documents/upload \
  -F "file=@sample-docs/data-engineering.md"
curl -X POST http://localhost:3000/api/documents/upload \
  -F "file=@sample-docs/llm-guide.md"
```

Then navigate to the **Chat** tab and ask questions like:
- "What are the types of machine learning?"
- "Explain the RAG pipeline"
- "What is the Transformer architecture?"

---

## API Reference

### POST `/api/documents/upload`
Upload and process a document.

**Request**: `multipart/form-data` with `file` field

**Response**:
```json
{
  "success": true,
  "document": {
    "id": "...",
    "title": "ai-overview",
    "filename": "ai-overview.md",
    "fileSize": 2048,
    "chunkCount": 8,
    "tokenCount": 1567
  }
}
```

### GET `/api/documents`
List all documents with stats.

### DELETE `/api/documents?id=<docId>`
Delete a document and its chunks.

### POST `/api/chat`
Send a chat message for RAG processing.

**Request**:
```json
{
  "message": "What is machine learning?",
  "conversationId": null
}
```

**Response**:
```json
{
  "conversationId": "...",
  "answer": "Machine Learning is a subset of AI...",
  "sources": [
    {
      "documentTitle": "ai-overview",
      "content": "Machine Learning (ML) is a subset...",
      "score": 0.85,
      "chunkIndex": 1
    }
  ],
  "retrievalCount": 3
}
```

### GET `/api/stats`
Get system statistics.

---

## Project Structure

```
rag-toolkit/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts          # RAG chat endpoint
│   │   │   ├── documents/
│   │   │   │   ├── route.ts           # Document CRUD
│   │   │   │   └── upload/route.ts    # File upload + processing
│   │   │   └── stats/route.ts         # System statistics
│   │   ├── layout.tsx
│   │   ├── page.tsx                   # Main UI (chat + documents)
│   │   └── globals.css
│   ├── components/
│   │   ├── rag/                       # RAG-specific components
│   │   └── ui/                        # shadcn/ui components
│   └── lib/
│       ├── rag/
│       │   ├── chunker.ts             # Text chunking engine
│       │   ├── retriever.ts           # TF-IDF retrieval + cosine similarity
│       │   ├── generator.ts           # LLM answer generation
│       │   └── index.ts               # Barrel exports
│       ├── db.ts                      # Prisma client
│       └── utils.ts
├── prisma/
│   └── schema.prisma                  # Database schema
├── sample-docs/                       # Demo documents
│   ├── ai-overview.md
│   ├── data-engineering.md
│   └── llm-guide.md
├── public/
└── package.json
```

---

## Key Design Decisions

### Why TF-IDF Instead of Neural Embeddings?
- **Zero dependencies**: No external embedding model or API needed
- **Transparent**: Retrieval scores are interpretable and debuggable
- **Fast**: In-memory inverted index, sub-millisecond retrieval
- **Extensible**: Architecture supports swapping in dense embeddings later
- **Educational**: Clear demonstration of core IR concepts

### Why SQLite?
- **Zero config**: No external database server needed
- **Portable**: Single file database, easy to share and deploy
- **Production-viable**: Handles millions of rows efficiently
- **Familiar**: Most data engineers know SQL

### RAG System Prompt Engineering
The system prompt enforces strict context-grounded behavior:
1. Answer ONLY from provided context
2. Explicitly state when context is insufficient
3. Cite sources with document title and chunk number
4. Structured output format (Answer + Sources)

---

## Extending the System

### Add Dense Embeddings
Replace TF-IDF with neural embeddings:
```typescript
// src/lib/rag/embeddings.ts
export async function getEmbedding(text: string): Promise<number[]> {
  // Call an embedding API (OpenAI, Cohere, local model)
}
```

### Add Re-ranking
Improve retrieval quality with cross-encoder re-ranking:
```typescript
// After initial retrieval, re-score with a cross-encoder
const reranked = await reranker.rerank(query, retrievedChunks);
```

### Support PDF Files
Add PDF parsing with a library like `pdf-parse`:
```typescript
import pdf from 'pdf-parse';
const text = (await pdf(buffer)).text;
```

### Add Streaming Responses
Stream LLM responses for better UX:
```typescript
const stream = await zai.chat.completions.create({
  messages,
  stream: true,
});
```

---

## Why This Project Matters

RAG is the bridge between static LLMs and dynamic, enterprise knowledge. This project demonstrates:

- **End-to-end ML thinking**: Not just calling an API — understanding the full pipeline
- **Data engineering skills**: Chunking, indexing, storage, retrieval
- **Production awareness**: Error handling, type safety, clean architecture
- **User-centric design**: Beautiful UI with source citations and feedback

---

## License

MIT License. See [LICENSE](./LICENSE) for details.
