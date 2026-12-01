const { EventEmitter } = require('events');
const loggerMiddleware = require('../../../middlewares/loggerMiddleware');

describe('middlewares/loggerMiddleware', () => {
  it('memanggil next() dan mencatat method, URL, status, dan durasi saat response selesai', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/api/status' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    loggerMiddleware(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(logSpy).not.toHaveBeenCalled(); // log baru muncul setelah response selesai

    res.emit('finish');

    expect(logSpy).toHaveBeenCalledOnce();
    expect(logSpy.mock.calls[0][0]).toMatch(
      /^\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\] GET \/api\/status - Status: 200 \(\d+ms\)$/
    );
    logSpy.mockRestore();
  });

  it('memakai req.url jika originalUrl tidak ada', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = new EventEmitter();
    res.statusCode = 404;

    loggerMiddleware({ method: 'DELETE', url: '/api/produk/99' }, res, vi.fn());
    res.emit('finish');

    expect(logSpy.mock.calls[0][0]).toContain('DELETE /api/produk/99 - Status: 404');
    logSpy.mockRestore();
  });
});
