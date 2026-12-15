import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { isValidPhoneNumber, normalizeIndianPhone } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      phone?: unknown;
    } | null;
    const rawPhone = typeof body?.phone === "string" ? body.phone : "";
    const normalized = normalizeIndianPhone(rawPhone);

    if (!isValidPhoneNumber(normalized)) {
      return NextResponse.json(
        {
          valid: false,
          registered: false,
          reason:
            "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).",
        },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({
        valid: true,
        registered: false,
        fallback: true,
      });
    }

    for (let page = 1; page <= 10; page += 1) {
      const { data, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 100,
      });
      if (error || !data?.users?.length) break;

      const match = data.users.find((u) => {
        const isVerifiedUser = Boolean(
          u.email_confirmed_at || u.phone_confirmed_at
        );
        if (!isVerifiedUser) return false;

        const metaPhoneRaw =
          typeof u.user_metadata?.phone === "string"
            ? normalizeIndianPhone(u.user_metadata.phone)
            : "";
        const authPhoneNormalized = u.phone ? normalizeIndianPhone(u.phone) : "";
        return (
          authPhoneNormalized === normalized || metaPhoneRaw === normalized
        );
      });

      if (match) {
        return NextResponse.json({
          valid: true,
          registered: true,
        });
      }

      if (data.users.length < 100) break;
    }

    return NextResponse.json({
      valid: true,
      registered: false,
    });
  } catch {
    return NextResponse.json(
      { valid: false, registered: false, reason: "Unable to verify mobile number." },
      { status: 400 }
    );
  }
}
