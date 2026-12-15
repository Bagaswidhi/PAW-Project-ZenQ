// Teruskan data user yang sedang login ke seluruh template EJS
const attachUserToViews = (req, res, next) => {
  res.locals.currentUser = (req.session && req.session.user) || null;
  next();
};

// Proteksi khusus rute CRUD Admin
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(403).redirect('/login?error=Akses+ditolak.+Silakan+login+sebagai+Admin.');
};

module.exports = { attachUserToViews, requireAdmin };