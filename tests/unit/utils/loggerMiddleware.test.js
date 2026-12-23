const { EventEmitter } = require('events');
const loggerMiddleware = require('../../../middlewares/loggerMiddleware');

describe('middlewares/loggerMiddleware', () => {
  beforeEach(() => {
    loggerMiddleware.resetMetrics();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('membuat X-Request-Id, memanggil next(), dan mencatat log JSON saat response selesai', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/api/status?foo=bar', headers: {} };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn();
    const next = vi.fn();

    loggerMiddleware(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.requestId).toMatch(/^req-[a-f0-9]{12}$/);
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', req.requestId);
    expect(logSpy).not.toHaveBeenCalled();

    res.emit('finish');

    expect(logSpy).toHaveBeenCalledOnce();
    const parsed = JSON.parse(logSpy.mock.calls[0][0]);
    expect(parsed.request_id).toBe(req.requestId);
    expect(parsed.method).toBe('GET');
    expect(parsed.path).toBe('/api/status');
    expect(parsed.status).toBe(200);
    expect(typeof parsed.response_time_ms).toBe('number');
    expect(parsed.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('menggunakan X-Request-Id valid dari header dan mencatat metrik dengan benar', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = {
      method: 'DELETE',
      url: '/api/produk/99?confirm=true',
      headers: { 'x-request-id': 'trace-abc_123.45' }
    };
    const res = new EventEmitter();
    res.statusCode = 500;
    res.setHeader = vi.fn();

    loggerMiddleware(req, res, vi.fn());
    res.emit('finish');

    const parsed = JSON.parse(logSpy.mock.calls[0][0]);
    expect(parsed.request_id).toBe('trace-abc_123.45');
    expect(parsed.path).toBe('/api/produk/99');
    expect(parsed.status).toBe(500);

    const summary = loggerMiddleware.getMetricsSummary();
    expect(summary.total_requests).toBe(1);
    expect(summary.error_5xx).toBe(1);
    expect(summary.status_counts[500]).toBe(1);
    expect(summary.latency_ms.sample_size).toBe(1);
    expect(summary.memory_mb).toHaveProperty('rss');
    expect(summary.memory_mb).toHaveProperty('heap_used');
    expect(summary.memory_mb).toHaveProperty('heap_total');
  });

  it('menolak X-Request-Id tidak aman dan membuat ID baru', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = {
      method: 'GET',
      url: '/health',
      headers: { 'x-request-id': 'bad id with spaces<script>' }
    };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn();

    loggerMiddleware(req, res, vi.fn());
    expect(req.requestId).toMatch(/^req-[a-f0-9]{12}$/);
  });
});
