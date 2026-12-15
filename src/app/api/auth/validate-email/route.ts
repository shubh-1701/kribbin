import { NextResponse } from "next/server";
import { resolve4, resolveMx } from "node:dns/promises";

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

    try {
      const mx = await resolveMx(domain);
      if (mx && mx.length > 0) {
        return NextResponse.json({ valid: true });
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "ENOTFOUND" || code === "ENODATA" || code === "ENXDOMAIN") {
        // RFC 5321 fallback: check A record if no MX record exists
        try {
          const ipv4 = await resolve4(domain);
          if (ipv4 && ipv4.length > 0) {
            return NextResponse.json({ valid: true });
          }
        } catch {
          return NextResponse.json(
            {
              valid: false,
              reason: `Email domain "${domain}" does not exist or cannot receive email.`,
            },
            { status: 400 }
          );
        }
      }
      // Transient DNS timeout — let Supabase confirmation handle delivery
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
