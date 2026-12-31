const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const {
  NOTE_MAX_LENGTH,
  validateRecord,
  createRecord,
  sortRecords,
  formatMeasuredAt,
} = require('../../miniprogram/domain/record.js');

function baseInput(overrides) {
  return {
    systolic: '120',
    diastolic: '80',
    heartRate: '72',
    measuredAt: new Date(2026, 11, 31, 9, 30).getTime(),
    note: '',
    ...overrides,
  };
}

function fieldsOf(result) {
  return result.errors.map((error) => error.field);
}

describe('validateRecord', () => {
  test('接受 120/80/72 合法组合', () => {
    const result = validateRecord(baseInput());
    assert.equal(result.ok, true);
    assert.deepEqual(result.errors, []);
  });

  test('收缩压为空时提示必填', () => {
    const result = validateRecord(baseInput({ systolic: '' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['systolic']);
    assert.equal(result.errors[0].code, 'REQUIRED');
  });

  test('舒张压为空白时提示必填', () => {
    const result = validateRecord(baseInput({ diastolic: '   ' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['diastolic']);
    assert.equal(result.errors[0].code, 'REQUIRED');
  });

  test('心率为空时提示必填', () => {
    const result = validateRecord(baseInput({ heartRate: '' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['heartRate']);
    assert.equal(result.errors[0].code, 'REQUIRED');
  });

  test('三个必填项同时缺失时返回全部错误', () => {
    const result = validateRecord(baseInput({ systolic: '', diastolic: '', heartRate: '' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['systolic', 'diastolic', 'heartRate']);
  });

  test('收缩压拒绝小数、0、负数、非数字与科学计数法', () => {
    ['120.5', '0', '-80', 'abc', '1e2'].forEach((value) => {
      const result = validateRecord(baseInput({ systolic: value }));
      assert.equal(result.ok, false, `systolic=${value} 应被拒绝`);
      assert.deepEqual(fieldsOf(result), ['systolic']);
      assert.equal(result.errors[0].code, 'NOT_POSITIVE_INTEGER');
    });
  });

  test('舒张压拒绝小数、0、负数与非数字', () => {
    ['80.5', '0', '-10', 'abc'].forEach((value) => {
      const result = validateRecord(baseInput({ diastolic: value }));
      assert.equal(result.ok, false, `diastolic=${value} 应被拒绝`);
      assert.deepEqual(fieldsOf(result), ['diastolic']);
      assert.equal(result.errors[0].code, 'NOT_POSITIVE_INTEGER');
    });
  });

  test('心率拒绝小数、0、负数与非数字', () => {
    ['72.5', '0', '-5', 'abc'].forEach((value) => {
      const result = validateRecord(baseInput({ heartRate: value }));
      assert.equal(result.ok, false, `heartRate=${value} 应被拒绝`);
      assert.deepEqual(fieldsOf(result), ['heartRate']);
      assert.equal(result.errors[0].code, 'NOT_POSITIVE_INTEGER');
    });
  });

  test('收缩压范围越界：49 与 261', () => {
    [49, 261].forEach((value) => {
      const result = validateRecord(baseInput({ systolic: String(value), diastolic: '30' }));
      assert.equal(result.ok, false);
      assert.deepEqual(fieldsOf(result), ['systolic']);
      assert.equal(result.errors[0].code, 'OUT_OF_RANGE');
    });
  });

  test('舒张压范围越界：29 与 201', () => {
    [29, 201].forEach((value) => {
      const result = validateRecord(baseInput({ diastolic: String(value), systolic: '260' }));
      assert.equal(result.ok, false);
      assert.deepEqual(fieldsOf(result), ['diastolic']);
      assert.equal(result.errors[0].code, 'OUT_OF_RANGE');
    });
  });

  test('心率范围越界：29 与 221', () => {
    [29, 221].forEach((value) => {
      const result = validateRecord(baseInput({ heartRate: String(value) }));
      assert.equal(result.ok, false);
      assert.deepEqual(fieldsOf(result), ['heartRate']);
      assert.equal(result.errors[0].code, 'OUT_OF_RANGE');
    });
  });

  test('收缩压端点 50 与 260 合法', () => {
    [50, 260].forEach((value) => {
      const result = validateRecord(baseInput({ systolic: String(value), diastolic: '30' }));
      assert.equal(result.ok, true, `systolic=${value} 应合法`);
    });
  });

  test('舒张压端点 30 与 200 合法', () => {
    [30, 200].forEach((value) => {
      const result = validateRecord(baseInput({ systolic: '260', diastolic: String(value) }));
      assert.equal(result.ok, true, `diastolic=${value} 应合法`);
    });
  });

  test('心率端点 30 与 220 合法', () => {
    [30, 220].forEach((value) => {
      const result = validateRecord(baseInput({ heartRate: String(value) }));
      assert.equal(result.ok, true, `heartRate=${value} 应合法`);
    });
  });

  test('舒张压等于收缩压时报错', () => {
    const result = validateRecord(baseInput({ systolic: '100', diastolic: '100' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['diastolic']);
    assert.equal(result.errors[0].code, 'DIASTOLIC_NOT_LESS_THAN_SYSTOLIC');
  });

  test('舒张压大于收缩压时报错', () => {
    const result = validateRecord(baseInput({ systolic: '90', diastolic: '100' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['diastolic']);
    assert.equal(result.errors[0].code, 'DIASTOLIC_NOT_LESS_THAN_SYSTOLIC');
  });

  test('舒张压与收缩压同时非法时报告各自错误', () => {
    const result = validateRecord(baseInput({ systolic: 'abc', diastolic: '0' }));
    assert.equal(result.ok, false);
    assert.deepEqual(fieldsOf(result), ['systolic', 'diastolic']);
    assert.ok(result.errors.every((error) => error.code === 'NOT_POSITIVE_INTEGER'));
  });

  test('备注 200 字符通过、201 字符拒绝', () => {
    const okNote = 'a'.repeat(NOTE_MAX_LENGTH);
    const okResult = validateRecord(baseInput({ note: okNote }));
    assert.equal(okResult.ok, true);

    const longNote = 'a'.repeat(NOTE_MAX_LENGTH + 1);
    const longResult = validateRecord(baseInput({ note: longNote }));
    assert.equal(longResult.ok, false);
    assert.deepEqual(fieldsOf(longResult), ['note']);
    assert.equal(longResult.errors[0].code, 'NOTE_TOO_LONG');
  });

  test('备注长度按字符数计算：200 个 emoji 通过、201 个拒绝', () => {
    const okNote = '😀'.repeat(NOTE_MAX_LENGTH);
    const okResult = validateRecord(baseInput({ note: okNote }));
    assert.equal(okResult.ok, true);

    const longResult = validateRecord(baseInput({ note: `${okNote}😀` }));
    assert.equal(longResult.ok, false);
    assert.equal(longResult.errors[0].code, 'NOTE_TOO_LONG');
  });

  test('备注为空白时不产生错误', () => {
    const result = validateRecord(baseInput({ note: '   ' }));
    assert.equal(result.ok, true);
  });
});

describe('createRecord', () => {
  test('数字字符串转为 number 并保留字段', () => {
    const now = new Date(2026, 11, 31, 9, 30).getTime();
    const record = createRecord(baseInput({ systolic: ' 120 ', heartRate: '72' }), { now });
    assert.equal(record.systolic, 120);
    assert.equal(record.diastolic, 80);
    assert.equal(record.heartRate, 72);
    assert.equal(record.measuredAt, now);
    assert.equal(record.createdAt, now);
    assert.equal(record.note, '');
    assert.equal(typeof record.id, 'string');
    assert.ok(record.id.length > 0);
  });

  test('备注留空或纯空白规范化为空字符串', () => {
    const now = 1000;
    assert.equal(createRecord(baseInput({ note: '' }), { now }).note, '');
    assert.equal(createRecord(baseInput({ note: '   \n\t ' }), { now }).note, '');
  });

  test('备注去除首尾空白', () => {
    const record = createRecord(baseInput({ note: '  晨起测量  ' }), { now: 1000 });
    assert.equal(record.note, '晨起测量');
  });

  test('未提供测量时间时默认使用当前时间', () => {
    const now = new Date(2026, 11, 31, 9, 30).getTime();
    const record = createRecord(baseInput({ measuredAt: undefined }), { now });
    assert.equal(record.measuredAt, now);
  });

  test('提供自定义测量时间时以自定义值为准', () => {
    const custom = new Date(2026, 11, 30, 20, 15).getTime();
    const record = createRecord(baseInput({ measuredAt: custom }), { now: 1000 });
    assert.equal(record.measuredAt, custom);
    assert.equal(record.createdAt, 1000);
  });

  test('连续创建的记录 id 唯一', () => {
    const now = 1000;
    const first = createRecord(baseInput(), { now });
    const second = createRecord(baseInput(), { now });
    assert.notEqual(first.id, second.id);
  });
});

describe('formatMeasuredAt', () => {
  test('固定时间戳格式化为 YYYY-MM-DD HH:mm', () => {
    const ts = new Date(2026, 11, 31, 9, 30).getTime();
    assert.equal(formatMeasuredAt(ts), '2026-12-31 09:30');
  });

  test('个位数月日时分补零', () => {
    const ts = new Date(2026, 0, 5, 3, 7).getTime();
    assert.equal(formatMeasuredAt(ts), '2026-01-05 03:07');
  });
});

describe('sortRecords', () => {
  test('按 measuredAt 降序排列', () => {
    const records = [
      { id: 'a', measuredAt: 100, createdAt: 100 },
      { id: 'b', measuredAt: 300, createdAt: 100 },
      { id: 'c', measuredAt: 200, createdAt: 100 },
    ];
    assert.deepEqual(
      sortRecords(records).map((record) => record.id),
      ['b', 'c', 'a'],
    );
  });

  test('相同 measuredAt 按 createdAt 降序排列', () => {
    const records = [
      { id: 'a', measuredAt: 100, createdAt: 10 },
      { id: 'b', measuredAt: 100, createdAt: 30 },
      { id: 'c', measuredAt: 100, createdAt: 20 },
    ];
    assert.deepEqual(
      sortRecords(records).map((record) => record.id),
      ['b', 'c', 'a'],
    );
  });

  test('measuredAt 与 createdAt 均相同时按 id 字典序降序，全序稳定', () => {
    const records = [
      { id: 'a', measuredAt: 100, createdAt: 10 },
      { id: 'c', measuredAt: 100, createdAt: 10 },
      { id: 'b', measuredAt: 100, createdAt: 10 },
    ];
    assert.deepEqual(
      sortRecords(records).map((record) => record.id),
      ['c', 'b', 'a'],
    );
  });

  test('不修改原数组', () => {
    const records = [
      { id: 'a', measuredAt: 100, createdAt: 100 },
      { id: 'b', measuredAt: 200, createdAt: 100 },
    ];
    sortRecords(records);
    assert.deepEqual(
      records.map((record) => record.id),
      ['a', 'b'],
    );
  });
});
