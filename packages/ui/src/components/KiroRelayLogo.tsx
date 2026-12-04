import React from 'react';

export interface KiroRelayLogoProps {
  size?: number;
  className?: string;
}

export function KiroRelayLogo({ size = 24, className }: KiroRelayLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M7 9.5H14.5L12 7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 14.5H9.5L12 17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="14.5" r="1.25" fill="currentColor" />
      <circle cx="17" cy="9.5" r="1.25" fill="currentColor" />
    </svg>
  );
}
