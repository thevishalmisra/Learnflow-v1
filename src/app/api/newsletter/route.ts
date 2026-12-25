import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "../../../backend/serverRateLimit";

export const runtime = "nodejs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const rateLimit = checkRateLimit(
    "newsletter",
    getClientIp(request.headers),
    5,
    10 * 60_000,
  );
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: "Too many subscription attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Newsletter signup is temporarily unavailable." },
      { status: 503 },
    );
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 2_000) {
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 },
      );
    }

    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${supabaseUrl}/rest/v1/newsletter_subscribers?on_conflict=email`,
      {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=ignore-duplicates,return=minimal",
        },
        body: JSON.stringify({ email }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!response.ok) {
      console.error("Newsletter storage failed with status", response.status);
      return NextResponse.json(
        { error: "Newsletter signup is temporarily unavailable." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      message: "You’re subscribed to LearnFlow updates.",
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 },
      );
    }
    console.error("Newsletter subscription failed:", error);
    return NextResponse.json(
      { error: "Newsletter signup is temporarily unavailable." },
      { status: 502 },
    );
  }
}
