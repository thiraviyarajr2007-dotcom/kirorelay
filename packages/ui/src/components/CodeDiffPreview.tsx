import React from 'react';

export interface CodeDiffPreviewProps {
  diff: string;
  ariaLabel?: string;
}

export function CodeDiffPreview({
  diff,
  ariaLabel = 'Code diff preview',
}: CodeDiffPreviewProps) {
  const lines = diff.split('\n');
  return (
    <div className="kr-diff" role="region" aria-label={ariaLabel} tabIndex={0}>
      {lines.map((line, idx) => {
        let cls = 'kr-diff-line';
        if (line.startsWith('+') && !line.startsWith('+++')) {
          cls += ' kr-diff-add';
        } else if (line.startsWith('-') && !line.startsWith('---')) {
          cls += ' kr-diff-del';
        } else if (line.startsWith('@@') || line.startsWith('---') || line.startsWith('+++')) {
          cls += ' kr-diff-hunk';
        }
        return (
          <div key={idx} className={cls}>
            {line || ' '}
          </div>
        );
      })}
    </div>
  );
}
