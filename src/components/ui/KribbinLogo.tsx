import React from "react";

interface KribbinLogoProps {
  className?: string;
  size?: number;
}

/**
 * Kribbin brand mark: coral speech-bubble with dark charcoal outline and keyhole,
 * matching the uploaded Kribbin brand identity.
 */
export function KribbinLogo({ className = "", size = 40 }: KribbinLogoProps) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.85)}
      viewBox="0 0 48 41"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Coral speech bubble with dark charcoal outline and bottom-right tail */}
      <path
        d="M17.5 3.5H30.5C38.784 3.5 45.5 9.8 45.5 17.5C45.5 23.2 41.8 28.1 36.5 30.2L37.4 36.8C37.5 37.5 36.7 38 36.1 37.6L29.6 31.5H17.5C9.216 31.5 2.5 25.2 2.5 17.5C2.5 9.8 9.216 3.5 17.5 3.5Z"
        fill="#E9624B"
        stroke="#262432"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Keyhole silhouette */}
      <path
        d="M24 10.2C21.6 10.2 19.7 12.1 19.7 14.5C19.7 16 20.5 17.4 21.7 18.1L20.3 24.4C20.2 25 20.6 25.5 21.2 25.5H26.8C27.4 25.5 27.8 25 27.7 24.4L26.3 18.1C27.5 17.4 28.3 16 28.3 14.5C28.3 12.1 26.4 10.2 24 10.2Z"
        fill="#262432"
      />
    </svg>
  );
}
