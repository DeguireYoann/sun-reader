// In-memory cache with TTL support

interface CacheEntry<T> {
  data: T;
  cachedAt: number;
  expiresAt: number;
}

export const CACHE_KEYS = {
  SOLAR_DATA: 'solar-data',
  NOTIFICATIONS: 'notifications',
} as const;

export const CACHE_TTL = {
  SOLAR_DATA: 5 * 60 * 1000, // 5 minutes
  NOTIFICATIONS: 5 * 60 * 1000, // 5 minutes
} as const;

class InMemoryCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();

  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  set<T>(key: string, data: T, ttl: number): void {
    const now = Date.now();
    const entry: CacheEntry<T> = {
      data,
      cachedAt: now,
      expiresAt: now + ttl,
    };
    this.cache.set(key, entry as CacheEntry<unknown>);
  }

  getMetadata(key: string): { cachedAt: number; expiresAt: number } | null {
    const entry = this.cache.get(key);

    if (!entry || Date.now() > entry.expiresAt) {
      return null;
    }

    return {
      cachedAt: entry.cachedAt,
      expiresAt: entry.expiresAt,
    };
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

// Singleton instance
export const cache = new InMemoryCache();
