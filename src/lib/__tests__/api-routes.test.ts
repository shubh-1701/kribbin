import test from "node:test";
import assert from "node:assert/strict";
import { GET as cronGet } from "@/app/api/cron/expire-listings/route";
import { POST as renewPost } from "@/app/api/listings/[id]/renew/route";
import { POST as validateEmailPost } from "@/app/api/auth/validate-email/route";
import { POST as checkPhonePost } from "@/app/api/auth/check-phone/route";
import { isValidPhoneNumber, normalizeIndianPhone } from "@/lib/utils";

test("GET /api/cron/expire-listings enforces CRON_SECRET and returns success summary", async () => {
  const prevSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "test-cron-secret";

  try {
    const unauthorizedRes = await cronGet(
      new Request("http://localhost:3000/api/cron/expire-listings", {
        method: "GET",
      })
    );
    assert.equal(unauthorizedRes.status, 401);

    const authorizedRes = await cronGet(
      new Request("http://localhost:3000/api/cron/expire-listings", {
        method: "GET",
        headers: { authorization: "Bearer test-cron-secret" },
      })
    );
    assert.equal(authorizedRes.status, 200);
    const body = (await authorizedRes.json()) as {
      success: boolean;
      expiredCount: number;
      timestamp: string;
      reminderIds: string[];
    };
    assert.equal(body.success, true);
    assert.equal(typeof body.expiredCount, "number");
    assert.ok(Date.parse(body.timestamp) > 0);
    assert.ok(body.reminderIds.includes("lst-hsr-202"));
  } finally {
    if (prevSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = prevSecret;
    }
  }
});

test("POST /api/listings/[id]/renew performs 1-tap renewal and resets expires_at", async () => {
  const req = new Request(
    "http://localhost:3000/api/listings/lst-hsr-202/renew",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "u-ananya-hsr" }),
    }
  );
  const res = await renewPost(req, {
    params: Promise.resolve({ id: "lst-hsr-202" }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    ok: boolean;
    status: string;
    listingId: string;
    expires_at: string;
  };
  assert.equal(body.ok, true);
  assert.equal(body.status, "active");
  assert.equal(body.listingId, "lst-hsr-202");
  assert.ok(new Date(body.expires_at).getTime() > Date.now() + 6 * 86400 * 1000);
});

test("POST /api/auth/validate-email rejects malformed and disposable domains", async () => {
  const badFormatRes = await validateEmailPost(
    new Request("http://localhost:3000/api/auth/validate-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "not-an-email" }),
    })
  );
  assert.equal(badFormatRes.status, 400);

  const disposableRes = await validateEmailPost(
    new Request("http://localhost:3000/api/auth/validate-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "user@mailinator.com" }),
    })
  );
  assert.equal(disposableRes.status, 400);
});

test("POST /api/auth/check-phone normalizes Indian mobile numbers and rejects invalid ones", async () => {
  assert.equal(normalizeIndianPhone("98765 43210"), "+919876543210");
  assert.equal(isValidPhoneNumber("+919876543210"), true);
  assert.equal(isValidPhoneNumber("+9112345"), false);

  const badPhoneRes = await checkPhonePost(
    new Request("http://localhost:3000/api/auth/check-phone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "12345" }),
    })
  );
  assert.equal(badPhoneRes.status, 400);
});
