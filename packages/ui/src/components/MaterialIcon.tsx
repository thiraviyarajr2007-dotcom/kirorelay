import React from 'react';

export interface MaterialIconProps {
  name: string;
  size?: number;
  className?: string;
  filled?: boolean;
}

export function MaterialIcon({
  name,
  size = 18,
  className = '',
  filled = false,
}: MaterialIconProps) {
  return (
    <span
      className={`material-symbols-outlined kr-icon ${filled ? 'kr-icon-filled' : ''} ${className}`.trim()}
      style={{ fontSize: `${size}px` }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
