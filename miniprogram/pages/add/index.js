const {
  createRecordsRepo,
  createWxStorageAdapter,
} = require('../../storage/records-repo.js');
const { NOTE_MAX_LENGTH } = require('../../domain/record.js');

const repo = createRecordsRepo(createWxStorageAdapter());

function pad2(value) {
  return String(value).padStart(2, '0');
}

function toDateValue(ts) {
  const date = new Date(ts);
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

function toTimeValue(ts) {
  const date = new Date(ts);
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  return `${hour}:${minute}`;
}

function combineDateTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) {
    return NaN;
  }
  const dateParts = String(dateValue).split('-');
  const timeParts = String(timeValue).split(':');
  if (dateParts.length !== 3 || timeParts.length !== 2) {
    return NaN;
  }
  const year = Number(dateParts[0]);
  const month = Number(dateParts[1]);
  const day = Number(dateParts[2]);
  const hour = Number(timeParts[0]);
  const minute = Number(timeParts[1]);
  if (![year, month, day, hour, minute].every(Number.isFinite)) {
    return NaN;
  }
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

function collectFieldErrors(errors) {
  const fieldErrors = {};
  (errors || []).forEach((error) => {
    if (!error || !error.field) {
      return;
    }
    const existing = fieldErrors[error.field];
    fieldErrors[error.field] = existing
      ? `${existing}；${error.message}`
      : error.message;
  });
  return fieldErrors;
}

Page({
  data: {
    systolic: '',
    diastolic: '',
    heartRate: '',
    note: '',
    noteMaxLength: NOTE_MAX_LENGTH,
    measuredDate: '',
    measuredTime: '',
    errors: {},
  },

  onLoad() {
    const now = Date.now();
    this.setData({
      measuredDate: toDateValue(now),
      measuredTime: toTimeValue(now),
      errors: {},
    });
  },

  onInputField(event) {
    const field = event.currentTarget.dataset.field;
    if (!field) {
      return;
    }
    this.setData({
      [field]: event.detail.value,
    });
  },

  onDateChange(event) {
    this.setData({
      measuredDate: event.detail.value,
    });
  },

  onTimeChange(event) {
    this.setData({
      measuredTime: event.detail.value,
    });
  },

  onSubmit() {
    const input = {
      systolic: this.data.systolic,
      diastolic: this.data.diastolic,
      heartRate: this.data.heartRate,
      measuredAt: combineDateTime(this.data.measuredDate, this.data.measuredTime),
      note: this.data.note,
    };
    const result = repo.add(input);
    if (!result.ok) {
      const errors = result.errors || [];
      const fieldErrors = collectFieldErrors(errors);
      this.setData({
        errors: fieldErrors,
      });
      if (Object.keys(fieldErrors).length === 0) {
        const storageError = errors.find((error) => error && error.message);
        wx.showToast({
          title: storageError ? storageError.message : '保存失败，请重试',
          icon: 'none',
        });
      }
      return;
    }
    this.setData({ errors: {} });
    wx.navigateBack();
  },
});
