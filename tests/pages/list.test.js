const path = require('path');
const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');

const { STORAGE_KEY, STORAGE_VERSION } = require('../../miniprogram/storage/records-repo.js');
const { formatMeasuredAt } = require('../../miniprogram/domain/record.js');
const {
  createWxStub,
  loadPage,
  createPageInstance,
  resetGlobals,
} = require('./page-harness.js');

const LIST_PAGE = path.resolve(__dirname, '../../miniprogram/pages/list/index.js');

function makeRecord(overrides) {
  return {
    id: 'rec-1',
    systolic: 120,
    diastolic: 80,
    heartRate: 72,
    measuredAt: new Date(2026, 11, 31, 9, 30).getTime(),
    note: '',
    createdAt: 1,
    ...overrides,
  };
}

function storageWith(records) {
  return {
    [STORAGE_KEY]: { version: STORAGE_VERSION, records },
  };
}

function openListPage(wxStub) {
  const config = loadPage(LIST_PAGE, wxStub);
  return createPageInstance(config);
}

after(() => {
  resetGlobals();
});

describe('列表页', () => {
  test('无记录时 onShow 展示空状态', () => {
    const wxStub = createWxStub();
    const page = openListPage(wxStub);

    page.onShow();

    assert.equal(page.data.isEmpty, true);
    assert.deepEqual(page.data.records, []);
  });

  test('有记录时 onShow 按测量时间倒序展示', () => {
    const wxStub = createWxStub(storageWith([
      makeRecord({ id: 'old', measuredAt: 1000, systolic: 110, diastolic: 70 }),
      makeRecord({ id: 'new', measuredAt: 3000, systolic: 130, diastolic: 85 }),
      makeRecord({ id: 'mid', measuredAt: 2000, systolic: 120, diastolic: 80 }),
    ]));
    const page = openListPage(wxStub);

    page.onShow();

    assert.equal(page.data.isEmpty, false);
    assert.deepEqual(
      page.data.records.map((item) => item.id),
      ['new', 'mid', 'old'],
    );
  });

  test('列表项展示收缩压、舒张压、心率与测量时间', () => {
    const measuredAt = new Date(2026, 11, 31, 9, 30).getTime();
    const wxStub = createWxStub(storageWith([
      makeRecord({
        id: 'rec-1',
        systolic: 120,
        diastolic: 80,
        heartRate: 72,
        measuredAt,
      }),
    ]));
    const page = openListPage(wxStub);

    page.onShow();

    assert.equal(page.data.records.length, 1);
    assert.equal(
      page.data.records[0].summary,
      `120/80 mmHg · 72 次/分 · ${formatMeasuredAt(measuredAt)}`,
    );
  });

  test('从其他页面返回后 onShow 刷新最新记录', () => {
    const wxStub = createWxStub();
    const page = openListPage(wxStub);

    page.onShow();
    assert.equal(page.data.isEmpty, true);

    wxStub.setStorageSync(STORAGE_KEY, {
      version: STORAGE_VERSION,
      records: [makeRecord({ id: 'added' })],
    });
    page.onShow();

    assert.equal(page.data.isEmpty, false);
    assert.deepEqual(page.data.records.map((item) => item.id), ['added']);
  });

  test('点击列表项进入对应记录详情', () => {
    const wxStub = createWxStub(storageWith([makeRecord({ id: 'rec 1' })]));
    const page = openListPage(wxStub);

    page.onTapRecord({ currentTarget: { dataset: { id: 'rec 1' } } });

    assert.equal(wxStub.calls.navigateTo.length, 1);
    assert.equal(
      wxStub.calls.navigateTo[0].url,
      `/pages/detail/index?id=${encodeURIComponent('rec 1')}`,
    );
  });

  test('点击新增入口跳转新增页', () => {
    const wxStub = createWxStub();
    const page = openListPage(wxStub);

    page.onTapAdd();

    assert.equal(wxStub.calls.navigateTo.length, 1);
    assert.equal(wxStub.calls.navigateTo[0].url, '/pages/add/index');
  });
});
