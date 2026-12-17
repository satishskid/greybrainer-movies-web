import app from 'vinext/server/fetch-handler';
import { storefrontOriginAllowed, storefrontResponse } from '../src/lib/storefront-origin';
import { handleEngagement } from './engagement.mjs';

const CACHEABLE_PATH_RE = /^\/($|reviews(\/[a-z0-9-]+)?$)/i;

export default {
  async fetch(request, env, context) {
    if (!storefrontOriginAllowed(request, env.PUBLIC_RELAY_TOKEN)) {
      return new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store' } });
    }

    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/audience/engagement/')) {
      const eng = await handleEngagement(request, env);
      if (eng) return storefrontResponse(request, eng);
    }
    const isGet = request.method === 'GET';
    const hasBypassQuery = url.searchParams.has('t') || url.searchParams.has('nocache');
    const isCacheable = isGet && !hasBypassQuery && CACHEABLE_PATH_RE.test(url.pathname);

    if (isCacheable && typeof caches !== 'undefined' && caches.default) {
      const rscFlag = request.headers.get('RSC') || request.headers.get('Next-Router-Prefetch') || 'html';
      const cacheKeyUrl = new URL(url.toString());
      cacheKeyUrl.searchParams.set('__gb_v', rscFlag);
      const cacheKey = new Request(cacheKeyUrl.toString(), { method: 'GET' });
      const cached = await caches.default.match(cacheKey);
      if (cached) {
        const hit = new Response(cached.body, cached);
        hit.headers.set('x-gb-edge-cache', 'HIT');
        return storefrontResponse(request, hit);
      }

      const fresh = await app.fetch(request, env, context);
      const out = storefrontResponse(request, fresh);
      if (out.status === 200) {
        out.headers.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
        out.headers.set('x-gb-edge-cache', 'MISS');
        context.waitUntil(caches.default.put(cacheKey, out.clone()));
      }
      return out;
    }

    return storefrontResponse(request, await app.fetch(request, env, context));
  },
};
