import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { generateUsername, hashToken } from "@/lib/identity";

// POST /api/auth — register new identity or restore existing
export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string" || token.length < 32) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    const db = createAdminClient();
    const userHash = await hashToken(token);

    // Check if user already exists
    const { data: existing } = await db
      .from("users")
      .select("*")
      .eq("user_hash", userHash)
      .single();

    if (existing) {
      if (existing.is_banned) {
        return NextResponse.json({ error: "This identity has been banned." }, { status: 403 });
      }
      return NextResponse.json({ user: existing, isNew: false });
    }

    // Check bans table
    const { data: ban } = await db
      .from("bans")
      .select("id")
      .eq("user_hash", userHash)
      .single();

    if (ban) {
      return NextResponse.json({ error: "This identity has been banned." }, { status: 403 });
    }

    // Create new user
    const username = generateUsername();
    const { data: newUser, error } = await db
      .from("users")
      .insert({ user_hash: userHash, username })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ user: newUser, isNew: true });
  } catch (err) {
    console.error("[auth POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
