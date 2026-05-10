import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { refreshIndex } from "@/lib/rag";

export async function GET() {
  try {
    const documents = await db.document.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        filename: true,
        mimeType: true,
        fileSize: true,
        chunkCount: true,
        createdAt: true,
      },
    });

    const totalChunks = await db.chunk.count();
    const totalTokens = await db.chunk.aggregate({
      _sum: { tokenCount: true },
    });

    return NextResponse.json({
      documents,
      stats: {
        totalDocuments: documents.length,
        totalChunks,
        totalTokens: totalTokens._sum.tokenCount || 0,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: `Failed to fetch documents: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    // Delete document and its chunks (cascade)
    await db.document.delete({
      where: { id },
    });

    // Rebuild search index
    await refreshIndex();

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json(
      { error: `Failed to delete document: ${error.message}` },
      { status: 500 }
    );
  }
}
