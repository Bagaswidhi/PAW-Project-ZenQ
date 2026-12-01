const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup/test-setup.js'],
    // Tiap file test berjalan di proses terpisah agar mock tidak saling bocor
    pool: 'forks',
    coverage: {
      provider: 'v8',
      reporter: [['text', { skipFull: false }], 'html'],
      reportsDirectory: './coverage',
      include: [
        'app.js',
        'controllers/**/*.js',
        'middlewares/**/*.js',
        'models/**/*.js',
        'routes/**/*.js',
        'services/**/*.js',
        'utils/**/*.js'
      ],
      exclude: [
        'tests/**',
        'node_modules/**',
        // File lama yang tidak dipakai oleh routes mana pun
        'controllers/chatController.js',
        'middlewares/uploadMiddleware.js'
      ]
    }
  }
});
