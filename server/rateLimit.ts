import type { NextFunction, Request, Response } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  bucketName: string;
}

interface CounterEntry {
  count: number;
  resetAt: number;
}

/**
 * Lightweight in-memory fixed-window rate limiter for Express API routes.
 * Keeps MoveSight safe from runaway retries or accidental spam without external dependencies.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const store = new Map<string, CounterEntry>();

  const prune = (now: number) => {
    if (store.size < 500) return;
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  };

  return {
    check(clientKey: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
      prune(now);
      const existing = store.get(clientKey);
      if (!existing || existing.resetAt <= now) {
        store.set(clientKey, { count: 1, resetAt: now + options.windowMs });
        return { allowed: true, remaining: Math.max(0, options.maxRequests - 1), retryAfterSec: 0 };
      }

      if (existing.count >= options.maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        };
      }

      existing.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - existing.count),
        retryAfterSec: 0,
      };
    },

    middleware(req: Request, res: Response, next: NextFunction) {
      const forwarded = typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : '';
      const clientKey = forwarded || req.ip || req.socket.remoteAddress || 'anonymous';
      const result = this.check(clientKey);

      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(result.remaining));

      if (!result.allowed) {
        res.setHeader('Retry-After', String(result.retryAfterSec));
        res.status(429).json({
          error: `Too many ${options.bucketName} requests. Please wait ${result.retryAfterSec} seconds and try again.`,
          retryAfterSeconds: result.retryAfterSec,
        });
        return;
      }

      next();
    },
  };
}
