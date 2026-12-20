// Lightweight in-memory TTL cache for read-heavy public endpoints.
const store = new Map();

const getCache = (key) => {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
};

const setCache = (key, value, ttlMs = 30000) => {
  if (store.size > 300) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
};

const invalidateCache = (prefix = "") => {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
};

module.exports = { getCache, setCache, invalidateCache };
