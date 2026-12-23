'use strict';
/* covers.openlibrary.org drops connections from CI runners now and then (run 51199252984, 11 covers
 * ERR_CONNECTION_CLOSED). Such a URL is asked again with backoff: served = not broken; still no connection = a warning,
 * printed, not counted; any HTTP error status (a real 404) stays broken. Nothing else is treated this way. */
const HOST = /^https:\/\/covers\.openlibrary\.org\//;
const CLOSED = /^FAILED net::ERR_CONNECTION_CLOSED$/;
const DELAYS = [2000, 5000, 15000];

/* bad: [{kind,url,status}]; get(url) resolves to an HTTP status, or null when there is no connection. */
async function settleTransient(bad, get, delays = DELAYS, sleep = ms => new Promise(r => setTimeout(r, ms))) {
  const out = [...bad], warnings = [];
  for (const url of new Set(bad.filter(b => HOST.test(b.url) && CLOSED.test(b.status)).map(b => b.url))) {
    let status = null;
    for (const d of delays) {
      await sleep(d);
      status = await get(url);
      if (status !== null && status < 500 && status !== 429) break;
    }
    for (let i = out.length - 1; i >= 0; i--) if (out[i].url === url) out.splice(i, 1);
    if (status === null) warnings.push(`${url} (connection closed, still unreachable after ${delays.length} retries)`);
    else if (status >= 400) out.push({ kind: 'image', url, status });
  }
  return { bad: out, warnings };
}
module.exports = { settleTransient };
