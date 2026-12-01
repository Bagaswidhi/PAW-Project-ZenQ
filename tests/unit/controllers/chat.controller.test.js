// Unit test controller chat. Service Gemini di-mock SEBELUM controller di-require,
// karena controller mengambil fungsi askGemini saat file dimuat.
const geminiService = require('../../../services/gemini.service');
const askGeminiMock = vi.spyOn(geminiService, 'askGemini');
const { chat } = require('../../../controllers/chat.controller');
const { createReq, createRes } = require('../../fixtures/httpMocks');

describe('controllers/chat.controller', () => {
  beforeEach(() => {
    askGeminiMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('200 dan mengembalikan reply, products, isUnrecognized', async () => {
    askGeminiMock.mockResolvedValue({ reply: 'Ini rekomendasinya', products: [{ id: 1 }] });
    const req = createReq({ body: { message: 'laptop kuliah', history: [] } });
    const res = createRes();

    await chat(req, res);

    expect(askGeminiMock).toHaveBeenCalledWith('laptop kuliah', []);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { reply: 'Ini rekomendasinya', products: [{ id: 1 }], isUnrecognized: false }
    });
  });

  it('products default [] jika service tidak mengirim products', async () => {
    askGeminiMock.mockResolvedValue({ reply: 'Halo', isUnrecognized: true });
    const res = createRes();

    await chat(createReq({ body: { message: 'hai' } }), res);

    expect(res.json.mock.calls[0][0].data).toEqual({ reply: 'Halo', products: [], isUnrecognized: true });
  });

  it('429 jika kuota Gemini habis', async () => {
    askGeminiMock.mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED'));
    const res = createRes();

    await chat(createReq({ body: { message: 'hai' } }), res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json.mock.calls[0][0].success).toBe(false);
  });

  it('502 untuk error Gemini lainnya', async () => {
    askGeminiMock.mockRejectedValue(new Error('network error'));
    const res = createRes();

    await chat(createReq({ body: { message: 'hai' } }), res);

    expect(res.status).toHaveBeenCalledWith(502);
  });
});
