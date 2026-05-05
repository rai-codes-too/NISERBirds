"use client";
import { useIdentity } from "@/lib/identity-context";

export default function IdentityGate() {
  const { newIdentity, error } = useIdentity();
  return (
    <div className="flex h-screen items-center justify-center bg-void">
      <div className="max-w-sm w-full mx-4 p-6 bg-surface border border-noise rounded-xl text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-primary">AnonRooms</h1>
        {error && <p className="text-red-400 text-sm font-mono">{error}</p>}
        <p className="text-secondary text-sm">Something went wrong loading your identity.</p>
        <button
          onClick={newIdentity}
          className="w-full py-2.5 bg-signal text-white rounded-lg font-display font-semibold text-sm hover:opacity-90 transition-opacity"
        >
          Generate New Identity
        </button>
      </div>
    </div>
  );
}
