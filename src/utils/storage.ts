import { del, get, set } from 'idb-keyval';

export const storage = {
  async get<T>(key: string): Promise<T | undefined> {
    try {
      return await get<T>(key);
    } catch {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : undefined;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    try {
      await set(key, value);
    } catch {
      localStorage.setItem(key, JSON.stringify(value));
    }
  },

  async del(key: string): Promise<void> {
    try {
      await del(key);
    } catch {
      localStorage.removeItem(key);
    }
  },
};
