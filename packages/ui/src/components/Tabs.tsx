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
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  layoutGroupId,
  ariaLabel,
}: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="kr-tabs">
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className="kr-tab"
            onClick={() => onChange(item.id)}
          >
            {selected && (
              <motion.span
                layoutId={layoutGroupId}
                className="kr-tab-indicator"
                transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
              />
            )}
            <span className="kr-tab-label">
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="kr-caption kr-mono">{item.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
