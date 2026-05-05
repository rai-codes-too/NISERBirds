"use client";
import { useState } from "react";
import { Shield, X, Trash2, Settings, Users, Flag, Plus, Minus } from "lucide-react";
import { useIdentity } from "@/lib/identity-context";
import { cn } from "@/lib/utils";
import type { Board } from "@/types";

type Props = { board: Board };

type Report = {
  id: string;
  reason: string | null;
  created_at: string;
  messages: { id: string; content: string; username: string; board_id: string } | null;
};

type BlockedWord = { id: string; word: string };
type UserRow = { id: string; username: string; user_hash: string; is_banned: boolean; is_admin: boolean };

export default function AdminBar({ board }: Props) {
  const { token } = useIdentity();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"board" | "reports" | "words" | "users">("board");
  const [reports, setReports] = useState<Report[]>([]);
  const [words, setWords] = useState<BlockedWord[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [newWord, setNewWord] = useState("");
  const [boardTtl, setBoardTtl] = useState<string>(board.ttl_seconds?.toString() ?? "");
  const [boardRate, setBoardRate] = useState<string>(board.rate_limit_seconds.toString());
  const [boardDesc, setBoardDesc] = useState(board.description ?? "");
  const [msg, setMsg] = useState<string | null>(null);

  const adminAction = async (action: string, extra: Record<string, unknown> = {}) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, action, ...extra }),
    });
    const data = await res.json();
    return data;
  };

  const loadTab = async (t: typeof tab) => {
    setTab(t);
    if (t === "reports") {
      const d = await adminAction("get_reports");
      setReports(d.reports ?? []);
    } else if (t === "words") {
      const d = await adminAction("get_blocked_words");
      setWords(d.words ?? []);
    } else if (t === "users") {
      const d = await adminAction("get_users");
      setUsers(d.users ?? []);
    }
  };

  const handleUpdateBoard = async () => {
    await adminAction("update_board", {
      boardId: board.id,
      ttlSeconds: boardTtl ? parseInt(boardTtl) : 0,
      rateLimitSeconds: parseInt(boardRate) || 5,
      description: boardDesc,
    });
    setMsg("Board updated");
    setTimeout(() => setMsg(null), 2000);
  };

  const handleDeleteBoard = async () => {
    if (!confirm("Delete this board and all messages?")) return;
    await adminAction("delete_board", { boardId: board.id });
    window.location.reload();
  };

  const handleResolveReport = async (reportId: string, deleteMsg?: string) => {
    if (deleteMsg) await adminAction("delete_message", { messageId: deleteMsg });
    await adminAction("resolve_report", { reportId });
    setReports((r) => r.filter((x) => x.id !== reportId));
  };

  const handleAddWord = async () => {
    if (!newWord.trim()) return;
    await adminAction("add_blocked_word", { word: newWord });
    setNewWord("");
    const d = await adminAction("get_blocked_words");
    setWords(d.words ?? []);
  };

  const handleRemoveWord = async (wordId: string) => {
    await adminAction("remove_blocked_word", { wordId });
    setWords((w) => w.filter((x) => x.id !== wordId));
  };

  const handleToggleBan = async (user: UserRow) => {
    if (user.is_banned) {
      await adminAction("unban_user", { targetUserHash: user.user_hash });
    } else {
      await adminAction("ban_user", { targetUserHash: user.user_hash, reason: "admin ban" });
    }
    const d = await adminAction("get_users");
    setUsers(d.users ?? []);
  };

  return (
    <>
      <button
        onClick={() => { setOpen(true); loadTab("board"); }}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-signal-subtle border border-signal/30 text-signal text-xs font-mono hover:bg-signal/20 transition-colors"
      >
        <Shield size={12} />
        admin
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg bg-white dark:bg-surface border border-noise rounded-2xl shadow-2xl animate-slide-up max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-noise flex-shrink-0 bg-white dark:bg-surface rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Shield size={15} className="text-signal" />
                <h2 className="font-display font-bold text-primary">Admin Panel</h2>
                <span className="text-xs font-mono text-muted">#{board.name}</span>
              </div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded text-muted hover:text-secondary hover:bg-void-2 dark:hover:bg-surface-2 transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-noise flex-shrink-0">
              {([["board", "Board"], ["reports", "Reports"], ["words", "Filter"], ["users", "Users"]] as const).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => loadTab(t)}
                  className={cn(
                    "flex-1 py-2.5 text-xs font-mono transition-colors",
                    tab === t ? "text-signal border-b-2 border-signal" : "text-muted hover:text-secondary"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {/* Board tab */}
              {tab === "board" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-muted mb-1">Description</label>
                    <input value={boardDesc} onChange={(e) => setBoardDesc(e.target.value)}
                      className="w-full bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2 text-sm text-primary focus:outline-none focus:border-signal/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono text-muted mb-1">TTL (seconds, 0=permanent)</label>
                      <input type="number" value={boardTtl} onChange={(e) => setBoardTtl(e.target.value)}
                        className="w-full bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:border-signal/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-muted mb-1">Rate limit (seconds)</label>
                      <input type="number" value={boardRate} onChange={(e) => setBoardRate(e.target.value)}
                        className="w-full bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:border-signal/50"
                      />
                    </div>
                  </div>
                  {msg && <p className="text-green-400 text-xs font-mono">{msg}</p>}
                  <div className="flex gap-2">
                    <button onClick={handleUpdateBoard}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-signal text-white text-sm font-display font-semibold hover:opacity-90 transition-opacity">
                      <Settings size={13} /> Save Settings
                    </button>
                    {board.id !== "00000000-0000-0000-0000-000000000001" && (
                      <button onClick={handleDeleteBoard}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-900/40 border border-red-900/50 text-red-400 text-sm font-display hover:bg-red-900/60 transition-colors">
                        <Trash2 size={13} /> Delete Board
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Reports tab */}
              {tab === "reports" && (
                <div className="space-y-2">
                  {reports.length === 0 ? (
                    <p className="text-muted text-sm font-mono text-center py-8">No pending reports</p>
                  ) : reports.map((r) => (
                    <div key={r.id} className="bg-void-2 dark:bg-void-3 border border-noise rounded-xl p-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <Flag size={12} className="text-amber-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-mono text-secondary truncate">
                            {r.messages?.username}: {r.messages?.content}
                          </p>
                          {r.reason && <p className="text-[10px] text-muted mt-0.5">{r.reason}</p>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleResolveReport(r.id)}
                          className="flex-1 py-1.5 rounded-lg border border-noise text-muted text-xs font-mono hover:text-secondary transition-colors">
                          dismiss
                        </button>
                        <button onClick={() => handleResolveReport(r.id, r.messages?.id)}
                          className="flex-1 py-1.5 rounded-lg bg-red-900/40 border border-red-900/50 text-red-400 text-xs font-mono hover:bg-red-900/60 transition-colors">
                          delete msg
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Blocked words tab */}
              {tab === "words" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      value={newWord}
                      onChange={(e) => setNewWord(e.target.value.toLowerCase())}
                      onKeyDown={(e) => e.key === "Enter" && handleAddWord()}
                      placeholder="add word to block…"
                      className="flex-1 bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:border-signal/50"
                    />
                    <button onClick={handleAddWord}
                      className="p-2 rounded-lg bg-signal text-white hover:opacity-90 transition-opacity">
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {words.map((w) => (
                      <div key={w.id} className="flex items-center justify-between bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2">
                        <span className="text-sm font-mono text-primary">{w.word}</span>
                        <button onClick={() => handleRemoveWord(w.id)}
                          className="p-1 rounded text-muted hover:text-red-400 transition-colors">
                          <Minus size={12} />
                        </button>
                      </div>
                    ))}
                    {words.length === 0 && <p className="text-muted text-xs font-mono text-center py-4">No blocked words yet</p>}
                  </div>
                </div>
              )}

              {/* Users tab */}
              {tab === "users" && (
                <div className="space-y-1.5">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2">
                      <div>
                        <p className="text-sm font-mono text-primary">{u.username}</p>
                        <p className="text-[10px] text-muted">{u.user_hash.slice(0, 12)}…</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {u.is_admin && <span className="text-[10px] text-signal font-mono">admin</span>}
                        <button
                          onClick={() => handleToggleBan(u)}
                          className={cn(
                            "px-2 py-1 rounded text-[10px] font-mono transition-colors",
                            u.is_banned
                              ? "bg-green-900/40 text-green-400 hover:bg-green-900/60"
                              : "bg-red-900/40 text-red-400 hover:bg-red-900/60"
                          )}
                        >
                          {u.is_banned ? "unban" : "ban"}
                        </button>
                      </div>
                    </div>
                  ))}
                  {users.length === 0 && <p className="text-muted text-xs font-mono text-center py-4">No users yet</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
