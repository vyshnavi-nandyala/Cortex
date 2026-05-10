import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const documents = await db.document.count();
    const chunks = await db.chunk.count();
    const conversations = await db.conversation.count();
    const messages = await db.message.count();

    const tokenAgg = await db.chunk.aggregate({
      _sum: { tokenCount: true },
    });

    const latestDoc = await db.document.findFirst({
      orderBy: { createdAt: "desc" },
      select: { title: true, createdAt: true },
    });

    const latestConv = await db.conversation.findFirst({
      orderBy: { createdAt: "desc" },
      select: { title: true, createdAt: true },
    });

    return NextResponse.json({
      documents,
      chunks,
      conversations,
      messages,
      totalTokens: tokenAgg._sum.tokenCount || 0,
      latestDocument: latestDoc,
      latestConversation: latestConv,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: `Failed to fetch stats: ${error.message}` },
      { status: 500 }
    );
  }
}
