"use client";
import { useState } from "react";
import { X, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  onClose: () => void;
  onCreate: (params: {
    name: string;
    description?: string;
    ttlSeconds?: number | null;
    rateLimitSeconds?: number;
  }) => Promise<void>;
};

const TTL_OPTIONS = [
  { label: "Permanent", value: null },
  { label: "1 hour", value: 3600 },
  { label: "6 hours", value: 21600 },
  { label: "24 hours", value: 86400 },
  { label: "7 days", value: 604800 },
];

const RATE_OPTIONS = [
  { label: "1 second", value: 1 },
  { label: "3 seconds", value: 3 },
  { label: "5 seconds", value: 5 },
  { label: "10 seconds", value: 10 },
  { label: "30 seconds", value: 30 },
];

export default function CreateBoardModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ttl, setTtl] = useState<number | null>(null);
  const [rate, setRate] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onCreate({ name: name.trim(), description: description.trim() || undefined, ttlSeconds: ttl, rateLimitSeconds: rate });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md bg-surface border border-noise rounded-2xl shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-noise">
          <h2 className="font-display font-bold text-primary text-base">Create Room</h2>
          <button onClick={onClose} className="p-1.5 rounded text-muted hover:text-secondary hover:bg-surface-2 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-mono text-muted mb-1.5">Room name</label>
            <div className="flex items-center gap-2 bg-void-3 border border-noise rounded-lg px-3 py-2.5 focus-within:border-signal/50">
              <Hash size={13} className="text-muted flex-shrink-0" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "-").slice(0, 40))}
                placeholder="my-room"
                className="flex-1 bg-transparent text-sm text-primary placeholder:text-muted font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-mono text-muted mb-1.5">Description <span className="text-muted/60">(optional)</span></label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 200))}
              placeholder="What's this room about?"
              className="w-full bg-void-3 border border-noise rounded-lg px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-signal/50 transition-colors"
            />
          </div>

          {/* TTL */}
          <div>
            <label className="block text-xs font-mono text-muted mb-1.5">Message lifetime (TTL)</label>
            <div className="grid grid-cols-3 gap-1.5">
              {TTL_OPTIONS.map((opt) => (
                <button
                  key={String(opt.value)}
                  onClick={() => setTtl(opt.value)}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-xs font-mono transition-colors border",
                    ttl === opt.value
                      ? "bg-signal-subtle border-signal/40 text-signal"
                      : "bg-void-3 border-noise text-muted hover:text-secondary"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rate limit */}
          <div>
            <label className="block text-xs font-mono text-muted mb-1.5">Rate limit (between messages)</label>
            <div className="grid grid-cols-3 gap-1.5">
              {RATE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setRate(opt.value)}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-xs font-mono transition-colors border",
                    rate === opt.value
                      ? "bg-signal-subtle border-signal/40 text-signal"
                      : "bg-void-3 border-noise text-muted hover:text-secondary"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-xs font-mono">{error}</p>}
        </div>

        <div className="px-5 pb-5 flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-lg border border-noise text-secondary text-sm font-display hover:bg-surface-2 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || loading}
            className={cn(
              "flex-1 py-2.5 rounded-lg text-sm font-display font-semibold transition-colors",
              name.trim() && !loading
                ? "bg-signal text-white hover:opacity-90"
                : "bg-surface-2 text-muted cursor-not-allowed"
            )}
          >
            {loading ? "Creating…" : "Create Room"}
          </button>
        </div>
      </div>
    </div>
  );
}
