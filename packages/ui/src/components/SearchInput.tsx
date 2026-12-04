import React from 'react';
import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
}: SearchInputProps) {
  return (
    <div className="kr-input-wrap">
      <Search size={14} className="kr-input-icon" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="kr-input kr-input-with-icon"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="kr-btn kr-btn-ghost"
          style={{
            position: 'absolute',
            right: 4,
            width: 24,
            height: 24,
            padding: 0,
          }}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
