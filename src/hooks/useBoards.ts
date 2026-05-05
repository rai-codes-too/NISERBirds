"use client";
import { useEffect, useState, useCallback } from "react";
import type { Board } from "@/types";

export function useBoards() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBoards = useCallback(async () => {
    try {
      const res = await fetch("/api/boards");
      const data = await res.json();
      setBoards(data.boards ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const createBoard = useCallback(
    async (token: string, params: { name: string; description?: string; ttlSeconds?: number | null; rateLimitSeconds?: number }) => {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, ...params }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create board");
      await fetchBoards();
      return data.board as Board;
    },
    [fetchBoards]
  );

  return { boards, loading, refetch: fetchBoards, createBoard };
}
