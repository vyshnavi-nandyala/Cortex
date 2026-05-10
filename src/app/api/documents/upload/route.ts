import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chunkText, extractTextFromFile, estimateTokens, refreshIndex } from "@/lib/rag";

const ALLOWED_TYPES = [
  "text/plain",
  "text/markdown",
  "text/csv",
  "text/tab-separated-values",
  "application/json",
];

const ALLOWED_EXTENSIONS = [".txt", ".md", ".csv", ".tsv", ".json", ".log"];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    const isValidType =
      ALLOWED_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.includes(ext);

    if (!isValidType) {
      return NextResponse.json(
        {
          error: `Unsupported file type: ${file.type}. Supported: ${ALLOWED_EXTENSIONS.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    // Extract text content
    const buffer = await file.arrayBuffer();
    const content = extractTextFromFile(buffer, file.name, file.type);

    if (!content.trim()) {
      return NextResponse.json(
        { error: "No text content found in the file." },
        { status: 400 }
      );
    }

    // Create document record
    const document = await db.document.create({
      data: {
        title: file.name.replace(/\.[^/.]+$/, ""),
        filename: file.name,
        mimeType: file.type || "text/plain",
        fileSize: file.size,
        content,
      },
    });

    // Chunk the document
    const chunks = chunkText(content, {
      chunkSize: 500,
      overlap: 100,
    });

    // Store chunks
    for (const chunk of chunks) {
      await db.chunk.create({
        data: {
          documentId: document.id,
          index: chunk.index,
          content: chunk.content,
          tokenCount: chunk.tokenCount,
        },
      });
    }

    // Update document chunk count
    await db.document.update({
      where: { id: document.id },
      data: { chunkCount: chunks.length },
    });

    // Rebuild search index
    await refreshIndex();

    return NextResponse.json({
      success: true,
      document: {
        id: document.id,
        title: document.title,
        filename: document.filename,
        fileSize: document.fileSize,
        chunkCount: chunks.length,
        tokenCount: estimateTokens(content),
        createdAt: document.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Document Upload Error:", error);
    return NextResponse.json(
      { error: `Failed to upload document: ${error.message}` },
      { status: 500 }
    );
  }
}
