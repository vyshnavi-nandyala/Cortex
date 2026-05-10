import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { retrieve, generateAnswer } from "@/lib/rag";

export async function POST(request: NextRequest) {
  try {
    const { message, conversationId } = await request.json();

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await db.conversation.findUnique({
        where: { id: conversationId },
      });
    }

    if (!conversation) {
      conversation = await db.conversation.create({
        data: {
          title: message.slice(0, 60) + (message.length > 60 ? "..." : ""),
        },
      });
    }

    // Store user message
    await db.message.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: message,
        sources: "[]",
      },
    });

    // Retrieve relevant chunks
    const context = await retrieve(message, {
      topK: 5,
      minScore: 0.05,
    });

    // Generate RAG answer
    const ragResponse = await generateAnswer(message, context);

    // Store assistant message with sources
    await db.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: ragResponse.answer,
        sources: JSON.stringify(ragResponse.sources),
      },
    });

    return NextResponse.json({
      conversationId: conversation.id,
      answer: ragResponse.answer,
      sources: ragResponse.sources,
      retrievalCount: context.length,
    });
  } catch (error: any) {
    console.error("Chat Error:", error);
    return NextResponse.json(
      { error: `Chat failed: ${error.message}` },
      { status: 500 }
    );
  }
}
