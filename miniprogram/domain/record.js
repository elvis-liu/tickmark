const FIELD_RULES = {
  systolic: { label: '收缩压', min: 50, max: 260 },
  diastolic: { label: '舒张压', min: 30, max: 200 },
  heartRate: { label: '心率', min: 30, max: 220 },
};

const NOTE_MAX_LENGTH = 200;

const POSITIVE_INTEGER_RE = /^[1-9]\d*$/;

const ERROR_MESSAGES = {
  REQUIRED(label) {
    return `${label}为必填项`;
  },
  NOT_POSITIVE_INTEGER(label) {
    return `${label}必须为正整数`;
  },
  OUT_OF_RANGE(label, min, max) {
    return `${label}需在 ${min}–${max} 之间`;
  },
  DIASTOLIC_NOT_LESS_THAN_SYSTOLIC: '舒张压必须小于收缩压',
  NOTE_TOO_LONG: `备注不能超过 ${NOTE_MAX_LENGTH} 个字符`,
  STORAGE_WRITE_FAILED: '保存失败，请重试',
  INVALID_MEASURED_AT: '测量时间无效',
};

function normalizeText(value) {
  if (value === undefined || value === null) {
    return '';
  }
  return String(value).trim();
}

function validateRecord(input) {
  const data = input || {};
  const errors = [];
  const parsed = {};

  Object.keys(FIELD_RULES).forEach((field) => {
    const rule = FIELD_RULES[field];
    const raw = normalizeText(data[field]);
    if (raw === '') {
      errors.push({
        field,
        code: 'REQUIRED',
        message: ERROR_MESSAGES.REQUIRED(rule.label),
      });
      return;
    }
    if (!POSITIVE_INTEGER_RE.test(raw)) {
      errors.push({
        field,
        code: 'NOT_POSITIVE_INTEGER',
        message: ERROR_MESSAGES.NOT_POSITIVE_INTEGER(rule.label),
      });
      return;
    }
    const value = Number(raw);
    parsed[field] = value;
    if (value < rule.min || value > rule.max) {
      errors.push({
        field,
        code: 'OUT_OF_RANGE',
        message: ERROR_MESSAGES.OUT_OF_RANGE(rule.label, rule.min, rule.max),
      });
    }
  });

  if (
    parsed.diastolic !== undefined &&
    parsed.systolic !== undefined &&
    parsed.diastolic >= parsed.systolic
  ) {
    errors.push({
      field: 'diastolic',
      code: 'DIASTOLIC_NOT_LESS_THAN_SYSTOLIC',
      message: ERROR_MESSAGES.DIASTOLIC_NOT_LESS_THAN_SYSTOLIC,
    });
  }

  const note = normalizeText(data.note);
  if (Array.from(note).length > NOTE_MAX_LENGTH) {
    errors.push({
      field: 'note',
      code: 'NOTE_TOO_LONG',
      message: ERROR_MESSAGES.NOTE_TOO_LONG,
    });
  }

  if (
    data.measuredAt !== undefined &&
    data.measuredAt !== null &&
    data.measuredAt !== ''
  ) {
    if (!Number.isFinite(Number(data.measuredAt))) {
      errors.push({
        field: 'measuredAt',
        code: 'INVALID_MEASURED_AT',
        message: ERROR_MESSAGES.INVALID_MEASURED_AT,
      });
    }
  }

  return { ok: errors.length === 0, errors };
}

let idSequence = 0;

function generateId(createdAt) {
  idSequence += 1;
  return `${createdAt.toString(36)}-${idSequence.toString(36)}`;
}

function createRecord(input, options) {
  const data = input || {};
  const opts = options || {};
  const now = typeof opts.now === 'number' ? opts.now : Date.now();
  const hasMeasuredAt =
    data.measuredAt !== undefined &&
    data.measuredAt !== null &&
    data.measuredAt !== '';
  const measuredAt = hasMeasuredAt ? Number(data.measuredAt) : now;

  return {
    id: opts.id || generateId(now),
    systolic: Number(normalizeText(data.systolic)),
    diastolic: Number(normalizeText(data.diastolic)),
    heartRate: Number(normalizeText(data.heartRate)),
    measuredAt,
    note: normalizeText(data.note),
    createdAt: now,
  };
}

function sortRecords(records) {
  return [...records].sort((a, b) => {
    if (a.measuredAt !== b.measuredAt) {
      return b.measuredAt - a.measuredAt;
    }
    if (a.createdAt !== b.createdAt) {
      return b.createdAt - a.createdAt;
    }
    if (a.id === b.id) {
      return 0;
    }
    return a.id < b.id ? 1 : -1;
  });
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatMeasuredAt(ts) {
  const date = new Date(ts);
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

module.exports = {
  FIELD_RULES,
  NOTE_MAX_LENGTH,
  ERROR_MESSAGES,
  validateRecord,
  createRecord,
  sortRecords,
  formatMeasuredAt,
};
