import React from 'react';

export interface SurfaceCardProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  subtle?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function SurfaceCard({
  title,
  subtitle,
  action,
  subtle = false,
  children,
  className = '',
}: SurfaceCardProps) {
  return (
    <section
      className={`${subtle ? 'kr-card-subtle' : 'kr-card'} ${className}`.trim()}
    >
      {(title || action) && (
        <header className="kr-card-header">
          <div style={{ minWidth: 0 }}>
            {title && <h2 className="kr-h3">{title}</h2>}
            {subtitle && <div className="kr-caption">{subtitle}</div>}
          </div>
          {action && <div style={{ flexShrink: 0 }}>{action}</div>}
        </header>
      )}
      <div className="kr-card-body">{children}</div>
    </section>
  );
}
