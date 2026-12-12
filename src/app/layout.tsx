import type { Metadata, Viewport } from "next";
import "./globals.css";
import { KribbinProvider } from "@/components/KribbinProvider";
import { getAppBaseUrl } from "@/lib/url";

export const metadata: Metadata = {
  metadataBase: new URL(getAppBaseUrl()),
  title: "Kribbin — Verified Flat & Flatmate Matching for India",
  description:
    "Zero-brokerage, LinkedIn & DigiLocker-verified flat and flatmate matching across Bengaluru, Mumbai, Delhi NCR, Pune, Hyderabad, and Indore.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAFAFA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans bg-[#FAFAFA] text-zinc-900">
        <KribbinProvider>{children}</KribbinProvider>
      </body>
    </html>
  );
}
