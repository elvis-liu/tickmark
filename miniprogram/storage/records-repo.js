const {
  validateRecord,
  createRecord,
  sortRecords,
} = require('../domain/record.js');

const STORAGE_KEY = 'tickmark:records:v1';
const STORAGE_VERSION = 1;

function createRecordsRepo(storage) {
  function readRecords() {
    let raw;
    try {
      raw = storage.get(STORAGE_KEY);
    } catch (err) {
      console.warn(`[records-repo] failed to read ${STORAGE_KEY}:`, err);
      return [];
    }

    if (raw === undefined || raw === null || raw === '') {
      return [];
    }

    let parsed = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        console.warn(`[records-repo] invalid JSON in ${STORAGE_KEY}:`, err);
        return [];
      }
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== STORAGE_VERSION ||
      !Array.isArray(parsed.records)
    ) {
      console.warn(`[records-repo] unexpected storage shape in ${STORAGE_KEY}`);
      return [];
    }

    return parsed.records;
  }

  function writeRecords(records) {
    storage.set(STORAGE_KEY, {
      version: STORAGE_VERSION,
      records,
    });
  }

  return {
    list() {
      return sortRecords(readRecords());
    },

    getById(id) {
      const found = readRecords().find((record) => record && record.id === id);
      return found || null;
    },

    add(input) {
      const validation = validateRecord(input);
      if (!validation.ok) {
        return { ok: false, errors: validation.errors };
      }
      const record = createRecord(input);
      const records = readRecords();
      records.push(record);
      writeRecords(records);
      return { ok: true, record };
    },

    remove(id) {
      const records = readRecords();
      const index = records.findIndex((record) => record && record.id === id);
      if (index === -1) {
        return false;
      }
      records.splice(index, 1);
      writeRecords(records);
      return true;
    },
  };
}

function createWxStorageAdapter() {
  return {
    get(key) {
      return wx.getStorageSync(key);
    },
    set(key, value) {
      wx.setStorageSync(key, value);
    },
  };
}

module.exports = {
  STORAGE_KEY,
  STORAGE_VERSION,
  createRecordsRepo,
  createWxStorageAdapter,
};
