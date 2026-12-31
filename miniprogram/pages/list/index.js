const {
  createRecordsRepo,
  createWxStorageAdapter,
} = require('../../storage/records-repo.js');
const { formatMeasuredAt } = require('../../domain/record.js');

const repo = createRecordsRepo(createWxStorageAdapter());

function toListItem(record) {
  const measuredAtText = formatMeasuredAt(record.measuredAt);
  return {
    id: record.id,
    systolic: record.systolic,
    diastolic: record.diastolic,
    heartRate: record.heartRate,
    measuredAtText,
    summary: `${record.systolic}/${record.diastolic} mmHg · ${record.heartRate} 次/分 · ${measuredAtText}`,
  };
}

Page({
  data: {
    records: [],
    isEmpty: true,
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const records = repo.list().map(toListItem);
    this.setData({
      records,
      isEmpty: records.length === 0,
    });
  },

  onTapRecord(event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/index?id=${encodeURIComponent(id)}`,
    });
  },

  onTapAdd() {
    wx.navigateTo({
      url: '/pages/add/index',
    });
  },
});
