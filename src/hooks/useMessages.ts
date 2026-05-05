"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import type { Message } from "@/types";

const GLOBAL_BOARD_ID = "00000000-0000-0000-0000-000000000001";

export function useMessages(boardId: string = GLOBAL_BOARD_ID) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/messages?boardId=${boardId}&limit=50`);
      const data = await res.json();
      setMessages(data.messages ?? []);
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    fetchMessages();

    // Subscribe to realtime inserts
    const channel = supabase
      .channel(`messages:${boardId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (!newMsg.is_deleted) {
            setMessages((prev) => [...prev, newMsg]);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const updated = payload.new as Message;
          if (updated.is_deleted) {
            setMessages((prev) => prev.filter((m) => m.id !== updated.id));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [boardId, fetchMessages]);

  const sendMessage = useCallback(
    async (token: string, content: string): Promise<{ error?: string }> => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, boardId, content }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error ?? "Failed to send" };
      return {};
    },
    [boardId]
  );

  const reportMessage = useCallback(async (token: string, messageId: string, reason?: string) => {
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, messageId, reason }),
    });
  }, []);

  return { messages, loading, sendMessage, reportMessage, refetch: fetchMessages };
}
