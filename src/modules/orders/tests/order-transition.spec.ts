import { describe, expect, it } from 'vitest';
import { canTransition } from '../policies/order-transition.policy.js';

describe('order transition policy', () => {
  it('allows the forward workflow and cancellation before delivery', () => {
    expect(canTransition('NEW', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'PACKED')).toBe(true);
    expect(canTransition('PACKED', 'DELIVERED')).toBe(true);
    expect(canTransition('NEW', 'CANCELLED')).toBe(true);
    expect(canTransition('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(canTransition('PACKED', 'CANCELLED')).toBe(true);
  });

  it('rejects skipped, reversed, and terminal transitions', () => {
    expect(canTransition('NEW', 'PACKED')).toBe(false);
    expect(canTransition('PACKED', 'CONFIRMED')).toBe(false);
    expect(canTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(canTransition('CANCELLED', 'NEW')).toBe(false);
  });
});
