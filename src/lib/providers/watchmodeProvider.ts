import type { RegionWatchAvailability, WatchProviderEntry } from '../../types/media.ts';
import { fetchWithRetry, getCached, setCached } from './cache.ts';

const WATCHMODE_BASE = 'https://api.watchmode.com/v1';

export function isWatchmodeConfigured(): boolean {
  return Boolean(process.env.WATCHMODE_API_KEY);
}

export async function fetchWatchmodeSources(
  imdbId: string | undefined,
  region = 'IN'
): Promise<RegionWatchAvailability | null> {
  const apiKey = process.env.WATCHMODE_API_KEY;
  if (!apiKey || !imdbId) return null;

  const cacheKey = `watchmode:${imdbId}:${region}`;
  const cached = getCached<RegionWatchAvailability>(cacheKey);
  if (cached) return cached;

  try {
    const searchUrl = `${WATCHMODE_BASE}/search/?apiKey=${encodeURIComponent(apiKey)}&search_field=imdb_id&search_value=${encodeURIComponent(imdbId)}`;
    const searchRes = await fetchWithRetry(searchUrl);
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as { title_results?: Array<{ id: number }> };
    const titleId = searchJson.title_results?.[0]?.id;
    if (!titleId) return null;

    const sourcesUrl = `${WATCHMODE_BASE}/title/${titleId}/sources/?apiKey=${encodeURIComponent(apiKey)}&regions=${encodeURIComponent(region)}`;
    const sourcesRes = await fetchWithRetry(sourcesUrl);
    if (!sourcesRes.ok) return null;
    const sources = (await sourcesRes.json()) as Array<any>;

    const providers: WatchProviderEntry[] = [];
    const seen = new Set<string>();
    for (const s of sources) {
      if (s.region && s.region !== region) continue;
      const key = `${s.name}-${s.type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      providers.push({
        id: String(s.source_id),
        name: s.name,
        logoUrl: '',
        availabilityType: s.type === 'sub' ? 'stream' : s.type === 'free' ? 'free' : s.type === 'rent' ? 'rent' : 'buy',
        link: s.web_url,
      });
    }

    if (providers.length === 0) return null;
    const result: RegionWatchAvailability = { region, providers };
    setCached(cacheKey, result, 1000 * 60 * 60);
    return result;
  } catch (error) {
    console.error('Watchmode lookup failed:', error);
    return null;
  }
}
