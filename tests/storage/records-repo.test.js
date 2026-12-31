const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const {
  STORAGE_KEY,
  STORAGE_VERSION,
  createRecordsRepo,
} = require('../../miniprogram/storage/records-repo.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    map,
    get(key) {
      return map.get(key);
    },
    set(key, value) {
      map.set(key, value);
    },
  };
}

function validInput(overrides) {
  return {
    systolic: '120',
    diastolic: '80',
    heartRate: '72',
    measuredAt: new Date(2026, 11, 31, 9, 30).getTime(),
    note: '',
    ...overrides,
  };
}

function captureWarn(fn) {
  const original = console.warn;
  const calls = [];
  console.warn = (...args) => {
    calls.push(args);
  };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return calls;
}

describe('records-repo', () => {
  test('add 合法输入后保存并可 list 读取', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);

    const result = repo.add(validInput());
    assert.equal(result.ok, true);
    assert.equal(result.record.systolic, 120);

    const list = repo.list();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, result.record.id);
  });

  test('add 非法输入返回错误且不写入存储', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);

    const result = repo.add(validInput({ systolic: 'abc' }));
    assert.equal(result.ok, false);
    assert.equal(result.errors[0].field, 'systolic');
    assert.equal(repo.list().length, 0);
    assert.equal(storage.map.has(STORAGE_KEY), false);
  });

  test('list 按测量时间倒序返回', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);

    repo.add(validInput({ measuredAt: 1000, systolic: '110', diastolic: '70' }));
    repo.add(validInput({ measuredAt: 3000, systolic: '130', diastolic: '85' }));
    repo.add(validInput({ measuredAt: 2000, systolic: '120', diastolic: '80' }));

    assert.deepEqual(
      repo.list().map((record) => record.measuredAt),
      [3000, 2000, 1000],
    );
  });

  test('getById 命中返回记录，未命中返回 null', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    const { record } = repo.add(validInput());

    assert.deepEqual(repo.getById(record.id), record);
    assert.equal(repo.getById('not-exist'), null);
  });

  test('remove 删除后列表不可见', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    const first = repo.add(validInput({ measuredAt: 1000 })).record;
    const second = repo.add(validInput({ measuredAt: 2000 })).record;

    assert.equal(repo.remove(first.id), true);
    assert.deepEqual(
      repo.list().map((record) => record.id),
      [second.id],
    );
    assert.equal(repo.getById(first.id), null);
  });

  test('remove 不存在的 id 幂等且不报错', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    const { record } = repo.add(validInput());

    assert.equal(repo.remove('not-exist'), false);
    assert.deepEqual(repo.list().map((item) => item.id), [record.id]);
  });

  test('持久化：同一存储新建仓储后内容与顺序一致', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    repo.add(validInput({ measuredAt: 1000, systolic: '110', diastolic: '70' }));
    repo.add(validInput({ measuredAt: 3000, systolic: '130', diastolic: '85' }));
    repo.add(validInput({ measuredAt: 2000, systolic: '120', diastolic: '80' }));

    const reopened = createRecordsRepo(storage);
    const before = repo.list();
    const after = reopened.list();
    assert.deepEqual(after, before);
    assert.deepEqual(
      after.map((record) => record.measuredAt),
      [3000, 2000, 1000],
    );
  });

  test('删除后持久化：重开仓储不再看到被删记录', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    const first = repo.add(validInput({ measuredAt: 1000 })).record;
    const second = repo.add(validInput({ measuredAt: 2000 })).record;

    repo.remove(first.id);
    const reopened = createRecordsRepo(storage);
    assert.deepEqual(reopened.list().map((record) => record.id), [second.id]);
  });

  test('存储为空时 list 返回空数组', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    assert.deepEqual(repo.list(), []);
  });

  test('存储值损坏 JSON 时回落空数组并告警', () => {
    const storage = createMemoryStorage();
    storage.set(STORAGE_KEY, '{not-json');
    const repo = createRecordsRepo(storage);

    let list;
    const warnings = captureWarn(() => {
      list = repo.list();
    });
    assert.deepEqual(list, []);
    assert.ok(warnings.length > 0);
  });

  test('存储形状不符时回落空数组并告警', () => {
    const storage = createMemoryStorage();
    storage.set(STORAGE_KEY, { version: STORAGE_VERSION, records: 'oops' });
    const repo = createRecordsRepo(storage);

    let list;
    const warnings = captureWarn(() => {
      list = repo.list();
    });
    assert.deepEqual(list, []);
    assert.ok(warnings.length > 0);
  });

  test('records 内含畸形条目时丢弃畸形项、保留合法项并告警', () => {
    const storage = createMemoryStorage();
    const valid = {
      id: 'ok-1',
      systolic: 120,
      diastolic: 80,
      heartRate: 72,
      measuredAt: 1000,
      note: '',
      createdAt: 1,
    };
    storage.set(STORAGE_KEY, {
      version: STORAGE_VERSION,
      records: [null, { id: 'broken' }, valid, [1]],
    });
    const repo = createRecordsRepo(storage);

    let list;
    const warnings = captureWarn(() => {
      list = repo.list();
    });
    assert.deepEqual(list, [valid]);
    assert.ok(warnings.length > 0);
  });

  test('存储读取抛错时回落空数组并告警', () => {
    const storage = {
      get() {
        throw new Error('boom');
      },
      set() {},
    };
    const repo = createRecordsRepo(storage);

    let list;
    const warnings = captureWarn(() => {
      list = repo.list();
    });
    assert.deepEqual(list, []);
    assert.ok(warnings.length > 0);
  });

  test('add 写入抛错时返回失败结果、告警且不修改已有数据', () => {
    const existing = {
      id: 'ok-1',
      systolic: 120,
      diastolic: 80,
      heartRate: 72,
      measuredAt: 1000,
      note: '',
      createdAt: 1,
    };
    const storedRecords = [existing];
    const storage = {
      get() {
        return { version: STORAGE_VERSION, records: storedRecords };
      },
      set() {
        throw new Error('quota exceeded');
      },
    };
    const repo = createRecordsRepo(storage);

    let result;
    const warnings = captureWarn(() => {
      result = repo.add(validInput({ measuredAt: 2000 }));
    });
    assert.equal(result.ok, false);
    assert.equal(result.errors[0].code, 'STORAGE_WRITE_FAILED');
    assert.ok(result.errors[0].message);
    assert.ok(warnings.length > 0);
    assert.deepEqual(storedRecords, [existing]);
    assert.deepEqual(repo.list(), [existing]);
  });

  test('remove 写入抛错时返回 false、告警且不修改已有数据', () => {
    const existing = {
      id: 'ok-1',
      systolic: 120,
      diastolic: 80,
      heartRate: 72,
      measuredAt: 1000,
      note: '',
      createdAt: 1,
    };
    const storedRecords = [existing];
    const storage = {
      get() {
        return { version: STORAGE_VERSION, records: storedRecords };
      },
      set() {
        throw new Error('quota exceeded');
      },
    };
    const repo = createRecordsRepo(storage);

    let removed;
    const warnings = captureWarn(() => {
      removed = repo.remove('ok-1');
    });
    assert.equal(removed, false);
    assert.ok(warnings.length > 0);
    assert.deepEqual(storedRecords, [existing]);
  });

  test('写入的存储值使用版本化对象形状', () => {
    const storage = createMemoryStorage();
    const repo = createRecordsRepo(storage);
    repo.add(validInput());

    const stored = storage.map.get(STORAGE_KEY);
    assert.equal(stored.version, STORAGE_VERSION);
    assert.ok(Array.isArray(stored.records));
    assert.equal(stored.records.length, 1);
  });
});
