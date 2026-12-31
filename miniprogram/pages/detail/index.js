const {
  createRecordsRepo,
  createWxStorageAdapter,
} = require('../../storage/records-repo.js');
const { formatMeasuredAt } = require('../../domain/record.js');

const repo = createRecordsRepo(createWxStorageAdapter());

function toDetailView(record) {
  const note = typeof record.note === 'string' ? record.note : '';
  return {
    id: record.id,
    systolic: record.systolic,
    diastolic: record.diastolic,
    heartRate: record.heartRate,
    measuredAtText: formatMeasuredAt(record.measuredAt),
    note,
    hasNote: note !== '',
  };
}

Page({
  data: {
    record: null,
    found: false,
  },

  onLoad(options) {
    const id = options && options.id ? decodeURIComponent(options.id) : '';
    this.recordId = id;
    const record = id ? repo.getById(id) : null;
    if (!record) {
      this.setData({ record: null, found: false });
      return;
    }
    this.setData({ record: toDetailView(record), found: true });
  },

  onTapDelete() {
    if (!this.data.found) {
      return;
    }
    wx.showModal({
      title: '删除记录',
      content: '删除后无法恢复，确认删除吗？',
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        if (!repo.remove(this.recordId)) {
          wx.showToast({
            title: '删除失败，请重试',
            icon: 'none',
          });
          return;
        }
        wx.navigateBack();
      },
    });
  },
});
