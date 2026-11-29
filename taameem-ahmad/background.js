// يحقن live.js من الموقع في سياق الصفحة — التحديثات مباشرة بلا إعادة تثبيت.
chrome.runtime.onMessage.addListener((m, sender) => {
  if (!m || m.t !== 'inject' || !sender.tab) return;
  chrome.storage.local.get('token', o => {
    chrome.scripting.executeScript({
      target: { tabId: sender.tab.id, frameIds: [sender.frameId || 0] },
      world: 'MAIN',
      args: [o.token || '', Math.floor(Date.now() / 300000)],
      func: (tk, b) => {
        if (window.__taameemLoader) return; window.__taameemLoader = 1;
        const s = document.createElement('script');
        s.src = 'https://sk-22.wasl.uk/live.js?b=' + b;
        s.dataset.taameem = '1'; s.dataset.token = tk;
        (document.head || document.documentElement).appendChild(s);
      }
    });
  });
});
