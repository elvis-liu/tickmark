const path = require('path');
const { test, describe, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { STORAGE_KEY, STORAGE_VERSION } = require('../../miniprogram/storage/records-repo.js');
const { ERROR_MESSAGES } = require('../../miniprogram/domain/record.js');
const {
  createWxStub,
  loadPage,
  createPageInstance,
  resetGlobals,
} = require('./page-harness.js');

const ADD_PAGE = path.resolve(__dirname, '../../miniprogram/pages/add/index.js');

const FIXED_NOW = new Date(2026, 11, 31, 9, 30, 0).getTime();

function openAddPage(wxStub) {
  const config = loadPage(ADD_PAGE, wxStub);
  return createPageInstance(config);
}

function inputEvent(field, value) {
  return {
    currentTarget: { dataset: { field } },
    detail: { value },
  };
}

function fillForm(page, values) {
  Object.keys(values).forEach((field) => {
    page.onInputField(inputEvent(field, values[field]));
  });
}

function storedRecords(wxStub) {
  const stored = wxStub.store.get(STORAGE_KEY);
  return stored ? stored.records : [];
}

describe('新增页', () => {
  let originalNow;

  beforeEach(() => {
    originalNow = Date.now;
    Date.now = () => FIXED_NOW;
  });

  afterEach(() => {
    Date.now = originalNow;
  });

  after(() => {
    resetGlobals();
  });

  test('onLoad 默认填入当前测量日期与时间', () => {
    const page = openAddPage(createWxStub());

    page.onLoad();

    assert.equal(page.data.measuredDate, '2026-12-31');
    assert.equal(page.data.measuredTime, '09:30');
    assert.deepEqual(page.data.errors, {});
  });

  test('填写合法内容保存成功并返回列表', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72', note: '' });
    page.onSubmit();

    assert.deepEqual(page.data.errors, {});
    assert.equal(wxStub.calls.navigateBack.length, 1);

    const stored = wxStub.store.get(STORAGE_KEY);
    assert.equal(stored.version, STORAGE_VERSION);
    assert.equal(stored.records.length, 1);
    const [record] = stored.records;
    assert.equal(record.systolic, 120);
    assert.equal(record.diastolic, 80);
    assert.equal(record.heartRate, 72);
    assert.equal(record.measuredAt, FIXED_NOW);
    assert.equal(record.createdAt, FIXED_NOW);
    assert.equal(record.note, '');
    assert.equal(typeof record.id, 'string');
  });

  test('修改测量日期与时间后按修改值保存', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    page.onDateChange({ detail: { value: '2026-12-30' } });
    page.onTimeChange({ detail: { value: '07:05' } });
    fillForm(page, { systolic: '118', diastolic: '76', heartRate: '68' });
    page.onSubmit();

    assert.equal(wxStub.calls.navigateBack.length, 1);
    const [record] = storedRecords(wxStub);
    assert.equal(record.measuredAt, new Date(2026, 11, 30, 7, 5, 0, 0).getTime());
  });

  test('备注去除首尾空白后保存', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72', note: ' 晨起测量 ' });
    page.onSubmit();

    const [record] = storedRecords(wxStub);
    assert.equal(record.note, '晨起测量');
  });

  test('必填项缺失时按字段展示错误、不保存且保留用户输入', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '', heartRate: '72' });
    page.onSubmit();

    assert.equal(wxStub.calls.navigateBack.length, 0);
    assert.deepEqual(storedRecords(wxStub), []);
    assert.equal(page.data.errors.systolic, undefined);
    assert.equal(page.data.errors.diastolic, ERROR_MESSAGES.REQUIRED('舒张压'));
    assert.equal(page.data.errors.heartRate, undefined);
    assert.equal(page.data.systolic, '120');
    assert.equal(page.data.heartRate, '72');
  });

  test('三项均缺失时同时展示全部必填错误', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    page.onSubmit();

    assert.equal(page.data.errors.systolic, ERROR_MESSAGES.REQUIRED('收缩压'));
    assert.equal(page.data.errors.diastolic, ERROR_MESSAGES.REQUIRED('舒张压'));
    assert.equal(page.data.errors.heartRate, ERROR_MESSAGES.REQUIRED('心率'));
    assert.deepEqual(storedRecords(wxStub), []);
  });

  test('非正整数与范围越界按字段提示且不保存', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '12.5', diastolic: '80', heartRate: '72' });
    page.onSubmit();
    assert.equal(page.data.errors.systolic, ERROR_MESSAGES.NOT_POSITIVE_INTEGER('收缩压'));
    assert.deepEqual(storedRecords(wxStub), []);

    fillForm(page, { systolic: '270', diastolic: '80', heartRate: '15' });
    page.onSubmit();
    assert.equal(page.data.errors.systolic, ERROR_MESSAGES.OUT_OF_RANGE('收缩压', 50, 260));
    assert.equal(page.data.errors.heartRate, ERROR_MESSAGES.OUT_OF_RANGE('心率', 30, 220));
    assert.deepEqual(storedRecords(wxStub), []);
  });

  test('舒张压不小于收缩压时提示并可与范围错误同时展示', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '120', heartRate: '72' });
    page.onSubmit();
    assert.equal(page.data.errors.diastolic, ERROR_MESSAGES.DIASTOLIC_NOT_LESS_THAN_SYSTOLIC);

    fillForm(page, { systolic: '120', diastolic: '250', heartRate: '72' });
    page.onSubmit();
    const expectedRange = ERROR_MESSAGES.OUT_OF_RANGE('舒张压', 30, 200);
    assert.equal(
      page.data.errors.diastolic,
      `${expectedRange}；${ERROR_MESSAGES.DIASTOLIC_NOT_LESS_THAN_SYSTOLIC}`,
    );
    assert.deepEqual(storedRecords(wxStub), []);
  });

  test('备注超过上限时提示且不保存', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72', note: 'a'.repeat(201) });
    page.onSubmit();

    assert.equal(page.data.errors.note, ERROR_MESSAGES.NOTE_TOO_LONG);
    assert.deepEqual(storedRecords(wxStub), []);
    assert.equal(wxStub.calls.navigateBack.length, 0);
  });

  test('测量日期或时间为空时提示测量时间无效且不保存', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72' });
    page.onDateChange({ detail: { value: '' } });
    page.onSubmit();

    assert.equal(page.data.errors.measuredAt, ERROR_MESSAGES.INVALID_MEASURED_AT);
    assert.deepEqual(storedRecords(wxStub), []);
    assert.equal(wxStub.calls.navigateBack.length, 0);
  });

  test('存储写入失败时提示保存失败、保留输入且不返回', () => {
    const wxStub = createWxStub();
    wxStub.setStorageSync = () => {
      throw new Error('quota exceeded');
    };
    const page = openAddPage(wxStub);
    page.onLoad();

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72' });
    page.onSubmit();

    assert.equal(wxStub.calls.navigateBack.length, 0);
    assert.equal(wxStub.calls.showToast.length, 1);
    assert.equal(wxStub.calls.showToast[0].title, ERROR_MESSAGES.STORAGE_WRITE_FAILED);
    assert.equal(page.data.systolic, '120');
    assert.deepEqual(page.data.errors, {});
  });

  test('修正错误后再次提交成功并清空错误提示', () => {
    const wxStub = createWxStub();
    const page = openAddPage(wxStub);
    page.onLoad();

    page.onSubmit();
    assert.ok(page.data.errors.systolic);

    fillForm(page, { systolic: '120', diastolic: '80', heartRate: '72' });
    page.onSubmit();

    assert.deepEqual(page.data.errors, {});
    assert.equal(wxStub.calls.navigateBack.length, 1);
    assert.equal(storedRecords(wxStub).length, 1);
  });
});
