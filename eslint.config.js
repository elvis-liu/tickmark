const js = require('@eslint/js');

const commonGlobals = {
  console: 'readonly',
  module: 'writable',
  require: 'readonly',
  exports: 'writable',
};

module.exports = [
  js.configs.recommended,
  {
    ignores: ['node_modules/**'],
  },
  {
    files: ['miniprogram/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        ...commonGlobals,
        wx: 'readonly',
        App: 'readonly',
        Page: 'readonly',
        getApp: 'readonly',
      },
    },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        ...commonGlobals,
        __dirname: 'readonly',
        process: 'readonly',
      },
    },
  },
];
