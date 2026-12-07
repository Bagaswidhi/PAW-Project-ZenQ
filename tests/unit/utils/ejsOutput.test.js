const ejs = require('ejs');

describe('EJS output escaping', () => {
  it('auto-escape <%= ... %> outputs markup as text', () => {
    const payload = '<b>apa gitu</b>';

    expect(ejs.render('<%= input %>', { input: payload })).toBe('&lt;b&gt;apa gitu&lt;/b&gt;');
  });

  it('raw <%- ... %> outputs markup unchanged and must not be used for user input', () => {
    const payload = '<b>apa gitu</b>';

    expect(ejs.render('<%- input %>', { input: payload })).toBe(payload);
  });
});
