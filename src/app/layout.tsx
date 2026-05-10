import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RAG Toolkit — Retrieval-Augmented Generation System",
  description: "Enterprise-grade RAG system for querying documents with AI-powered retrieval and generation. Upload documents, ask questions, get cited answers.",
  keywords: ["RAG", "AI", "LLM", "retrieval-augmented generation", "document QA", "vector search", "MCP", "agentic AI"],
  authors: [{ name: "vyshnavi-nandyala" }],
  openGraph: {
    title: "RAG Toolkit — Document QA System",
    description: "Upload documents, ask questions, get AI-powered answers with source citations.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
