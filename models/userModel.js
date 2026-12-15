const pool = require('../config/db');

class UserModel {
  static async initTable() {
    const createQuery = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(100) NOT NULL,
        nama VARCHAR(100) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'user'
      );
    `;
    await pool.query(createQuery);

    const seedQuery = `
      INSERT INTO users (username, password, nama, role)
      VALUES
        ('admin', 'admin123', 'Admin ZenQ Store', 'admin'),
        ('pelanggan', 'user123', 'Basna (Pelanggan)', 'user')
      ON CONFLICT (username) DO NOTHING;
    `;
    await pool.query(seedQuery);
  }

  static async findByUsername(username) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
      [username]
    );
    return rows[0];
  }
}

module.exports = UserModel;