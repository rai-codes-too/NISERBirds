import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { hashToken } from "@/lib/identity";

async function requireAdmin(db: ReturnType<typeof createAdminClient>, token: string) {
  const userHash = await hashToken(token);
  const { data } = await db.from("users").select("*").eq("user_hash", userHash).single();
  if (!data || !data.is_admin) return null;
  return data;
}

// POST /api/admin — admin actions
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, action } = body;

    if (!token || !action) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const db = createAdminClient();
    const admin = await requireAdmin(db, token);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    switch (action) {
      // ── Delete message ──────────────────────────────────────────────
      case "delete_message": {
        const { messageId } = body;
        if (!messageId) return NextResponse.json({ error: "Missing messageId" }, { status: 400 });
        await db.from("messages").update({ is_deleted: true }).eq("id", messageId);
        return NextResponse.json({ ok: true });
      }

      // ── Delete board ────────────────────────────────────────────────
      case "delete_board": {
        const { boardId } = body;
        if (!boardId) return NextResponse.json({ error: "Missing boardId" }, { status: 400 });
        await db.from("boards").update({ is_deleted: true }).eq("id", boardId);
        return NextResponse.json({ ok: true });
      }

      // ── Update board settings ────────────────────────────────────────
      case "update_board": {
        const { boardId, ttlSeconds, rateLimitSeconds, description } = body;
        if (!boardId) return NextResponse.json({ error: "Missing boardId" }, { status: 400 });
        const update: Record<string, unknown> = {};
        if (ttlSeconds !== undefined) update.ttl_seconds = ttlSeconds === 0 ? null : ttlSeconds;
        if (rateLimitSeconds !== undefined) update.rate_limit_seconds = rateLimitSeconds;
        if (description !== undefined) update.description = description;
        await db.from("boards").update(update).eq("id", boardId);
        return NextResponse.json({ ok: true });
      }

      // ── Ban user ────────────────────────────────────────────────────
      case "ban_user": {
        const { targetUserHash, reason } = body;
        if (!targetUserHash) return NextResponse.json({ error: "Missing targetUserHash" }, { status: 400 });
        await db.from("users").update({ is_banned: true }).eq("user_hash", targetUserHash);
        await db.from("bans").upsert({
          user_hash: targetUserHash,
          reason: reason ?? null,
          banned_by: admin.id,
        });
        return NextResponse.json({ ok: true });
      }

      // ── Unban user ──────────────────────────────────────────────────
      case "unban_user": {
        const { targetUserHash } = body;
        await db.from("users").update({ is_banned: false }).eq("user_hash", targetUserHash);
        await db.from("bans").delete().eq("user_hash", targetUserHash);
        return NextResponse.json({ ok: true });
      }

      // ── Reports list ────────────────────────────────────────────────
      case "get_reports": {
        const { data } = await db
          .from("reports")
          .select("*, messages(id, content, username, board_id)")
          .eq("resolved", false)
          .order("created_at", { ascending: false })
          .limit(50);
        return NextResponse.json({ reports: data ?? [] });
      }

      // ── Resolve report ───────────────────────────────────────────────
      case "resolve_report": {
        const { reportId } = body;
        await db.from("reports").update({ resolved: true }).eq("id", reportId);
        return NextResponse.json({ ok: true });
      }

      // ── Blocked words ─────────────────────────────────────────────────
      case "get_blocked_words": {
        const { data } = await db.from("blocked_words").select("*").order("created_at", { ascending: false });
        return NextResponse.json({ words: data ?? [] });
      }

      case "add_blocked_word": {
        const { word } = body;
        if (!word) return NextResponse.json({ error: "Missing word" }, { status: 400 });
        await db.from("blocked_words").upsert({ word: word.trim().toLowerCase(), added_by: admin.id });
        return NextResponse.json({ ok: true });
      }

      case "remove_blocked_word": {
        const { wordId } = body;
        await db.from("blocked_words").delete().eq("id", wordId);
        return NextResponse.json({ ok: true });
      }

      // ── List users ───────────────────────────────────────────────────
      case "get_users": {
        const { data } = await db
          .from("users")
          .select("id, username, user_hash, is_admin, is_banned, created_at")
          .order("created_at", { ascending: false })
          .limit(100);
        return NextResponse.json({ users: data ?? [] });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (err) {
    console.error("[admin POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
