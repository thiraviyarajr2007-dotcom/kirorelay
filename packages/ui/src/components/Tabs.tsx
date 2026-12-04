import React from 'react';
import { motion } from 'motion/react';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutGroupId: string;
  ariaLabel: string;
  variant?: 'pill' | 'underline';
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  layoutGroupId,
  ariaLabel,
  variant = 'pill',
}: TabsProps<T>) {
  const isUnderline = variant === 'underline';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={isUnderline ? 'kr-tabs-underline' : 'kr-tabs'}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={isUnderline ? 'kr-tab-underline' : 'kr-tab'}
            onClick={() => onChange(item.id)}
          >
            {isUnderline ? (
              <>
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className="kr-tab-count kr-mono">{item.count}</span>
                )}
                {selected && (
                  <motion.span
                    layoutId={layoutGroupId}
                    className="kr-tab-underline-bar"
                    transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                  />
                )}
              </>
            ) : (
              <>
                {selected && (
                  <motion.span
                    layoutId={layoutGroupId}
                    className="kr-tab-indicator"
                    transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                  />
                )}
                <span className="kr-tab-label">
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="kr-caption kr-mono">{item.count}</span>
                  )}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
