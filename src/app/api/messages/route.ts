import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { hashToken } from "@/lib/identity";

const MAX_CONTENT_LENGTH = 500;
const GLOBAL_BOARD_ID = "00000000-0000-0000-0000-000000000001";

async function getUserFromToken(db: ReturnType<typeof createAdminClient>, token: string) {
  const userHash = await hashToken(token);
  const { data } = await db.from("users").select("*").eq("user_hash", userHash).single();
  return data;
}

async function getBlockedWords(db: ReturnType<typeof createAdminClient>): Promise<string[]> {
  const { data } = await db.from("blocked_words").select("word");
  return (data ?? []).map((r: { word: string }) => r.word.toLowerCase());
}

function filterContent(content: string, blockedWords: string[]): string {
  let filtered = content;
  for (const word of blockedWords) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    filtered = filtered.replace(regex, "*".repeat(word.length));
  }
  return filtered;
}

// GET /api/messages?boardId=...&cursor=...&limit=50
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const boardId = searchParams.get("boardId") ?? GLOBAL_BOARD_ID;
    const cursor = searchParams.get("cursor");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "50"), 100);

    const db = createAdminClient();

    let query = db
      .from("messages")
      .select("id, board_id, user_id, username, content, created_at, expires_at")
      .eq("board_id", boardId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (cursor) {
      query = query.lt("created_at", cursor);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ messages: (data ?? []).reverse() });
  } catch (err) {
    console.error("[messages GET]", err);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

// POST /api/messages — send a message
export async function POST(req: NextRequest) {
  try {
    const { token, boardId, content } = await req.json();

    if (!token || !content) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const sanitizedContent = content.trim().slice(0, MAX_CONTENT_LENGTH);
    if (!sanitizedContent) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    const db = createAdminClient();
    const user = await getUserFromToken(db, token);
    if (!user) return NextResponse.json({ error: "Unknown identity" }, { status: 401 });
    if (user.is_banned) return NextResponse.json({ error: "You are banned" }, { status: 403 });

    const targetBoard = boardId ?? GLOBAL_BOARD_ID;

    // Check board exists
    const { data: board } = await db
      .from("boards")
      .select("id, ttl_seconds, rate_limit_seconds, is_deleted")
      .eq("id", targetBoard)
      .single();

    if (!board || board.is_deleted) {
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    // Rate limit check
    const { data: rateOk } = await db.rpc("check_rate_limit", {
      p_user_id: user.id,
      p_board_id: targetBoard,
    });

    if (!rateOk) {
      return NextResponse.json(
        { error: `Rate limit: wait ${board.rate_limit_seconds}s between messages` },
        { status: 429 }
      );
    }

    // Profanity filter
    const blockedWords = await getBlockedWords(db);
    const filteredContent = filterContent(sanitizedContent, blockedWords);

    // Calculate expiry
    const expiresAt = board.ttl_seconds
      ? new Date(Date.now() + board.ttl_seconds * 1000).toISOString()
      : null;

    const { data: message, error } = await db
      .from("messages")
      .insert({
        board_id: targetBoard,
        user_id: user.id,
        username: user.username,
        content: filteredContent,
        expires_at: expiresAt,
      })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ message });
  } catch (err) {
    console.error("[messages POST]", err);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
