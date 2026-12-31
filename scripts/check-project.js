const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MINIPROGRAM_ROOT = path.join(ROOT, 'miniprogram');

const errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

function readJson(relativePath) {
  const filePath = path.join(ROOT, relativePath);
  if (!fs.existsSync(filePath)) {
    errors.push(`missing ${relativePath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    errors.push(`invalid JSON in ${relativePath}: ${err.message}`);
    return null;
  }
}

const requiredFiles = [
  'miniprogram/app.js',
  'miniprogram/app.json',
  'miniprogram/app.wxss',
  'miniprogram/sitemap.json',
  'miniprogram/domain/record.js',
  'miniprogram/storage/records-repo.js',
];

requiredFiles.forEach((file) => {
  check(fs.existsSync(path.join(ROOT, file)), `missing ${file}`);
});

const projectConfig = readJson('project.config.json');
if (projectConfig) {
  check(
    projectConfig.miniprogramRoot === 'miniprogram/',
    'project.config.json miniprogramRoot must be "miniprogram/"',
  );
}

const appJson = readJson('miniprogram/app.json');
if (appJson) {
  check(
    Array.isArray(appJson.pages) && appJson.pages.length > 0,
    'miniprogram/app.json must declare at least one page',
  );
  if (Array.isArray(appJson.pages)) {
    appJson.pages.forEach((page) => {
      const pageBase = path.join(MINIPROGRAM_ROOT, page);
      ['.js', '.json', '.wxml', '.wxss'].forEach((ext) => {
        const relativePath = `miniprogram/${page}${ext}`;
        check(fs.existsSync(`${pageBase}${ext}`), `missing page file ${relativePath}`);
      });
      readJson(`miniprogram/${page}.json`);
    });
  }
}

readJson('miniprogram/sitemap.json');

if (errors.length > 0) {
  console.error('check-project FAILED:');
  errors.forEach((message) => console.error(`  - ${message}`));
  process.exit(1);
}

console.log('check-project passed: miniprogram structure is complete');
