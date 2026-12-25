import { describe, expect, it } from 'vitest';
import {
  MAX_FAILURES_PER_ACCOUNT,
  MAX_FAILURES_PER_ADDRESS,
  clearLoginFailures,
  clientAddress,
  loginRetryAfter,
  recordLoginFailure,
} from '@/lib/auth/login-limiter';

const NOW = 1_000_000;
const fail = (address: string, email: string, times: number) => {
  for (let i = 0; i < times; i++) recordLoginFailure(address, email, NOW);
};

describe('Login limiter', () => {
  it('blocks an account after repeated failures and frees it after the window', () => {
    fail('a', 'One@Example.test', MAX_FAILURES_PER_ACCOUNT - 1);
    expect(loginRetryAfter('a', 'one@example.test', NOW)).toBe(0);
    fail('a', 'one@example.test', 1);
    expect(loginRetryAfter('a', 'one@example.test', NOW)).toBe(900);
    expect(loginRetryAfter('a', 'other@example.test', NOW)).toBe(0);
    expect(loginRetryAfter('b', 'one@example.test', NOW)).toBe(0);
    expect(loginRetryAfter('a', 'one@example.test', NOW + 900_000)).toBe(0);
  });

  it('starts again after a correct password', () => {
    fail('c', 'two@example.test', MAX_FAILURES_PER_ACCOUNT - 1);
    clearLoginFailures('c', 'two@example.test');
    fail('c', 'two@example.test', 1);
    expect(loginRetryAfter('c', 'two@example.test', NOW)).toBe(0);
  });

  it('blocks an address that tries many accounts', () => {
    for (let i = 0; i < MAX_FAILURES_PER_ADDRESS; i++) fail('d', `user${i}@example.test`, 1);
    expect(loginRetryAfter('d', 'new@example.test', NOW)).toBeGreaterThan(0);
  });

  it('uses the address added by the closest proxy', () => {
    expect(clientAddress(new Headers({ 'x-forwarded-for': '1.1.1.1, 10.0.0.7' }))).toBe('10.0.0.7');
    expect(clientAddress(new Headers())).toBe('unknown');
  });
});
