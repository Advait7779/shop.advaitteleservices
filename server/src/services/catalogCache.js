const entries = new Map();
const maxEntries = 128;
const ttlMs = 15_000;

function readCatalog(key, load) {
  if (key.length > 250) return load();
  const current = entries.get(key);
  if (current && current.expiresAt > Date.now()) return current.result;
  entries.delete(key);
  if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);

  const entry = { expiresAt: Infinity };
  entry.result = Promise.resolve().then(load).then((result) => {
    entry.expiresAt = Date.now() + ttlMs;
    if (result === null && entries.get(key) === entry) entries.delete(key);
    return result;
  }).catch((error) => {
    if (entries.get(key) === entry) entries.delete(key);
    throw error;
  });
  entries.set(key, entry);
  return entry.result;
}

function invalidateCatalog() {
  entries.clear();
}

module.exports = { readCatalog, invalidateCatalog };
