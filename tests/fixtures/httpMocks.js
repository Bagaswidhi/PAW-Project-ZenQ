// Helper membuat objek req & res tiruan untuk unit test controller/middleware.
// `vi` tersedia global karena globals: true di vitest.config.js

const createReq = (overrides = {}) => ({
  params: {},
  query: {},
  body: {},
  ...overrides
});

const createRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.send = vi.fn(() => res);
  res.render = vi.fn(() => res);
  res.redirect = vi.fn(() => res);
  return res;
};

module.exports = { createReq, createRes };
