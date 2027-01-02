const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const DOCS_YAML_PATH = path.join(ROOT, '.cortana', 'docs.yaml');

function parseCategories(text) {
  const categories = [];
  let current = null;
  for (const line of text.split('\n')) {
    const keyMatch = line.match(/^\s*-\s+key:\s*(\S+)\s*$/);
    if (keyMatch) {
      current = { key: keyMatch[1], path: null };
      categories.push(current);
      continue;
    }
    const pathMatch = line.match(/^\s+path:\s*(\S+)\s*$/);
    if (pathMatch && current && current.path === null) {
      current.path = pathMatch[1];
    }
  }
  return categories;
}

describe('docs 分类契约基线', () => {
  const categories = parseCategories(fs.readFileSync(DOCS_YAML_PATH, 'utf8'));

  test('.cortana/docs.yaml 声明了带 key 与 path 的分类', () => {
    assert.ok(categories.length > 0, 'no categories parsed from .cortana/docs.yaml');
    for (const category of categories) {
      assert.ok(category.key, `missing category key: ${JSON.stringify(category)}`);
      assert.ok(category.path, `missing category path for ${category.key}`);
    }
  });

  for (const category of categories) {
    test(`分类目录 ${category.path} 存在且为目录`, () => {
      const dirPath = path.join(ROOT, category.path);
      assert.ok(fs.existsSync(dirPath), `missing category directory: ${category.path}`);
      assert.ok(fs.statSync(dirPath).isDirectory(), `not a directory: ${category.path}`);
    });
  }

  test('docs/research 与 docs/adr 的 .gitkeep 占位文件存在', () => {
    for (const relativePath of ['docs/research/.gitkeep', 'docs/adr/.gitkeep']) {
      assert.ok(fs.existsSync(path.join(ROOT, relativePath)), `missing ${relativePath}`);
    }
  });
});
