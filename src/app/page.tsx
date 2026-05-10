"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Upload,
  Send,
  FileText,
  Trash2,
  Database,
  MessageSquare,
  Sparkles,
  ChevronRight,
  X,
  FileUp,
  Brain,
  Search,
  BookOpen,
  Zap,
  Layers,
  AlertCircle,
  Loader2,
} from "lucide-react";

// ---- Types ----
interface Document {
  id: string;
  title: string;
  filename: string;
  fileSize: number;
  chunkCount: number;
  createdAt: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<{
    documentTitle: string;
    content: string;
    score: number;
    chunkIndex: number;
  }>;
}

interface Stats {
  documents: number;
  chunks: number;
  conversations: number;
  messages: number;
  totalTokens: number;
}

// ---- Helpers ----
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---- Main Page ----
export default function RAGPage() {
  const [activeTab, setActiveTab] = useState<"chat" | "documents">("chat");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Set<number>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Fetch documents and stats
  const fetchData = useCallback(async () => {
    try {
      const [docRes, statRes] = await Promise.all([
        fetch("/api/documents"),
        fetch("/api/stats"),
      ]);
      const docData = await docRes.json();
      const statData = await statRes.json();
      setDocuments(docData.documents || []);
      setStats(statData);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ---- Document Upload ----
  const handleUpload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    setIsUploading(true);

    for (const file of fileArray) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/documents/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();

        if (!res.ok) {
          alert(data.error || "Upload failed");
        }
      } catch (err: any) {
        alert(`Upload error: ${err.message}`);
      }
    }

    setIsUploading(false);
    await fetchData();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files);
    }
  };

  // ---- Delete Document ----
  const handleDelete = async (id: string) => {
    if (!confirm("Delete this document?")) return;
    try {
      await fetch(`/api/documents?id=${id}`, { method: "DELETE" });
      await fetchData();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // ---- Send Message ----
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          conversationId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: `Error: ${data.error || "Failed to get response"}`,
          },
        ]);
      } else {
        setConversationId(data.conversationId);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: data.answer,
            sources: data.sources,
          },
        ]);
        await fetchData(); // Refresh stats
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: `Network error: ${err.message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ---- New Conversation ----
  const handleNewConversation = () => {
    setMessages([]);
    setConversationId(null);
    setExpandedSources(new Set());
  };

  const toggleSource = (idx: number) => {
    setExpandedSources((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  // ---- Render ----
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">RAG Toolkit</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Retrieval-Augmented Generation System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Stats Badges */}
            {stats && (
              <div className="hidden md:flex items-center gap-2 mr-2">
                <Badge variant="secondary" className="gap-1 text-xs">
                  <FileText className="h-3 w-3" /> {stats.documents} docs
                </Badge>
                <Badge variant="secondary" className="gap-1 text-xs">
                  <Layers className="h-3 w-3" /> {stats.chunks} chunks
                </Badge>
                <Badge variant="secondary" className="gap-1 text-xs">
                  <Zap className="h-3 w-3" /> {stats.totalTokens.toLocaleString()} tokens
                </Badge>
              </div>
            )}

            {/* Tab Buttons */}
            <Button
              variant={activeTab === "chat" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab("chat")}
              className="gap-1.5"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Chat</span>
            </Button>
            <Button
              variant={activeTab === "documents" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab("documents")}
              className="gap-1.5"
            >
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Documents</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-4">
        {/* ====== CHAT VIEW ====== */}
        {activeTab === "chat" && (
          <div className="flex flex-col h-[calc(100vh-8rem)]">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto pr-2">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center max-w-md space-y-6">
                    {/* Hero Illustration */}
                    <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 flex items-center justify-center">
                      <Brain className="h-10 w-10 text-emerald-600" />
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-2xl font-bold tracking-tight">
                        Ask anything about your documents
                      </h2>
                      <p className="text-muted-foreground">
                        Upload documents in the Documents tab, then ask questions.
                        Answers include source citations from your knowledge base.
                      </p>
                    </div>

                    {/* Feature Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                      {[
                        {
                          icon: <Upload className="h-4 w-4 text-emerald-600" />,
                          title: "Upload",
                          desc: "TXT, MD, CSV, JSON files",
                        },
                        {
                          icon: <Search className="h-4 w-4 text-emerald-600" />,
                          title: "Retrieve",
                          desc: "TF-IDF + cosine similarity",
                        },
                        {
                          icon: <Sparkles className="h-4 w-4 text-emerald-600" />,
                          title: "Generate",
                          desc: "LLM-powered answers + sources",
                        },
                      ].map((f) => (
                        <div
                          key={f.title}
                          className="p-3 rounded-lg border bg-card"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {f.icon}
                            <span className="font-medium text-sm">
                              {f.title}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {f.desc}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Quick prompts */}
                    {documents.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground font-medium">
                          Try asking:
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          {[
                            "Summarize all documents",
                            "What are the key topics?",
                            "Find specific details",
                          ].map((q) => (
                            <button
                              key={q}
                              onClick={() => {
                                setInput(q);
                                inputRef.current?.focus();
                              }}
                              className="px-3 py-1.5 text-xs rounded-full border bg-card hover:bg-accent transition-colors"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {documents.length === 0 && (
                      <Button
                        variant="outline"
                        className="gap-2"
                        onClick={() => setActiveTab("documents")}
                      >
                        <FileUp className="h-4 w-4" />
                        Upload your first document
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pb-4">
                  {messages.map((msg, idx) => (
                    <div key={msg.id} className="space-y-2">
                      {/* User Message */}
                      {msg.role === "user" && (
                        <div className="flex justify-end">
                          <div className="max-w-[80%] sm:max-w-[60%]">
                            <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-3 text-sm">
                              {msg.content}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Assistant Message */}
                      {msg.role === "assistant" && (
                        <div className="space-y-3">
                          <div className="flex gap-3">
                            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Sparkles className="h-3.5 w-3.5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="bg-card border rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
                                {msg.content}
                              </div>

                              {/* Sources */}
                              {msg.sources && msg.sources.length > 0 && (
                                <div className="mt-2 space-y-1.5">
                                  <button
                                    onClick={() => toggleSource(idx)}
                                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    {msg.sources.length} source
                                    {msg.sources.length !== 1 ? "s" : ""} used
                                    <ChevronRight
                                      className={`h-3 w-3 transition-transform ${
                                        expandedSources.has(idx)
                                          ? "rotate-90"
                                          : ""
                                      }`}
                                    />
                                  </button>

                                  {expandedSources.has(idx) && (
                                    <div className="space-y-2 mt-1">
                                      {msg.sources.map(
                                        (source, sIdx) => (
                                          <div
                                            key={sIdx}
                                            className="rounded-lg border bg-muted/30 p-3 space-y-1"
                                          >
                                            <div className="flex items-center justify-between">
                                              <span className="text-xs font-medium truncate max-w-[70%]">
                                                {source.documentTitle}
                                              </span>
                                              <Badge
                                                variant="outline"
                                                className="text-[10px] shrink-0"
                                              >
                                                {(source.score * 100).toFixed(
                                                  0
                                                )}
                                                % match
                                              </Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground line-clamp-2">
                                              {source.content}
                                            </p>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Loading indicator */}
                  {isLoading && (
                    <div className="flex gap-3">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0">
                        <Loader2 className="h-3.5 w-3.5 text-white animate-spin" />
                      </div>
                      <div className="bg-card border rounded-2xl rounded-bl-md px-4 py-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>Searching documents</span>
                          <Loader2 className="h-3 w-3 animate-spin" />
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="border-t bg-background pt-3 pb-1">
              <div className="flex gap-2 items-end">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNewConversation}
                    className="shrink-0"
                    title="New conversation"
                  >
                    <FileText className="h-4 w-4" />
                  </Button>
                )}
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      documents.length === 0
                        ? "Upload documents first..."
                        : "Ask a question about your documents..."
                    }
                    rows={1}
                    className="w-full resize-none rounded-xl border bg-card px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 min-h-[44px] max-h-32 overflow-y-auto"
                    disabled={isLoading}
                  />
                  <Button
                    size="icon"
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="absolute right-1.5 bottom-1.5 h-8 w-8 rounded-lg"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground text-center mt-1.5">
                RAG Toolkit — TF-IDF retrieval + LLM generation with source
                citations
              </p>
            </div>
          </div>
        )}

        {/* ====== DOCUMENTS VIEW ====== */}
        {activeTab === "documents" && (
          <div className="space-y-6 max-w-3xl mx-auto">
            {/* Upload Area */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Upload className="h-4 w-4 text-emerald-600" />
                  Upload Documents
                </CardTitle>
                <CardDescription>
                  Supported formats: TXT, Markdown, CSV, TSV, JSON (max 10MB
                  each)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                    dragOver
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/5"
                      : "border-muted-foreground/25 hover:border-emerald-500/50 hover:bg-muted/50"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".txt,.md,.csv,.tsv,.json,.log"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) handleUpload(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  {isUploading ? (
                    <div className="space-y-3">
                      <Loader2 className="h-8 w-8 mx-auto text-emerald-600 animate-spin" />
                      <p className="text-sm text-muted-foreground">
                        Processing document...
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                        <FileUp className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          Drop files here or click to upload
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Multiple files supported — each file is processed
                          independently
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Stats Overview */}
            {stats && stats.documents > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    icon: <FileText className="h-4 w-4 text-emerald-600" />,
                    label: "Documents",
                    value: stats.documents,
                  },
                  {
                    icon: <Layers className="h-4 w-4 text-teal-600" />,
                    label: "Chunks",
                    value: stats.chunks,
                  },
                  {
                    icon: <Zap className="h-4 w-4 text-amber-600" />,
                    label: "Tokens",
                    value: stats.totalTokens.toLocaleString(),
                  },
                  {
                    icon: <MessageSquare className="h-4 w-4 text-rose-600" />,
                    label: "Questions",
                    value: stats.messages,
                  },
                ].map((s) => (
                  <Card key={s.label} className="p-4">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {s.icon}
                      <span className="text-xs">{s.label}</span>
                    </div>
                    <p className="text-xl font-bold mt-1">{s.value}</p>
                  </Card>
                ))}
              </div>
            )}

            {/* Document List */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-emerald-600" />
                    Knowledge Base
                  </span>
                  {documents.length > 0 && (
                    <Badge variant="secondary">{documents.length}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <div className="text-center py-8 space-y-2">
                    <FileText className="h-10 w-10 mx-auto text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">
                      No documents yet. Upload files to build your knowledge
                      base.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {doc.title}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{formatBytes(doc.fileSize)}</span>
                              <span>·</span>
                              <span>{doc.chunkCount} chunks</span>
                              <span>·</span>
                              <span>{formatDate(doc.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(doc.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* How It Works */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">How RAG Works</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    {
                      step: "1",
                      title: "Document Ingestion",
                      desc: "Upload files (TXT, MD, CSV, JSON). The system parses and splits them into semantic chunks with overlapping context windows.",
                    },
                    {
                      step: "2",
                      title: "TF-IDF Indexing",
                      desc: "Each chunk is tokenized, filtered (stop words removed), and indexed using TF-IDF vectorization. An inverted index enables fast retrieval.",
                    },
                    {
                      step: "3",
                      title: "Query Retrieval",
                      desc: "When you ask a question, it's converted to a TF-IDF vector. Cosine similarity scores rank the most relevant chunks from your knowledge base.",
                    },
                    {
                      step: "4",
                      title: "Answer Generation",
                      desc: "Top-K relevant chunks are injected into an LLM prompt. The model generates a grounded answer with source citations and relevance scores.",
                    },
                  ].map((item) => (
                    <div key={item.step} className="flex gap-3">
                      <div className="h-7 w-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 text-xs font-bold text-emerald-600">
                        {item.step}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
