#!/usr/bin/env node
/**
 * Script Load Testing (Week 15) untuk PAW-Project-ZenQ.
 * Menggunakan fetch bawaan Node.js tanpa dependency tambahan.
 *
 * Contoh penggunaan:
 *   node scripts/load-test.js --url=http://localhost:3000 --requests=200 --concurrency=20 --timeout=5000 --endpoints=/health,/
 */

/**
 * Mem-parsing argumen CLI (`--url`, `--requests`, `--concurrency`, `--timeout`, `--endpoints`).
 * @param {string[]} argv - Array argumen dari `process.argv.slice(2)`.
 * @returns {{ url: string, requests: number, concurrency: number, timeout: number, endpoints: string[] }} Konfigurasi load test.
 */
const parseArgs = (argv) => {
  const config = {
    url: 'http://localhost:3000',
    requests: 200,
    concurrency: 20,
    timeout: 5000,
    endpoints: ['/health', '/']
  };

  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const eqIdx = arg.indexOf('=');
    const key = eqIdx === -1 ? arg.slice(2) : arg.slice(2, eqIdx);
    const value = eqIdx === -1 ? '' : arg.slice(eqIdx + 1);

    if (key === 'url' && value) config.url = value.replace(/\/+$/, '');
    if (key === 'requests' && Number(value) > 0) config.requests = Number(value);
    if (key === 'concurrency' && Number(value) > 0) config.concurrency = Number(value);
    if (key === 'timeout' && Number(value) > 0) config.timeout = Number(value);
    if (key === 'endpoints' && value) {
      config.endpoints = value
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean)
        .map((e) => (e.startsWith('/') ? e : `/${e}`));
    }
  }

  return config;
};

/**
 * Menghitung nilai persentil dari array latensi yang sudah diurutkan.
 * @param {number[]} sorted - Array durasi (ms) terurut menaik.
 * @param {number} p - Persentil target (mis. 50, 95, 99).
 * @returns {number} Nilai persentil yang dibulatkan 2 desimal.
 */
const percentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return Number(sorted[Math.max(0, Math.min(sorted.length - 1, idx))].toFixed(2));
};

/**
 * Menjalankan pengujian beban HTTP pada satu endpoint dengan concurrency tertentu.
 * @param {string} baseUrl - Base URL server target (tanpa trailing slash).
 * @param {string} endpoint - Path endpoint yang diuji (diawali `/`).
 * @param {number} totalRequests - Jumlah total request yang dikirim.
 * @param {number} concurrency - Jumlah worker paralel maksimum.
 * @param {number} timeoutMs - Batas waktu per request dalam milidetik.
 * @returns {Promise<Object>} Ringkasan hasil pengujian (p50, p95, p99, RPS, statusCounts, timeouts, networkErrors).
 */
const runEndpointTest = async (baseUrl, endpoint, totalRequests, concurrency, timeoutMs) => {
  const targetUrl = `${baseUrl}${endpoint}`;
  const latencies = [];
  const statusCounts = {};
  let timeouts = 0;
  let networkErrors = 0;
  let completed = 0;
  let nextIndex = 0;

  const startedAt = process.hrtime.bigint();

  const worker = async () => {
    while (true) {
      const current = nextIndex++;
      if (current >= totalRequests) break;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const reqStart = process.hrtime.bigint();

      try {
        const res = await fetch(targetUrl, { signal: controller.signal });
        // Konsumsi body agar koneksi keep-alive dapat digunakan kembali
        await res.arrayBuffer();
        const elapsedMs = Number(process.hrtime.bigint() - reqStart) / 1e6;
        latencies.push(elapsedMs);
        statusCounts[res.status] = (statusCounts[res.status] || 0) + 1;
      } catch (err) {
        if (err && err.name === 'AbortError') {
          timeouts += 1;
        } else {
          networkErrors += 1;
        }
      } finally {
        clearTimeout(timer);
        completed += 1;
      }
    }
  };

  const workerCount = Math.min(concurrency, totalRequests);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const totalTimeSec = Math.max(Number(process.hrtime.bigint() - startedAt) / 1e9, 0.0001);
  const sorted = [...latencies].sort((a, b) => a - b);

  return {
    endpoint,
    completed,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    rps: Number((completed / totalTimeSec).toFixed(2)),
    statusCounts,
    timeouts,
    networkErrors
  };
};

/**
 * Memformat hitungan status HTTP, timeout, dan network error menjadi string ringkas.
 * @param {Object<string, number>} statusCounts - Peta kode status HTTP ke jumlah kemunculan.
 * @param {number} timeouts - Jumlah request timeout.
 * @param {number} networkErrors - Jumlah kegagalan koneksi jaringan.
 * @returns {string} Ringkasan status untuk kolom tabel hasil.
 */
const formatStatusSummary = (statusCounts, timeouts, networkErrors) => {
  const parts = Object.entries(statusCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([code, count]) => `${code}: ${count}`);
  if (timeouts > 0) parts.push(`timeout: ${timeouts}`);
  if (networkErrors > 0) parts.push(`network_err: ${networkErrors}`);
  return parts.length > 0 ? parts.join(', ') : '-';
};

const main = async () => {
  const config = parseArgs(process.argv.slice(2));
  console.log(`Target URL   : ${config.url}`);
  console.log(`Requests     : ${config.requests} per endpoint`);
  console.log(`Concurrency  : ${config.concurrency}`);
  console.log(`Timeout      : ${config.timeout} ms`);
  console.log(`Endpoints    : ${config.endpoints.join(', ')}\n`);

  const results = [];
  let total2xx = 0;
  let total4xx = 0;
  let total5xx = 0;
  let totalTimeout = 0;
  let totalNetErr = 0;

  for (const endpoint of config.endpoints) {
    const r = await runEndpointTest(
      config.url,
      endpoint,
      config.requests,
      config.concurrency,
      config.timeout
    );
    results.push(r);

    for (const [codeStr, count] of Object.entries(r.statusCounts)) {
      const code = Number(codeStr);
      if (code >= 200 && code < 300) total2xx += count;
      else if (code >= 400 && code < 500) total4xx += count;
      else if (code >= 500) total5xx += count;
    }
    totalTimeout += r.timeouts;
    totalNetErr += r.networkErrors;
  }

  console.log('### Hasil Load Testing\n');
  console.log('| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |');
  console.log('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const r of results) {
    console.log(
      `| ${r.endpoint} | ${r.p50} ms | ${r.p95} ms | ${r.p99} ms | ${r.rps} | ${formatStatusSummary(r.statusCounts, r.timeouts, r.networkErrors)} |`
    );
  }

  console.log('\n### Rekapitulasi Status\n');
  console.log('| Status | Jumlah | Keterangan |');
  console.log('| :--- | :--- | :--- |');
  console.log(`| 2xx OK | ${total2xx} | Request berhasil. |`);
  console.log(`| 4xx | ${total4xx} | Client error. |`);
  console.log(`| 5xx | ${total5xx} | Server error. |`);
  console.log(`| Timeout | ${totalTimeout} | Request melewati batas waktu (${config.timeout} ms). |`);
  console.log(`| Network Error | ${totalNetErr} | Gagal terhubung ke server. |`);
};

main().catch((err) => {
  console.error('Load test gagal dijalankan:', err.message);
  process.exit(1);
});
