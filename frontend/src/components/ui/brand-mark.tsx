import React from 'react';

interface EcoRouteMarkProps {
  className?: string;
  size?: number;
  accentColor?: string;
}

/**
 * EcoRoute folded-map & pin brand symbol.
 */
export const EcoRouteMark: React.FC<EcoRouteMarkProps> = ({
  className,
  size = 24,
  accentColor = 'var(--color-terracotta, #C2603A)',
}) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinejoin="round"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 9.5 11 7l10 3 7-2.5v15.5L21 25.5l-10-3L4 25z" />
    <path d="M11 7v15.5M21 10v15.5" />
    <path
      d="M16 19.5s-4-3.6-4-6.6a4 4 0 0 1 8 0c0 3-4 6.6-4 6.6z"
      fill={accentColor}
      stroke="currentColor"
    />
    <circle cx="16" cy="12.9" r="1.2" fill="var(--bg-canvas, #FAF7F2)" stroke="none" />
  </svg>
);
