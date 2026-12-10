import { describe, it, expect } from 'vitest';
import { CONFIG_KEYS, DEFAULT_CONFIG, getCommercialConfig } from '../src/index.js';

describe('commercial config registry', () => {
  it('has a default entry for every key', () => {
    for (const key of Object.values(CONFIG_KEYS)) {
      expect(DEFAULT_CONFIG[key]).toBeDefined();
      expect(DEFAULT_CONFIG[key]?.status).toBe('BETA_PLACEHOLDER_UNSIGNED');
    }
  });

  it('marks every commercial-model-defining value as requiring Founder sign-off', () => {
    for (const entry of Object.values(DEFAULT_CONFIG)) {
      expect(entry.requiresFounderSignOff).toBe(true);
    }
  });

  it('getCommercialConfig returns the registered entry', () => {
    const e = getCommercialConfig(CONFIG_KEYS.FREE_TIER_SUCCESS_FEE_PCT);
    expect(e.value).toBe(15);
    expect(e.requiresLegalReview).toBe(true);
  });
});
