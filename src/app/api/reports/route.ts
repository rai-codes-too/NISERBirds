import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { hashToken } from "@/lib/identity";

// POST /api/reports — report a message
export async function POST(req: NextRequest) {
  try {
    const { token, messageId, reason } = await req.json();

    if (!token || !messageId) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const db = createAdminClient();
    const userHash = await hashToken(token);
    const { data: user } = await db.from("users").select("id").eq("user_hash", userHash).single();

    const { error } = await db.from("reports").insert({
      message_id: messageId,
      reported_by: user?.id ?? null,
      reason: reason?.trim().slice(0, 200) ?? null,
    });

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[reports POST]", err);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
