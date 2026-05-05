"use client";
import { useState } from "react";
import { Flag, Trash2, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";
import { formatDistanceToNow } from "date-fns";

type Props = {
  message: Message;
  isOwn: boolean;
  showHeader: boolean;
  onReport: (reason?: string) => void;
  isAdmin: boolean;
  token: string | null;
};

export default function MessageBubble({ message, isOwn, showHeader, onReport, isAdmin, token }: Props) {
  const [showMenu, setShowMenu] = useState(false);
  const [reported, setReported] = useState(false);

  const handleReport = async () => {
    onReport("user report");
    setReported(true);
    setShowMenu(false);
  };

  const handleAdminDelete = async () => {
    if (!token) return;
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, action: "delete_message", messageId: message.id }),
    });
    setShowMenu(false);
  };

  const timeStr = formatDistanceToNow(new Date(message.created_at), { addSuffix: true });

  return (
    <div className={cn("group relative", showHeader && "mt-3")}>
      {showHeader && (
        <div className="flex items-baseline gap-2 mb-0.5 px-1">
          <span className={cn(
            "text-xs font-mono font-medium",
            isOwn ? "text-signal" : "text-secondary"
          )}>
            {message.username}
          </span>
          <span className="text-[10px] text-muted">{timeStr}</span>
          {message.expires_at && (
            <span className="text-[10px] text-amber-500/70 font-mono">
              expires {formatDistanceToNow(new Date(message.expires_at), { addSuffix: true })}
            </span>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 px-1">
        <div className={cn(
          "flex-1 min-w-0 px-3 py-2 rounded-xl text-sm leading-relaxed break-words",
          "transition-colors",
          isOwn
            ? "bg-signal-subtle text-primary border border-signal/20"
            : "bg-surface text-primary"
        )}>
          {message.content}
        </div>

        {/* Actions */}
        <div className={cn(
          "flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity",
          "flex items-center"
        )}>
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded text-muted hover:text-secondary hover:bg-surface transition-colors"
            >
              <MoreHorizontal size={13} />
            </button>

            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 top-7 z-20 bg-surface border border-noise rounded-lg shadow-xl py-1 min-w-[140px] animate-fade-in">
                  {!isOwn && !reported && (
                    <button
                      onClick={handleReport}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-secondary hover:text-primary hover:bg-surface-2 transition-colors font-mono"
                    >
                      <Flag size={11} />
                      report
                    </button>
                  )}
                  {reported && (
                    <span className="px-3 py-1.5 text-xs text-muted font-mono block">
                      reported ✓
                    </span>
                  )}
                  {isAdmin && (
                    <button
                      onClick={handleAdminDelete}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/30 transition-colors font-mono"
                    >
                      <Trash2 size={11} />
                      delete
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
