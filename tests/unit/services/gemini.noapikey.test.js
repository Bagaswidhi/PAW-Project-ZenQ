// Jika GEMINI_API_KEY kosong, service harus menolak sebelum memanggil Gemini.
const { askGemini } = require('../../../services/gemini.service');

describe('services/gemini.service tanpa API key', () => {
  it('melempar error "GEMINI_API_KEY belum dikonfigurasi"', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(askGemini('halo')).rejects.toThrow('GEMINI_API_KEY belum dikonfigurasi');
  });
});
