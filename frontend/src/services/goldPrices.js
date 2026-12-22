import api from './api';

// Share the latest market response across all pages and widgets.
// A short in-memory TTL avoids duplicate polling and simultaneous requests.
const CACHE_TTL_MS = 55000;
let cachedData = null;
let cachedAt = 0;
let inFlightRequest = null;

export function getGoldPrices({ force = false } = {}) {
  if (!force && cachedData && Date.now() - cachedAt < CACHE_TTL_MS) {
    return Promise.resolve(cachedData);
  }

  if (inFlightRequest) return inFlightRequest;

  inFlightRequest = api
    .get('/blog/proxy-prices/')
    .then(({ data }) => {
      cachedData = data;
      cachedAt = Date.now();
      return data;
    })
    .finally(() => {
      inFlightRequest = null;
    });

  return inFlightRequest;
}
