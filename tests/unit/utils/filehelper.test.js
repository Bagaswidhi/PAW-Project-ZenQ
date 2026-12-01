const fs = require('fs');
const path = require('path');
const { UPLOAD_DIR, removeImage, uploadedPath } = require('../../../utils/filehelper');

describe('utils/filehelper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('UPLOAD_DIR mengarah ke folder public/uploads', () => {
    expect(UPLOAD_DIR.endsWith(path.join('public', 'uploads'))).toBe(true);
  });

  it('uploadedPath() membuat path /uploads/<nama file> jika ada file', () => {
    expect(uploadedPath({ file: { filename: 'abc.jpg' } })).toBe('/uploads/abc.jpg');
  });

  it('uploadedPath() mengembalikan undefined jika tidak ada file', () => {
    expect(uploadedPath({})).toBeUndefined();
  });

  it('removeImage() hanya memakai nama file (mencegah path traversal)', () => {
    const unlinkSpy = vi.spyOn(fs, 'unlink').mockImplementation((file, cb) => cb());

    removeImage('/uploads/../../app.js');

    expect(unlinkSpy).toHaveBeenCalledOnce();
    expect(unlinkSpy.mock.calls[0][0]).toBe(path.join(UPLOAD_DIR, 'app.js'));
  });

  it('removeImage() tidak melakukan apa-apa jika path kosong', () => {
    const unlinkSpy = vi.spyOn(fs, 'unlink');

    removeImage(undefined);

    expect(unlinkSpy).not.toHaveBeenCalled();
  });
});
