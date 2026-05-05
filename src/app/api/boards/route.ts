import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { hashToken } from "@/lib/identity";

async function getUserFromToken(db: ReturnType<typeof createAdminClient>, token: string) {
  const userHash = await hashToken(token);
  const { data } = await db.from("users").select("*").eq("user_hash", userHash).single();
  return data;
}

// GET /api/boards — list all boards
export async function GET() {
  try {
    const db = createAdminClient();
    const { data, error } = await db
      .from("boards")
      .select("id, name, description, ttl_seconds, rate_limit_seconds, created_at")
      .eq("is_deleted", false)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ boards: data ?? [] });
  } catch (err) {
    console.error("[boards GET]", err);
    return NextResponse.json({ error: "Failed to fetch boards" }, { status: 500 });
  }
}

// POST /api/boards — create a board
export async function POST(req: NextRequest) {
  try {
    const { token, name, description, ttlSeconds, rateLimitSeconds } = await req.json();

    if (!token || !name) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-").slice(0, 40);
    if (!cleanName) return NextResponse.json({ error: "Invalid board name" }, { status: 400 });

    const db = createAdminClient();
    const user = await getUserFromToken(db, token);
    if (!user) return NextResponse.json({ error: "Unknown identity" }, { status: 401 });
    if (user.is_banned) return NextResponse.json({ error: "You are banned" }, { status: 403 });

    // Prevent duplicate
    const { data: existing } = await db.from("boards").select("id").eq("name", cleanName).single();
    if (existing) return NextResponse.json({ error: "Board name already exists" }, { status: 409 });

    const { data: board, error } = await db
      .from("boards")
      .insert({
        name: cleanName,
        description: description?.trim().slice(0, 200) ?? null,
        created_by: user.id,
        ttl_seconds: ttlSeconds ?? null,
        rate_limit_seconds: rateLimitSeconds ?? 5,
      })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ board });
  } catch (err) {
    console.error("[boards POST]", err);
    return NextResponse.json({ error: "Failed to create board" }, { status: 500 });
  }
}
