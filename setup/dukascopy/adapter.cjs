/* Use upstream transport/decoding. Only timestamps present in raw data are observations. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const d = require('dukascopy-node');
const upstreamVersion = require('./package.json').dependencies['dukascopy-node'];

function rawTimes(raw) {
  if (!Array.isArray(raw.times) || !Number.isFinite(raw.timestamp) || !(raw.shift > 0))
    throw new Error('Invalid upstream candle timestamps');
  let stamp = raw.timestamp;
  return raw.times.map(delta => {
    if (!Number.isInteger(delta) || delta < 0) throw new Error('Invalid upstream time delta');
    stamp += delta * raw.shift;
    return stamp;
  });
}

async function download(request) {
  if (request.action === 'quote') {
    if (!d.instrumentMetaData[request.instrument]) throw new Error('Unsupported quote identity');
    const rows = await d.getRealTimeRates({instrument: request.instrument, timeframe: 'tick', last: 1,
      format: 'json', wafMode: 'auto', wafTimeoutMs: 5000,
      wafTokenCachePath: path.join(path.resolve(request.root), 'waf-token.json')});
    if (!rows.length) throw new Error('No current Dukascopy quote');
    return rows.at(-1);
  }
  if (!['h1', 'd1'].includes(request.timeframe) || !d.instrumentMetaData[request.instrument])
    throw new Error('Unsupported historical candle identity');
  const root = path.resolve(request.root);
  fs.mkdirSync(path.join(root, 'raw'), {recursive: true, mode: 0o700});
  const config = d.validateConfigNode({instrument: request.instrument,
    dates: {from: new Date(request.from), to: new Date(request.to)},
    timeframe: request.timeframe, priceType: 'bid', utcOffset: 0, format: 'json',
    volumes: true, volumeUnits: 'units', ignoreFlats: false,
    batchSize: 1, requestIntervalMs: 1000, pauseBetweenBatchesMs: 1000,
    retryCount: 1, pauseBetweenRetriesMs: 1000, rateLimitRetryCount: 1, wafMode: 'auto', wafTimeoutMs: 60000,
    wafTokenCache: true, wafTokenCachePath: path.join(root, 'waf-token.json'),
    useCache: true, cacheFolderPath: path.join(root, 'upstream-cache')});
  if (!config.isValid) throw new Error('Invalid historical request');
  const input = config.input;
  const [startDate, endDate] = d.normaliseDates({instrument: input.instrument,
    startDate: input.dates.from, endDate: input.dates.to,
    timeframe: input.timeframe, utcOffset: 0});
  const urls = d.generateUrls({instrument: input.instrument, timeframe: input.timeframe,
    priceType: 'bid', startDate, endDate});
  const observations = new Map();
  const artifacts = [];
  const fetcher = new d.BufferFetcher({...input,
    cacheManager: new d.CacheManager({cacheFolderPath: input.cacheFolderPath}),
    onItemFetch(url, buffer, cached) {
      const raw = JSON.parse(buffer.toString('utf8'));
      const hash = crypto.createHash('sha256').update(buffer).digest('hex');
      const target = path.join(root, 'raw', `${hash}.json.gz`);
      try { fs.writeFileSync(target, zlib.gzipSync(buffer), {flag: 'wx', mode: 0o600}); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
      const fetchedAt = cached
        ? fs.statSync(path.join(input.cacheFolderPath,
            encodeURIComponent(url.replace(d.URL_ROOT + '/', '')) + '.json')).mtime.toISOString()
        : new Date().toISOString();
      artifacts.push({hash, url, fetched_at: fetchedAt, cached});
      for (const stamp of rawTimes(raw)) observations.set(stamp, hash);
    }});
  const buffers = await fetcher.fetch(urls);
  const processed = d.processData({instrument: input.instrument,
    requestedTimeframe: input.timeframe, bufferObjects: buffers, priceType: 'bid',
    volumes: true, volumeUnits: 'units', ignoreFlats: false});
  const within = processed.filter(row => row[0] >= +startDate && row[0] < +endDate);
  const retained = within.filter(row => observations.has(row[0]));
  const rows = d.formatOutput({processedData: retained, format: 'json', timeframe: input.timeframe})
    .map(row => ({...row, raw_hash: observations.get(row.timestamp)}));
  return {symbol: request.instrument, interval: request.timeframe, price_basis: 'bid',
    adapter_version: `dukascopy-node-${upstreamVersion}-observed-v1`,
    generated_flat_rows_excluded: within.length - retained.length, artifacts, rows};
}

if (require.main === module) {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => { input += chunk; });
  process.stdin.on('end', async () => {
    try { process.stdout.write(JSON.stringify(await download(JSON.parse(input)))); }
    catch (error) {
      process.stderr.write(JSON.stringify({name: error.name, code: error.code, message: error.message}) + '\n');
      process.exitCode = 1;
    }
  });
}
module.exports = {download, rawTimes};
