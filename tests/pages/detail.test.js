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

const DETAIL_PAGE = path.resolve(__dirname, '../../miniprogram/pages/detail/index.js');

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

function openDetailPage(wxStub) {
  const config = loadPage(DETAIL_PAGE, wxStub);
  return createPageInstance(config);
}

after(() => {
  resetGlobals();
});

describe('详情页', () => {
  test('按 id 展示记录的四项字段与测量时间', () => {
    const measuredAt = new Date(2026, 11, 31, 9, 30).getTime();
    const record = makeRecord({
      id: 'rec-1',
      systolic: 120,
      diastolic: 80,
      heartRate: 72,
      measuredAt,
    });
    const wxStub = createWxStub(storageWith([record]));
    const page = openDetailPage(wxStub);

    page.onLoad({ id: encodeURIComponent('rec-1') });

    assert.equal(page.data.found, true);
    assert.equal(page.data.record.systolic, 120);
    assert.equal(page.data.record.diastolic, 80);
    assert.equal(page.data.record.heartRate, 72);
    assert.equal(page.data.record.measuredAtText, formatMeasuredAt(measuredAt));
  });

  test('有备注时展示备注内容', () => {
    const wxStub = createWxStub(storageWith([
      makeRecord({ id: 'rec-1', note: '晨起测量' }),
    ]));
    const page = openDetailPage(wxStub);

    page.onLoad({ id: 'rec-1' });

    assert.equal(page.data.record.hasNote, true);
    assert.equal(page.data.record.note, '晨起测量');
  });

  test('备注为空时不展示备注区块', () => {
    const wxStub = createWxStub(storageWith([
      makeRecord({ id: 'rec-1', note: '' }),
    ]));
    const page = openDetailPage(wxStub);

    page.onLoad({ id: 'rec-1' });

    assert.equal(page.data.record.hasNote, false);
    assert.equal(page.data.record.note, '');
  });

  test('id 缺失或记录不存在时展示不存在状态', () => {
    const wxStub = createWxStub(storageWith([makeRecord({ id: 'rec-1' })]));
    const missingIdPage = openDetailPage(wxStub);
    missingIdPage.onLoad({});
    assert.equal(missingIdPage.data.found, false);
    assert.equal(missingIdPage.data.record, null);

    const unknownIdPage = openDetailPage(wxStub);
    unknownIdPage.onLoad({ id: 'not-exist' });
    assert.equal(unknownIdPage.data.found, false);
    assert.equal(unknownIdPage.data.record, null);
  });

  test('点击删除弹出二次确认框，取消后记录保留且不返回', () => {
    const wxStub = createWxStub(storageWith([makeRecord({ id: 'rec-1' })]), {
      modalConfirm: false,
    });
    const page = openDetailPage(wxStub);
    page.onLoad({ id: 'rec-1' });

    page.onTapDelete();

    assert.equal(wxStub.calls.showModal.length, 1);
    assert.equal(wxStub.calls.showModal[0].title, '删除记录');
    assert.equal(wxStub.calls.showModal[0].content, '删除后无法恢复，确认删除吗？');
    assert.equal(wxStub.calls.navigateBack.length, 0);
    assert.equal(wxStub.store.get(STORAGE_KEY).records.length, 1);
  });

  test('确认删除后移除记录并返回列表', () => {
    const wxStub = createWxStub(
      storageWith([
        makeRecord({ id: 'rec-1' }),
        makeRecord({ id: 'rec-2' }),
      ]),
      { modalConfirm: true },
    );
    const page = openDetailPage(wxStub);
    page.onLoad({ id: 'rec-1' });

    page.onTapDelete();

    assert.equal(wxStub.calls.showModal.length, 1);
    assert.equal(wxStub.calls.navigateBack.length, 1);
    assert.deepEqual(
      wxStub.store.get(STORAGE_KEY).records.map((record) => record.id),
      ['rec-2'],
    );
  });

  test('删除写入失败时提示删除失败、不返回且记录保留', () => {
    const wxStub = createWxStub(storageWith([makeRecord({ id: 'rec-1' })]), {
      modalConfirm: true,
    });
    wxStub.setStorageSync = () => {
      throw new Error('quota exceeded');
    };
    const page = openDetailPage(wxStub);
    page.onLoad({ id: 'rec-1' });

    page.onTapDelete();

    assert.equal(wxStub.calls.navigateBack.length, 0);
    assert.equal(wxStub.calls.showToast.length, 1);
    assert.equal(wxStub.calls.showToast[0].title, '删除失败，请重试');
    assert.equal(wxStub.store.get(STORAGE_KEY).records.length, 1);
  });

  test('记录不存在时点击删除不弹确认框', () => {
    const wxStub = createWxStub(storageWith([makeRecord({ id: 'rec-1' })]));
    const page = openDetailPage(wxStub);
    page.onLoad({ id: 'not-exist' });

    page.onTapDelete();

    assert.equal(wxStub.calls.showModal.length, 0);
    assert.equal(wxStub.calls.navigateBack.length, 0);
  });
});
