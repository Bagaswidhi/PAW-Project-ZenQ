const { getFormattedTimestamp } = require('../../../utils/dateFormatter');

describe('utils/dateFormatter - getFormattedTimestamp', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mengembalikan format "YYYY-MM-DD HH:mm:ss"', () => {
    const result = getFormattedTimestamp();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('menggunakan waktu saat ini (UTC)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T08:30:15.123Z'));
    expect(getFormattedTimestamp()).toBe('2026-12-01 08:30:15');
  });
});
