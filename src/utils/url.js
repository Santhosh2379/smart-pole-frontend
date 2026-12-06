/**
 * Normalizes remote media URLs (e.g., Cloudinary captures) to HTTPS.
 */
export function ensureHttpsUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') &&
    !trimmed.startsWith('http://localhost') &&
    !trimmed.startsWith('http://127.0.0.1')
  ) {
    return trimmed.replace(/^http:\/\//, 'https://');
  }
  return trimmed;
}

export function normalizeEmergency(item) {
  if (!item || typeof item !== 'object') return item;
  return {
    ...item,
    imageUrl: ensureHttpsUrl(item.imageUrl),
  };
}
