import Redis from 'ioredis';

let redisClient: Redis | null = null;
let useLocalCache = true;
const localCache = new Map<string, { value: string; expiry: number }>();

export async function initRedis() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.log('⚠️ REDIS_URL not found in env. Falling back to in-memory cache.');
    useLocalCache = true;
    return;
  }

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    });
    
    redisClient.on('error', (err) => {
      // Log errors but don't crash
      useLocalCache = true;
    });

    redisClient.on('connect', () => {
      console.log('🚀 Connected to Redis successfully.');
      useLocalCache = false;
    });
  } catch (error: any) {
    console.log('⚠️ Failed to connect to Redis. Falling back to in-memory cache.');
    useLocalCache = true;
  }
}

export const cache = {
  async get(key: string): Promise<string | null> {
    if (!useLocalCache && redisClient) {
      try {
        return await redisClient.get(key);
      } catch (err) {
        // fallback to local on redis error
      }
    }
    const item = localCache.get(key);
    if (!item) return null;
    if (item.expiry !== 0 && item.expiry < Date.now()) {
      localCache.delete(key);
      return null;
    }
    return item.value;
  },

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!useLocalCache && redisClient) {
      try {
        if (ttlSeconds) {
          await redisClient.set(key, value, 'EX', ttlSeconds);
        } else {
          await redisClient.set(key, value);
        }
        return;
      } catch (err) {
        // fallback to local on redis error
      }
    }
    const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : 0;
    localCache.set(key, { value, expiry });
  },

  async del(key: string): Promise<void> {
    if (!useLocalCache && redisClient) {
      try {
        await redisClient.del(key);
        return;
      } catch (err) {
        // fallback to local on redis error
      }
    }
    localCache.delete(key);
  }
};
