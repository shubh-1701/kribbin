import { NextResponse } from "next/server";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "10minutemail.com",
  "yopmail.com",
  "trashmail.com",
  "throwawaymail.com",
  "fakeinbox.com",
  "getnada.com",
  "example.com",
  "example.org",
  "example.net",
  "test.com",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface DohResponse {
  Status?: number;
  Answer?: Array<{ data?: string; type?: number }>;
}

async function queryDoh(domain: string, type: "MX" | "A"): Promise<DohResponse | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`,
      {
        headers: { Accept: "application/dns-json" },
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as DohResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
    } | null;
    const rawEmail =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!EMAIL_RE.test(rawEmail)) {
      return NextResponse.json(
        { valid: false, reason: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const domain = rawEmail.split("@")[1];
    if (!domain || DISPOSABLE_DOMAINS.has(domain)) {
      return NextResponse.json(
        {
          valid: false,
          reason: "Please use a real personal, work, or college email address.",
        },
        { status: 400 }
      );
    }

    const mx = await queryDoh(domain, "MX");
    if (!mx) {
      // Transient DNS/network timeout — let Supabase confirmation handle delivery
      return NextResponse.json({ valid: true });
    }
    if (mx.Status === 0 && mx.Answer && mx.Answer.length > 0) {
      return NextResponse.json({ valid: true });
    }
    if (mx.Status === 3) {
      return NextResponse.json(
        {
          valid: false,
          reason: `Email domain "${domain}" does not exist or cannot receive email.`,
        },
        { status: 400 }
      );
    }

    const aRecord = await queryDoh(domain, "A");
    if (aRecord && aRecord.Status === 0 && aRecord.Answer && aRecord.Answer.length > 0) {
      return NextResponse.json({ valid: true });
    }

    return NextResponse.json(
      {
        valid: false,
        reason: `Email domain "${domain}" cannot receive email.`,
      },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { valid: false, reason: "Unable to validate email right now." },
      { status: 400 }
    );
  }
}
