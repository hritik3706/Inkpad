import React from 'react'

export interface BrandLogoProps {
  size?: number
  className?: string
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 256 256"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <defs>
      <linearGradient id="inkpad-brand-bg" x1="24" y1="16" x2="232" y2="240" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4F46E5" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#0EA5E9" />
      </linearGradient>
    </defs>
    <rect x="16" y="16" width="224" height="224" rx="56" fill="url(#inkpad-brand-bg)" />
    <path d="M60 190C86 178 112 194 142 186" stroke="#7DD3FC" strokeWidth="14" strokeLinecap="round" />
    <path d="M168 58L198 88L148 158L94 174L110 120L168 58Z" fill="#FFFFFF" />
    <line x1="94" y1="174" x2="138" y2="130" stroke="#1E40AF" strokeWidth="10" strokeLinecap="round" />
    <circle cx="143" cy="125" r="9" fill="#1E40AF" />
  </svg>
)
