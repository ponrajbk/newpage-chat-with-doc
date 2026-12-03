"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  BookOpen,
  Check,
  Clock,
  Copy,
  Loader2,
  LogOut,
  Moon,
  Plus,
  Send,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { Citation, sendChatMessage } from "@/lib/api";
import { AuthSession } from "@/lib/cognito";
import MarkupRenderer from "@/components/MarkupRenderer";

interface MessageItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations?: Citation[];
  latencyMs?: number;
}

interface ChatWorkspaceProps {
  session: AuthSession;
  dark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

const STARTER_PROMPTS = [
  "What is Retrieval-Augmented Generation (RAG) and how are documents chunked?",
  "How do LangChain, LangGraph, and LangSmith differ?",
  "How does Model Context Protocol (MCP) connect AI assistants to tools?",
];

export function ChatWorkspace({
  session,
  dark,
  onToggleTheme,
  onSignOut,
}: ChatWorkspaceProps) {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  function handleMessagesScroll() {
    const el = messagesContainerRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 140);
  }

  async function handleCopyMessage(msg: MessageItem) {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  async function submitPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userMsg: MessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const res = await sendChatMessage(trimmed, sessionId, session.idToken);
      setSessionId(res.session_id);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.answer,
          citations: res.citations,
          latencyMs: res.latency_ms,
        },
      ]);
      if (res.citations.length > 0) {
        setActiveCitation(res.citations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Amazon Bedrock Agent.");
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    submitPrompt(input);
  }

  function handleNewSession() {
    setSessionId(null);
    setMessages([]);
    setActiveCitation(null);
    setError(null);
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-surface">
      <header className="h-14 shrink-0 border-b border-border-subtle bg-surface-elevated px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-sm font-semibold text-ink truncate">Chat With Your Docs</h1>
          {sessionId && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-mono text-ink-muted">
              <Clock className="h-3 w-3 text-accent" />
              session · {sessionId.slice(0, 8)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted transition"
          >
            <Plus className="h-3.5 w-3.5" />
            New Session
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg border border-border-subtle text-ink-muted hover:text-ink hover:bg-surface-muted transition"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <span className="hidden md:inline text-xs text-ink-muted max-w-[160px] truncate">
            {session.email}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-status-error hover:bg-surface-muted transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0">
          <div
            ref={messagesContainerRef}
            onScroll={handleMessagesScroll}
            className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4"
          >
            {messages.length === 0 && (
              <div className="max-w-2xl mx-auto mt-10 rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-card">
                <div className="flex items-center gap-2 text-accent mb-2">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-sm font-semibold">Grounded Document Assistant</span>
                </div>
                <p className="text-sm text-ink-muted mb-5">
                  Ask questions about the curated company knowledge base in S3. Every answer is
                  grounded by Amazon Bedrock Knowledge Bases with inline citations and session
                  memory.
                </p>
                <div className="space-y-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitPrompt(prompt)}
                      className="w-full text-left rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs text-ink hover:border-accent/60 hover:bg-surface-muted transition"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-3xl mx-auto flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-accent text-white max-w-[80%] whitespace-pre-wrap leading-relaxed"
                      : "bg-surface-elevated border border-border-subtle text-ink shadow-card w-full min-w-0"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <MarkupRenderer
                      content={msg.text}
                      citations={msg.citations}
                      onCitationClick={setActiveCitation}
                    />
                  ) : (
                    msg.text
                  )}

                  {msg.role === "assistant" && (
                    <div className="mt-3 pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations?.map((c) => (
                          <button
                            key={`${c.citation_id}-${c.filename}`}
                            type="button"
                            onClick={() => setActiveCitation(c)}
                            className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-ink hover:text-accent transition"
                          >
                            <BookOpen className="h-3 w-3" />
                            [{c.citation_id}] {c.filename}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        {msg.latencyMs !== undefined && <span>{msg.latencyMs} ms</span>}
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface-muted text-ink-muted hover:text-ink transition"
                          title="Copy response"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-status-success" />
                              <span className="text-status-success">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="max-w-3xl mx-auto flex items-center gap-2 text-xs text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                Querying Amazon Bedrock Knowledge Base...
              </div>
            )}

            {error && (
              <div className="max-w-3xl mx-auto rounded-xl border border-status-error/30 bg-status-error/10 px-4 py-2.5 text-xs text-status-error">
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {showScrollBtn && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to bottom"
              className="absolute bottom-20 right-6 h-9 w-9 rounded-full border border-border-subtle bg-surface-elevated shadow-card flex items-center justify-center text-ink-muted hover:text-accent hover:border-accent transition"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}

          <form
            onSubmit={handleFormSubmit}
            className="shrink-0 border-t border-border-subtle bg-surface-elevated p-3 md:p-4"
          >
            <div className="max-w-3xl mx-auto flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about the company knowledge base..."
                className="flex-1 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 px-4 py-2.5 text-sm font-medium text-white transition"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </div>
          </form>
        </div>

        {activeCitation && (
          <aside className="hidden lg:flex w-80 shrink-0 min-h-0 overflow-y-auto border-l border-border-subtle bg-surface-elevated flex-col p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-accent" />
                Citation [{activeCitation.citation_id}]
              </span>
              <button
                type="button"
                onClick={() => setActiveCitation(null)}
                className="p-1 rounded hover:bg-surface-muted text-ink-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-ink-muted">Document</p>
                <p className="font-medium text-ink break-all">{activeCitation.filename}</p>
              </div>
              {activeCitation.page && (
                <div>
                  <p className="text-ink-muted">Page</p>
                  <p className="font-mono text-ink">{activeCitation.page}</p>
                </div>
              )}
              {activeCitation.score !== undefined && activeCitation.score !== null && (
                <div>
                  <p className="text-ink-muted">Relevance Score</p>
                  <p className="font-mono text-ink">{activeCitation.score.toFixed(3)}</p>
                </div>
              )}
              {activeCitation.excerpt && (
                <div>
                  <p className="text-ink-muted mb-1">Retrieved Passage</p>
                  <div className="rounded-xl bg-surface p-3 border border-border-subtle text-ink leading-relaxed">
                    {activeCitation.excerpt}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
