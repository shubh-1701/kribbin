import { ImageResponse } from "@vercel/og";
import { CURRENT_DEMO_USER, MOCK_PROFILES } from "@/lib/mock-data";
import { DIET_LABELS, WORK_MODE_LABELS } from "@/lib/constants";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import { fetchProfileByUsernameOrId } from "@/lib/supabase/db";

export const runtime = "edge";

async function findCardProfile(idOrUsername: string) {
  const supabase = createSupabasePublicServerClient();
  if (supabase) {
    const live = await fetchProfileByUsernameOrId(supabase, idOrUsername);
    if (live) return live;
  }

  const all = [CURRENT_DEMO_USER, ...MOCK_PROFILES];
  return (
    all.find(
      (p) =>
        p.username.toLowerCase() === idOrUsername.toLowerCase() ||
        p.id === idOrUsername
    ) ?? MOCK_PROFILES[0]
  );
}

async function resolveSafeDataUri(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:${contentType};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const profile = await findCardProfile(id);

  const rentDisplay = profile.listing
    ? `₹${profile.listing.monthly_rent_inr.toLocaleString("en-IN")}/mo`
    : `₹${profile.lifestyle.budget_max_inr.toLocaleString("en-IN")}/mo max`;

  const habit1 = DIET_LABELS[profile.lifestyle.diet];
  const habit2 = WORK_MODE_LABELS[profile.lifestyle.work_mode];
  const badgeText =
    profile.verification.linkedin_company_or_college ?? "LinkedIn Verified";
  const heroImage = await resolveSafeDataUri(
    profile.listing?.photos[0] ?? profile.avatar_url
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          backgroundColor: "#FAFAFA",
          padding: "36px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            backgroundColor: "#FFFFFF",
            borderRadius: "28px",
            border: "2px solid #E4E4E7",
            overflow: "hidden",
          }}
        >
          {/* Left Photo / Visual Panel */}
          <div
            style={{
              width: "44%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              background: "linear-gradient(135deg, #FFF1EF 0%, #ECFDF5 100%)",
              position: "relative",
            }}
          >
            {heroImage ? (
              <img
                src={heroImage}
                alt={profile.full_name}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "36px",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "84px",
                    height: "84px",
                    borderRadius: "24px",
                    backgroundColor: "#E85D4A",
                    color: "#FFFFFF",
                    fontSize: "36px",
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {profile.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div
                  style={{
                    fontSize: "28px",
                    fontWeight: 800,
                    color: "#18181B",
                  }}
                >
                  {profile.full_name}, {profile.age}
                </div>
                <div style={{ fontSize: "20px", color: "#52525B" }}>
                  {profile.locality}, {profile.city}
                </div>
              </div>
            )}
          </div>

          {/* Right Details Panel */}
          <div
            style={{
              width: "56%",
              padding: "40px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    fontSize: "26px",
                    fontWeight: 800,
                    color: "#18181B",
                  }}
                >
                  <svg
                    width="42"
                    height="36"
                    viewBox="0 0 48 41"
                    fill="none"
                  >
                    <path
                      d="M17.5 3.5H30.5C38.784 3.5 45.5 9.8 45.5 17.5C45.5 23.2 41.8 28.1 36.5 30.2L37.4 36.8C37.5 37.5 36.7 38 36.1 37.6L29.6 31.5H17.5C9.216 31.5 2.5 25.2 2.5 17.5C2.5 9.8 9.216 3.5 17.5 3.5Z"
                      fill="#E9624B"
                      stroke="#262432"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M24 10.2C21.6 10.2 19.7 12.1 19.7 14.5C19.7 16 20.5 17.4 21.7 18.1L20.3 24.4C20.2 25 20.6 25.5 21.2 25.5H26.8C27.4 25.5 27.8 25 27.7 24.4L26.3 18.1C27.5 17.4 28.3 16 28.3 14.5C28.3 12.1 26.4 10.2 24 10.2Z"
                      fill="#262432"
                    />
                  </svg>
                  <span style={{ color: "#262432" }}>Kribbin</span>
                </div>
                <div
                  style={{
                    backgroundColor: "#ECFDF5",
                    color: "#047857",
                    border: "1px solid #A7F3D0",
                    padding: "8px 16px",
                    borderRadius: "999px",
                    fontSize: "18px",
                    fontWeight: 700,
                  }}
                >
                  ✓ {badgeText}
                </div>
              </div>

              <div
                style={{
                  fontSize: "40px",
                  fontWeight: 800,
                  color: "#18181B",
                  lineHeight: 1.15,
                  marginTop: "6px",
                }}
              >
                {profile.listing
                  ? profile.listing.title
                  : `${profile.full_name}, ${profile.age}`}
              </div>

              <div
                style={{
                  fontSize: "24px",
                  color: "#52525B",
                  fontWeight: 600,
                }}
              >
                {profile.locality}, {profile.city} · Zero Brokerage
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  marginTop: "10px",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#FFF1EF",
                    color: "#C84331",
                    padding: "10px 18px",
                    borderRadius: "999px",
                    fontSize: "20px",
                    fontWeight: 700,
                  }}
                >
                  {habit1}
                </div>
                <div
                  style={{
                    backgroundColor: "#F4F4F5",
                    color: "#27272A",
                    padding: "10px 18px",
                    borderRadius: "999px",
                    fontSize: "20px",
                    fontWeight: 700,
                  }}
                >
                  {habit2}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "2px solid #F4F4F5",
                paddingTop: "20px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "16px", color: "#71717A" }}>
                  Monthly Rent / Budget
                </span>
                <span
                  style={{
                    fontSize: "34px",
                    fontWeight: 800,
                    color: "#18181B",
                  }}
                >
                  {rentDisplay}
                </span>
              </div>
              <div
                style={{
                  backgroundColor: "#E85D4A",
                  color: "#FFFFFF",
                  padding: "16px 26px",
                  borderRadius: "16px",
                  fontSize: "20px",
                  fontWeight: 800,
                }}
              >
                Check Compatibility →
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
