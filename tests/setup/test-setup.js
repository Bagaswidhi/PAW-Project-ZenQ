// Dijalankan sebelum setiap file test.
// Pastikan test TIDAK memakai database asli maupun API key Gemini asli.
process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = '';
process.env.GEMINI_FALLBACK_MODELS = '';

// Senyapkan peringatan 'GEMINI_API_KEY belum diisi' agar output test bersih
vi.spyOn(console, 'warn').mockImplementation(() => {});
