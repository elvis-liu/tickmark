const {
  ERROR_MESSAGES,
  validateRecord,
  createRecord,
  sortRecords,
} = require('../domain/record.js');

const STORAGE_KEY = 'tickmark:records:v1';
const STORAGE_VERSION = 1;

const NUMERIC_RECORD_FIELDS = [
  'systolic',
  'diastolic',
  'heartRate',
  'measuredAt',
  'createdAt',
];

function isValidRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return false;
  }
  if (typeof record.id !== 'string' || typeof record.note !== 'string') {
    return false;
  }
  return NUMERIC_RECORD_FIELDS.every(
    (field) => typeof record[field] === 'number' && Number.isFinite(record[field]),
  );
}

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

    const records = parsed.records.filter((record) => isValidRecord(record));
    if (records.length !== parsed.records.length) {
      console.warn(
        `[records-repo] dropped ${parsed.records.length - records.length} malformed record(s) in ${STORAGE_KEY}`,
      );
    }
    return records;
  }

  function writeRecords(records) {
    try {
      storage.set(STORAGE_KEY, {
        version: STORAGE_VERSION,
        records,
      });
      return true;
    } catch (err) {
      console.warn(`[records-repo] failed to write ${STORAGE_KEY}:`, err);
      return false;
    }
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
      const records = [...readRecords()];
      records.push(record);
      if (!writeRecords(records)) {
        return {
          ok: false,
          errors: [
            {
              field: null,
              code: 'STORAGE_WRITE_FAILED',
              message: ERROR_MESSAGES.STORAGE_WRITE_FAILED,
            },
          ],
        };
      }
      return { ok: true, record };
    },

    remove(id) {
      const records = [...readRecords()];
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) {
        return false;
      }
      records.splice(index, 1);
      return writeRecords(records);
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
