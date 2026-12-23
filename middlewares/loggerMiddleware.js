const crypto = require('crypto');

const MAX_SAMPLES = 1000;
const REQUEST_ID_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;

const metricsState = {
  totalRequests: 0,
  error5xx: 0,
  statusCounts: {},
  latencies: []
};

const getValidRequestId = (req) => {
  const headerVal =
    (typeof req.get === 'function' && req.get('x-request-id')) ||
    (req.headers && (req.headers['x-request-id'] || req.headers['X-Request-Id']));

  if (typeof headerVal === 'string' && REQUEST_ID_REGEX.test(headerVal.trim())) {
    return headerVal.trim();
  }
  return `req-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
};

const stripQueryString = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const qIndex = rawUrl.indexOf('?');
  return qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex);
};

const calculatePercentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  const clamped = Math.max(0, Math.min(sorted.length - 1, idx));
  return Number(sorted[clamped].toFixed(2));
};

const roundMb = (bytes) => Number((bytes / (1024 * 1024)).toFixed(2));

/**
 * Mencatat metrik performa in-memory dan mencetak log request terstruktur (JSON).
 * Menyisipkan dan memvalidasi header X-Request-Id untuk penelusuran request.
 * @param {import('express').Request} req - Objek HTTP request.
 * @param {import('express').Response} res - Objek HTTP response.
 * @param {import('express').NextFunction} next - Fungsi middleware berikutnya.
 */
const loggerMiddleware = (req, res, next) => {
  const requestId = getValidRequestId(req);
  req.requestId = requestId;

  if (typeof res.setHeader === 'function') {
    res.setHeader('X-Request-Id', requestId);
  }

  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const roundedDuration = Number(durationMs.toFixed(2));
    const statusCode = res.statusCode;
    const path = stripQueryString(req.originalUrl || req.url);

    metricsState.totalRequests += 1;
    metricsState.statusCounts[statusCode] = (metricsState.statusCounts[statusCode] || 0) + 1;
    if (statusCode >= 500) {
      metricsState.error5xx += 1;
    }

    if (metricsState.latencies.length >= MAX_SAMPLES) {
      metricsState.latencies.shift();
    }
    metricsState.latencies.push(roundedDuration);

    const logEntry = {
      timestamp: new Date().toISOString(),
      request_id: requestId,
      method: req.method,
      path,
      status: statusCode,
      response_time_ms: roundedDuration
    };

    console.log(JSON.stringify(logEntry));
  });

  next();
};

/**
 * Mengembalikan ringkasan metrik performa aplikasi saat ini.
 * @returns {Object} Ringkasan request, status HTTP, latensi (p50/p95/p99), dan memori.
 */
const getMetricsSummary = () => {
  const sorted = [...metricsState.latencies].sort((a, b) => a - b);
  const mem = process.memoryUsage();

  return {
    total_requests: metricsState.totalRequests,
    error_5xx: metricsState.error5xx,
    status_counts: { ...metricsState.statusCounts },
    latency_ms: {
      p50: calculatePercentile(sorted, 50),
      p95: calculatePercentile(sorted, 95),
      p99: calculatePercentile(sorted, 99),
      sample_size: sorted.length
    },
    memory_mb: {
      rss: roundMb(mem.rss),
      heap_used: roundMb(mem.heapUsed),
      heap_total: roundMb(mem.heapTotal)
    }
  };
};

const resetMetrics = () => {
  metricsState.totalRequests = 0;
  metricsState.error5xx = 0;
  metricsState.statusCounts = {};
  metricsState.latencies = [];
};

loggerMiddleware.getMetricsSummary = getMetricsSummary;
loggerMiddleware.resetMetrics = resetMetrics;

module.exports = loggerMiddleware;
