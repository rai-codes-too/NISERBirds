"use client";
import { useEffect, useRef, useState } from "react";
import { Menu, Hash, Globe, Send, Clock, Zap } from "lucide-react";
import { useMessages } from "@/hooks/useMessages";
import { useIdentity } from "@/lib/identity-context";
import { cn } from "@/lib/utils";
import type { Board } from "@/types";
import MessageBubble from "./MessageBubble";
import AdminBar from "../admin/AdminBar";

const GLOBAL_BOARD_ID = "00000000-0000-0000-0000-000000000001";
const MAX_CHARS = 500;

type Props = {
  board: Board | null;
  boardId: string;
  onMenuOpen: () => void;
};

export default function ChatPanel({ board, boardId, onMenuOpen }: Props) {
  const { user, token } = useIdentity();
  const { messages, loading, sendMessage, reportMessage } = useMessages(boardId);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isGlobal = boardId === GLOBAL_BOARD_ID;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || !token || sending) return;
    setSending(true);
    setError(null);
    setInput("");
    const { error: err } = await sendMessage(token, content);
    if (err) {
      setError(err);
      setInput(content);
    }
    setSending(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const charsLeft = MAX_CHARS - input.length;

  return (
    <div className="flex flex-col flex-1 min-w-0 h-full bg-void">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-noise bg-void-2 flex-shrink-0">
        <button
          onClick={onMenuOpen}
          className="md:hidden p-1.5 rounded text-muted hover:text-secondary hover:bg-surface transition-colors"
        >
          <Menu size={16} />
        </button>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          {isGlobal ? (
            <Globe size={15} className="text-signal flex-shrink-0" />
          ) : (
            <Hash size={15} className="text-signal flex-shrink-0" />
          )}
          <h2 className="font-mono text-sm font-medium text-primary truncate">
            {board?.name ?? (isGlobal ? "global" : "loading...")}
          </h2>
          {board?.description && (
            <span className="hidden sm:block text-xs text-muted truncate">— {board.description}</span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {board?.ttl_seconds && (
            <div className="flex items-center gap-1 text-xs text-muted font-mono">
              <Clock size={11} />
              <span>
                {board.ttl_seconds < 3600
                  ? `${Math.floor(board.ttl_seconds / 60)}m TTL`
                  : `${Math.floor(board.ttl_seconds / 3600)}h TTL`}
              </span>
            </div>
          )}
          {board?.rate_limit_seconds && (
            <div className="flex items-center gap-1 text-xs text-muted font-mono">
              <Zap size={11} />
              <span>{board.rate_limit_seconds}s</span>
            </div>
          )}
          {user?.is_admin && board && <AdminBar board={board} />}
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex gap-1.5">
              {[0,1,2].map(i => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-soft"
                  style={{ animationDelay: `${i * 150}ms` }} />
              ))}
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-surface flex items-center justify-center">
              {isGlobal ? <Globe size={20} className="text-muted" /> : <Hash size={20} className="text-muted" />}
            </div>
            <p className="text-muted text-sm font-mono">no messages yet</p>
            <p className="text-muted text-xs">be the first to say something</p>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => {
              const prev = messages[i - 1];
              const showHeader = !prev || prev.username !== msg.username ||
                (new Date(msg.created_at).getTime() - new Date(prev.created_at).getTime()) > 5 * 60 * 1000;
              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.user_id === user?.id}
                  showHeader={showHeader}
                  onReport={(reason) => token && reportMessage(token, msg.id, reason)}
                  isAdmin={!!user?.is_admin}
                  token={token}
                />
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-red-950/40 border-t border-red-900/30">
          <p className="text-red-400 text-xs font-mono">{error}</p>
        </div>
      )}

      {/* Input */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-noise bg-void-2">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={handleKeyDown}
              placeholder={`Message #${board?.name ?? "global"}…`}
              rows={1}
              className={cn(
                "w-full resize-none bg-surface border border-noise rounded-xl px-4 py-3 pr-12",
                "text-sm text-primary placeholder:text-muted font-body",
                "focus:outline-none focus:border-signal/50 focus:ring-1 focus:ring-signal/20",
                "transition-colors max-h-32 overflow-y-auto",
                "scrollbar-thin"
              )}
              style={{ minHeight: "44px" }}
            />
            {input.length > MAX_CHARS * 0.8 && (
              <span className={cn(
                "absolute bottom-3 right-3 text-[10px] font-mono",
                charsLeft < 50 ? "text-red-400" : "text-muted"
              )}>
                {charsLeft}
              </span>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className={cn(
              "flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all",
              input.trim() && !sending
                ? "bg-signal hover:opacity-90 text-white"
                : "bg-surface text-muted cursor-not-allowed"
            )}
          >
            <Send size={15} />
          </button>
        </div>
        <p className="text-[10px] text-muted mt-1.5 font-mono">
          <span className="text-signal font-medium">{user?.username}</span>
          <span className="mx-1">·</span>
          Enter to send, Shift+Enter for newline
        </p>
      </div>
    </div>
  );
}
