// ربط الأداة بنقرة من لوحة sk-22.wasl.uk (لا يُكتب أي رمز يدوياً).
document.documentElement.dataset.taameemExt = chrome.runtime.getManifest().version;
chrome.storage.local.get('token', o => { if (o.token) document.documentElement.dataset.taameemPaired = '1'; });
window.addEventListener('message', e => {
  if (e.source !== window || !e.data || e.data.type !== 'taameem-pair' || !/^[a-f0-9]{32}$/.test(e.data.token || '')) return;
  chrome.storage.local.set({ token: e.data.token }, () => window.postMessage({ type: 'taameem-paired' }, location.origin));
});
