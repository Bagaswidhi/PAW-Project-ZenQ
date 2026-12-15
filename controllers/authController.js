const UserModel = require('../models/userModel');

const renderLoginPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  res.render('login', {
    title: 'Login - ZenQ Store',
    error: req.query.error || null
  });
};

const handleLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).render('login', {
        title: 'Login - ZenQ Store',
        error: 'Username dan password wajib diisi.'
      });
    }

    const user = await UserModel.findByUsername(username.trim());
    if (!user || user.password !== password) {
      return res.status(401).render('login', {
        title: 'Login - ZenQ Store',
        error: 'Username atau password salah.'
      });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role
    };

    return res.redirect('/');
  } catch (error) {
    return res.status(500).render('login', {
      title: 'Login - ZenQ Store',
      error: 'Terjadi kesalahan saat memproses login: ' + error.message
    });
  }
};

const handleLogout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};

module.exports = { renderLoginPage, handleLogin, handleLogout };