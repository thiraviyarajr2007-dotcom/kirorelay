import { describe, expect, it } from 'vitest';
import { formatServiceBanner } from './banner.js';

describe('formatServiceBanner', () => {
  it('formats region and version', () => {
    expect(formatServiceBanner('us-east-1', '1.0.0')).toBe('Edge Status Service (us-east-1) — v1.0.0');
  });
});
