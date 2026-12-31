function createWxStub(initialStorage, options) {
  const store = new Map();
  if (initialStorage) {
    Object.keys(initialStorage).forEach((key) => {
      store.set(key, initialStorage[key]);
    });
  }
  const modalConfirm = Boolean(options && options.modalConfirm);
  const calls = { navigateTo: [], navigateBack: [], showModal: [], showToast: [] };
  return {
    store,
    calls,
    getStorageSync(key) {
      if (!store.has(key)) {
        return '';
      }
      return store.get(key);
    },
    setStorageSync(key, value) {
      store.set(key, value);
    },
    navigateTo(options) {
      calls.navigateTo.push(options);
    },
    navigateBack(options) {
      calls.navigateBack.push(options);
    },
    showModal(modalOptions) {
      calls.showModal.push(modalOptions);
      if (modalOptions && typeof modalOptions.success === 'function') {
        modalOptions.success({ confirm: modalConfirm, cancel: !modalConfirm });
      }
    },
    showToast(toastOptions) {
      calls.showToast.push(toastOptions);
    },
  };
}

function loadPage(modulePath, wxStub) {
  global.wx = wxStub;
  let config = null;
  global.Page = (pageConfig) => {
    config = pageConfig;
  };
  delete require.cache[require.resolve(modulePath)];
  require(modulePath);
  return config;
}

function createPageInstance(config) {
  const page = {
    data: JSON.parse(JSON.stringify(config.data || {})),
    setData(patch) {
      Object.assign(this.data, patch);
    },
  };
  Object.keys(config).forEach((key) => {
    if (typeof config[key] === 'function') {
      page[key] = config[key].bind(page);
    }
  });
  return page;
}

function resetGlobals() {
  delete global.Page;
  delete global.wx;
}

module.exports = {
  createWxStub,
  loadPage,
  createPageInstance,
  resetGlobals,
};
