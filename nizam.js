// يعمل داخل منصة مدرستي: إذا فُتح تقرير من «نُظُم» يظهر زر «أرسل لسند»
(function () {
  const txt = e => (e ? e.innerText.trim().replace(/\s+/g, ' ') : '');
  function kindOf(root) {
    if (root.querySelector('.nzp-class-head')) return 'weekly_plan';
    if ([...root.querySelectorAll('th')].some(x => /حالة الدخول/.test(x.innerText))) return 'logins';
    return '';
  }
  function school() { const m = document.title.split('|')[1]; return m ? m.trim() : ''; }
  function plan(root) {
    const classes = [], seen = new Set(); let cur = null, week = '';
    root.querySelectorAll('.nzp-class-head, table').forEach(el => {
      if (el.classList.contains('nzp-class-head')) {
        const s = txt(el), m = s.match(/الفصل:\s*(.+?)\s*للأسبوع:\s*(.+)$/);
        cur = m ? m[1] : s.replace(/^.*الفصل:\s*/, ''); if (m) week = m[2]; return;
      }
      if (!cur || seen.has(cur) || el.querySelector('table') || !el.querySelector('.nzp-subject')) return;
      const days = [];
      [...el.querySelectorAll('tr')].slice(1).forEach(tr => {
        const c = [...tr.children]; if (c.length < 2) return;
        days.push({ day: txt(c[0]), cells: c.slice(1).map((td, i) => ({ p: i + 1, s: txt(td.querySelector('.nzp-subject')), t: txt(td.querySelector('.nzp-teacher')) })).filter(x => x.s) });
      });
      if (days.length) { classes.push({ cls: cur, days }); seen.add(cur); }
    });
    return { week, school: school(), classes };
  }
  function logins(root) {
    const t = [...root.querySelectorAll('table')].filter(x => !x.querySelector('table') && /حالة الدخول/.test(x.innerText)).sort((a, b) => b.rows.length - a.rows.length)[0];
    if (!t) return { rows: [] };
    const H = [...t.querySelectorAll('th')].map(txt), ix = re => H.findIndex(h => re.test(h));
    const ni = ix(/الاسم/), ci = ix(/الفصل/), ri = ix(/الدور/), si = ix(/حالة الدخول/);
    const rows = [...t.querySelectorAll('tbody tr')].map(tr => { const c = tr.children; return { n: txt(c[ni]), c: txt(c[ci]), role: txt(c[ri]), status: txt(c[si]) }; }).filter(r => r.n && r.status);
    return { school: school(), rows }; // رقم الهوية لا يُرسل
  }
  window.__sanadNizam = { plan, logins, kindOf };
  // تتعرف الأداة على صفحة المدرسة عند فتحها أول مرة
  // تتعرف الأداة على كل مدرسة تُفتح صفحتها، وعلى المدرستين معاً من صفحة «مدارس أبنائي»
  function remember(id, url, name) {
    try {
      chrome.storage.local.get('madSchools', st => {
        const M = st.madSchools || {}, o = M[id] || {};
        const nm = name && !/الصفحة الرئيسية/.test(name) ? name.slice(0, 80) : (o.name || '');
        M[id] = { url: url || o.url, name: nm };
        chrome.storage.local.set({ madSchools: M });
      });
    } catch (e) {}
  }
  const idOf = h => { const m = String(h).match(/\/SchoolManagment\/Actions\/Index\/([^\/?#]+)/i); return m ? m[1] : ''; };
  if (idOf(location.pathname)) { remember(idOf(location.pathname), location.href, ''); try { chrome.storage.local.set({ madrasatiUrl: location.href }); } catch (e) {} }
  function scanSchools() {
    document.querySelectorAll('a[href*="/SchoolManagment/Actions/Index/"]').forEach(a => {
      const id = idOf(a.href); if (!id) return;
      let el = a, name = '';
      for (let i = 0; i < 8 && el; i++, el = el.parentElement) {
        if (/إجمالي الطلاب/.test(el.innerText || '')) { name = (el.innerText || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || ''; break; }
      }
      remember(id, a.href, name);
    });
  }
  if (/\/Dashboards\/Schools/i.test(location.pathname)) { let n = 0; const iv = setInterval(() => { scanSchools(); if (++n > 5) clearInterval(iv); }, 2000); }
  let btn = null;
  function ensure() {
    const root = document.getElementById('nizam-report');
    const k = root ? kindOf(root) : '';
    if (!k) { if (btn) { btn.remove(); btn = null; } return; }
    if (btn) return;
    btn = document.createElement('button');
    btn.textContent = 'أرسل لسند 🤝';
    btn.style.cssText = 'position:fixed;left:18px;bottom:18px;z-index:2147483647;background:#15445A;color:#fff;border:0;border-radius:10px;padding:12px 18px;font:700 16px Tahoma,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    btn.onclick = () => {
      const r = document.getElementById('nizam-report'); if (!r) return;
      const kind = kindOf(r), payload = kind === 'weekly_plan' ? plan(r) : logins(r);
      btn.textContent = 'جارٍ الإرسال…'; btn.disabled = true;
      chrome.runtime.sendMessage({ type: 'nizam', kind, payload }, res => {
        btn.disabled = false; btn.textContent = (res && res.text) || 'تعذّر الإرسال';
        setTimeout(() => { if (btn) btn.textContent = 'أرسل لسند 🤝'; }, 6000);
      });
    };
    document.body.appendChild(btn);
  }
  setInterval(ensure, 2000);
})();
