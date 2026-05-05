"use client";
import { useState } from "react";
import { X, Copy, Eye, EyeOff, RefreshCw, LogIn, AlertTriangle, Check } from "lucide-react";
import { useIdentity } from "@/lib/identity-context";
import { cn } from "@/lib/utils";

type Props = { onClose: () => void };

export default function IdentityPanel({ onClose }: Props) {
  const { user, token, restoreIdentity, newIdentity, loading, error } = useIdentity();
  const [showToken, setShowToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [restoreInput, setRestoreInput] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);

  const handleCopy = async () => {
    if (!token) return;
    await navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRestore = async () => {
    if (!restoreInput.trim()) return;
    setRestoring(true);
    setRestoreError(null);
    const ok = await restoreIdentity(restoreInput.trim());
    if (!ok) setRestoreError("Token not found or invalid.");
    else onClose();
    setRestoring(false);
  };

  const handleNew = async () => {
    await newIdentity();
    setConfirmNew(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60">
      <div className="w-full sm:max-w-md bg-white dark:bg-surface border border-noise rounded-t-2xl sm:rounded-2xl shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-noise sticky top-0 bg-white dark:bg-surface">
          <h2 className="font-display font-bold text-primary">Your Identity</h2>
          <button onClick={onClose} className="p-1.5 rounded text-muted hover:text-secondary hover:bg-surface-2 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Current identity */}
          <div className="bg-void-2 dark:bg-void-3 rounded-xl p-4 border border-noise">
            <p className="text-[10px] font-mono uppercase tracking-widest text-muted mb-2">Current identity</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-signal-subtle border border-signal/30 flex items-center justify-center">
                <span className="text-signal font-mono font-bold text-sm">
                  {user?.username?.[0]?.toUpperCase() ?? "?"}
                </span>
              </div>
              <div>
                <p className="font-mono font-medium text-primary">{user?.username}</p>
                <p className="text-[10px] text-muted">
                  {user?.is_admin ? "👑 admin" : "anonymous user"}
                </p>
              </div>
            </div>
          </div>

          {/* Token display */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-mono text-muted uppercase tracking-wider">Your secret token</p>
              <span className="text-[10px] text-amber-500/80 font-mono">save this!</span>
            </div>
            <div className="bg-void-2 dark:bg-void-3 border border-noise rounded-xl p-3 flex items-center gap-2">
              <code className={cn("flex-1 text-xs font-mono break-all text-primary", !showToken && "blur-sm select-none")}>
                {token ?? "no token"}
              </code>
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => setShowToken(!showToken)}
                  className="p-1.5 rounded text-muted hover:text-secondary transition-colors"
                  title={showToken ? "Hide" : "Show"}
                >
                  {showToken ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded text-muted hover:text-secondary transition-colors"
                  title="Copy"
                >
                  {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
            <p className="text-[10px] text-muted mt-1.5 font-mono leading-relaxed">
              This token is the only way to restore your identity. If you lose it, your identity is gone forever.
            </p>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-noise" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white dark:bg-surface px-3 text-[10px] font-mono text-muted uppercase tracking-widest">restore identity</span>
            </div>
          </div>

          {/* Restore */}
          <div>
            <label className="block text-xs font-mono text-muted mb-1.5">Paste a saved token</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={restoreInput}
                onChange={(e) => setRestoreInput(e.target.value)}
                placeholder="64-char hex token…"
                className="flex-1 bg-void-2 dark:bg-void-3 border border-noise rounded-lg px-3 py-2 text-xs font-mono text-primary placeholder:text-muted focus:outline-none focus:border-signal/50 transition-colors"
              />
              <button
                onClick={handleRestore}
                disabled={!restoreInput.trim() || restoring}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-display font-semibold transition-colors",
                  restoreInput.trim() && !restoring
                    ? "bg-signal text-white hover:opacity-90"
                    : "bg-surface-2 text-muted cursor-not-allowed"
                )}
              >
                <LogIn size={12} />
                {restoring ? "…" : "Restore"}
              </button>
            </div>
            {restoreError && <p className="text-red-400 text-xs font-mono mt-1">{restoreError}</p>}
            {error && <p className="text-red-400 text-xs font-mono mt-1">{error}</p>}
          </div>

          {/* New identity */}
          <div className="border-t border-noise pt-4">
            {!confirmNew ? (
              <button
                onClick={() => setConfirmNew(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-noise text-secondary text-sm font-display hover:bg-void-2 dark:hover:bg-surface-2 transition-colors"
              >
                <RefreshCw size={13} />
                Generate new identity
              </button>
            ) : (
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={14} className="text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-red-600 dark:text-red-300 font-mono leading-relaxed">
                    This will permanently discard your current identity. Make sure you&apos;ve saved your token if you want to come back.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmNew(false)}
                    className="flex-1 py-2 rounded-lg border border-noise text-secondary text-xs font-display hover:bg-void-2 dark:hover:bg-surface-2 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleNew}
                    disabled={loading}
                    className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-display font-semibold transition-colors"
                  >
                    {loading ? "…" : "Yes, new identity"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
