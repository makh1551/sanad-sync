// «تعاميم أحمد» — السكربت الحي. يُحمَّل من sk-22.wasl.uk في كل فتح لصفحة التحضير الذكي.
// 1) أزرار مجموعات فوق قائمة المستلمين في صفحات التعاميم (تحدد فقط ولا ترسل).
// 2) مزامنة التعاميم ومن قرأ/وقّع إلى sk-22 (قراءة فقط من التحضير الذكي).
(() => {
  if (window.__taameemLive) return; window.__taameemLive = 1;
  const S = document.currentScript || document.querySelector('script[data-taameem]');
  const TK = (S && S.dataset.token) || '';
  const BASE = 'https://sk-22.wasl.uk';
  const VER = '1.4.1';
  const norm = s => (s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const GROUPS = [{"t": "معلمو السلمي", "re": "معلم", "re2": "السلمي"}, {"t": "معلمو الملك خالد", "re": "معلم", "re2": "خالد"}, {"t": "إداريو السلمي", "re": "اداري|ادراي", "re2": "السلمي"}, {"t": "إداريو الملك خالد", "re": "اداري|ادراي", "re2": "خالد"}, {"t": "كل المعلمين", "re": "معلم"}, {"t": "كل الإداريين", "re": "اداري|ادراي"}, {"t": "القيادة", "re": "مدير|وكيل"}, {"t": "الوكلاء", "re": "وكيل"}, {"t": "الموجهون ورائد النشاط", "re": "موجه|رائد"}, {"t": "المدير", "re": "مدير"}];
  const roleOf = n => { const m = String(n || '').match(/\(([^)]*)\)/); return norm(m ? m[1] : ''); };
  const nameOf = n => norm(String(n || '').replace(/\(.*$/, ''));
  const inGroup = (g, role) => new RegExp(g.re).test(role) && (!g.re2 || new RegExp(g.re2).test(role));

  // ---------- واجهة: شارة عائمة ----------
  const css = document.createElement('style');
  css.textContent = `.ta-bar{direction:rtl;background:#eef7f6;border:1px solid #0DA9A6;border-radius:10px;padding:8px;margin:6px 0;font-size:13px}
.ta-h{margin-bottom:6px;color:#15445A}.ta-count{color:#07A869;font-weight:bold}
.ta-line{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.ta-btn{border:0;border-radius:16px;padding:4px 12px;background:#15445A;color:#fff;cursor:pointer;font-family:inherit;font-size:13px}
.ta-btn:hover{opacity:.85}.ta-own{background:#0DA9A6}.ta-del{background:#c0392b;padding:4px 8px}
.ta-dyn{background:#3D7EB9}.ta-clear{background:#888}.ta-add{background:#07A869}.ta-custom{display:inline-flex;gap:2px}
#ta-badge{position:fixed;left:14px;bottom:90px;z-index:99999;direction:rtl;background:#15445A;color:#fff;border-radius:14px;padding:8px 12px;font:13px Tajawal,sans-serif;box-shadow:0 4px 14px #0003;display:flex;gap:8px;align-items:center}
#ta-badge button{border:0;border-radius:10px;background:#07A869;color:#fff;padding:3px 9px;cursor:pointer;font:inherit}
#ta-badge a{color:#9fe3d0}`;
  document.documentElement.appendChild(css);

  const badge = document.createElement('div'); badge.id = 'ta-badge';
  const setBadge = (msg, btn) => {
    badge.innerHTML = '<b>تعاميم أحمد</b><small style="opacity:.7" dir="ltr">v' + VER + '</small><span>' + msg + '</span>';
    if (btn) { const b = document.createElement('button'); b.textContent = 'مزامنة الآن'; b.onclick = () => sync(true); badge.appendChild(b); }
    if (!badge.isConnected) document.body.appendChild(badge);
  };
  const showBadge = () => /^\/_teachers\/(mails|send)/.test(location.pathname);

  // ---------- مجموعات المستلمين ----------
  let CUSTOM = {}, DYN = {};
  const api = (p, o) => fetch(BASE + p, Object.assign({ headers: { 'x-sync': TK, 'content-type': 'application/json' } }, o || {})).then(r => r.json());
  const loadCustom = () => TK ? api('/api/groups').then(r => { CUSTOM = r.groups || {}; DYN = r.dyn || {}; document.querySelectorAll('.ta-bar').forEach(b => b._render && b._render()); }).catch(() => {}) : null;

  function rows(box) {
    return [...box.querySelectorAll('.form-check')].map(fc => {
      const cb = fc.querySelector('input[type=checkbox]');
      const lbl = fc.querySelector('label') || fc;
      const txt = [...lbl.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ');
      return cb && { cb, name: nameOf(txt), role: roleOf(txt) };
    }).filter(Boolean);
  }
  const setChecked = (r, v) => { if (r.cb.checked !== v) r.cb.click(); };
  function btn(text, cls, onClick) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = 'ta-btn ' + (cls || '');
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); onClick(); }); return b;
  }
  function build(box) {
    const bar = document.createElement('div'); bar.className = 'ta-bar';
    box.parentElement.insertBefore(bar, box); box.dataset.ta = '1';
    const count = () => { const c = bar.querySelector('.ta-count'); if (c) c.textContent = '· المحدد الآن: ' + rows(box).filter(r => r.cb.checked).length; };
    const render = () => {
      bar.innerHTML = '<div class="ta-h"><b>تعاميم أحمد</b> — اختر مجموعة (تحدد الأسماء فقط ولا ترسل) <span class="ta-count"></span></div>';
      const line = document.createElement('div'); line.className = 'ta-line'; bar.appendChild(line);
      GROUPS.forEach(g => line.appendChild(btn(g.t, '', () => { rows(box).filter(r => inGroup(g, r.role)).forEach(r => setChecked(r, true)); count(); })));
      const dk = Object.keys(DYN).filter(k => DYN[k].length);
      if (dk.length) { const l2 = document.createElement('div'); l2.className = 'ta-line'; bar.appendChild(l2);
        dk.forEach(k => l2.appendChild(btn(k + ' (' + DYN[k].length + ')', 'ta-dyn', () => { const want = new Set(DYN[k].map(norm)); rows(box).filter(r => want.has(r.name)).forEach(r => setChecked(r, true)); count(); }))); }
      const l3 = document.createElement('div'); l3.className = 'ta-line'; bar.appendChild(l3);
      Object.keys(CUSTOM).forEach(name => {
        const w = document.createElement('span'); w.className = 'ta-custom';
        w.appendChild(btn(name, 'ta-own', () => { const want = new Set(CUSTOM[name].map(norm)); rows(box).filter(r => want.has(r.name)).forEach(r => setChecked(r, true)); count(); }));
        w.appendChild(btn('×', 'ta-del', () => { if (!confirm('حذف مجموعة «' + name + '»؟')) return; api('/api/groups', { method: 'POST', body: JSON.stringify({ del: name }) }).then(loadCustom); }));
        l3.appendChild(w);
      });
      const tools = document.createElement('div'); tools.className = 'ta-line'; bar.appendChild(tools);
      tools.appendChild(btn('إلغاء التحديد', 'ta-clear', () => { rows(box).forEach(r => setChecked(r, false)); count(); }));
      if (TK) tools.appendChild(btn('+ حفظ المحددين كمجموعة', 'ta-add', () => {
        const names = rows(box).filter(r => r.cb.checked).map(r => r.name);
        if (!names.length) return alert('حدد الأسماء أولاً ثم اضغط حفظ.');
        const name = (prompt('اسم المجموعة الجديدة (' + names.length + ' اسم):') || '').trim(); if (!name) return;
        api('/api/groups', { method: 'POST', body: JSON.stringify({ name, names }) }).then(loadCustom);
      }));
      count();
    };
    bar._render = render; box.addEventListener('change', count); render();
  }
  function scan() {
    const on = /^\/_teachers\/(mails|send)/.test(location.pathname);
    if (!on) { document.querySelectorAll('.ta-bar').forEach(b => b.remove()); document.querySelectorAll('[data-ta]').forEach(b => delete b.dataset.ta); badge.remove(); return; }
    if (!badge.isConnected && document.body) setBadge(TK ? lastTxt() : 'غير مربوطة — اربطها من sk-22.wasl.uk', !!TK);
    const seen = new Set();
    document.querySelectorAll('.form-check input[type=checkbox]').forEach(cb => {
      const b = cb.closest('.form-check')?.parentElement;
      if (b && b.querySelectorAll(':scope > .form-check').length > 2 && /\(/.test(b.textContent)) seen.add(b);
    });
    seen.forEach(b => { if (!b.dataset.ta) build(b); });
    genBox();
  }


  // ---------- مولّد الرسالة: كلمة أو كلمتان ← تعميم كامل (يملأ الحقول فقط ولا يرسل) ----------
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  function genBox() {
    if (!TK || document.getElementById('ta-gen')) return;
    const onMail = /^\/_teachers\/mails\/send/.test(location.pathname), onMsg = /^\/_teachers\/send/.test(location.pathname);
    if (!onMail && !onMsg) return;
    const title = onMail ? document.querySelector('input[placeholder*="عنوان"]') : null;
    const body = [...document.querySelectorAll('textarea')].find(t => /اكتب (المحتوى|الرسالة)/.test(t.placeholder || ''));
    const anchor = title || body; if (!anchor) return;
    const box = document.createElement('div'); box.id = 'ta-gen'; box.className = 'ta-bar';
    box.innerHTML = '<div class="ta-h"><b>✨ مولّد الرسالة</b> — اكتب كلمة أو كلمتين، ويكتب لك ' + (onMail ? 'العنوان والمحتوى ورسالة المعلم' : 'الرسالة') + ' (تملأ الحقول فقط ولا ترسل)</div>' +
      '<div class="ta-line"><input id="ta-gw" placeholder="مثال: اختبارات نافس" style="flex:1;min-width:180px;border:1px solid #0DA9A6;border-radius:10px;padding:5px 10px;font:inherit">' +
      '<select id="ta-gt" style="border:1px solid #0DA9A6;border-radius:10px;padding:5px;font:inherit"><option value="rasmi">رسمي</option><option value="mukhtasar">مختصر</option><option value="tathkir">تذكير</option><option value="shukr">شكر</option></select></div>' +
      '<div class="ta-line" id="ta-gl"></div>';
    const wrap = anchor.closest('.form-group') || anchor.parentElement;
    wrap.parentElement.insertBefore(box, wrap);
    const go = btn('توليد ✨', 'ta-add', async () => {
      const w = box.querySelector('#ta-gw').value.trim(); if (!w) return box.querySelector('#ta-gw').focus();
      const st = box.querySelector('.ta-h'); const old = st.innerHTML; st.innerHTML = '<b>✨ جارٍ الكتابة…</b>';
      try {
        const r = await api('/api/gen', { method: 'POST', body: JSON.stringify({ w, kind: onMail ? 'mail' : 'msg', tone: box.querySelector('#ta-gt').value }) });
        if (!r.ok) throw new Error(r.error || '');
        if (onMail) {
          if (title) setVal(title, r.title);
          if (body) setVal(body, r.content);
          const tm = [...document.querySelectorAll('textarea')].find(t => t !== body && /\{link\}/.test(t.value + (t.placeholder || '')));
          if (tm && r.msg) setVal(tm, r.msg);
        } else if (body) setVal(body, r.msg || r.content);
        st.innerHTML = old;
      } catch (e) { st.innerHTML = old + ' <span style="color:#c0392b">تعذّر التوليد، حاول مرة أخرى</span>'; }
    });
    box.querySelector('#ta-gl').appendChild(go);
    box.querySelector('#ta-gw').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
  }

  // ---------- المزامنة (قراءة فقط) ----------
  const LK = 'taameem_last';
  const lastTxt = () => { const t = +localStorage[LK] || 0; return t ? 'آخر مزامنة ' + new Date(t).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : 'لم تتم مزامنة بعد'; };
  const tpost = (p, data) => {
    const jwt = localStorage.jwt || (JSON.parse(localStorage.user || '{}').jwt);
    const a = (localStorage.api || 'https://server.tahdir.net').replace(/"/g, '');
    return fetch(a + p, { method: 'POST', body: new URLSearchParams(Object.assign({ jwt }, data || {})) }).then(r => r.json());
  };
  let busy = false;
  async function sync(manual) {
    if (!TK || busy) return; busy = true;
    try {
      if (manual || showBadge()) setBadge('جارٍ المزامنة…');
      const L = await tpost('/user/mails/list');
      if (L.status != 100) throw new Error('list');
      const mails = (L.response || []).slice(0, 60), out = [];
      const tl = await tpost('/user/teachers/list').catch(() => null);
      const T = (tl && tl.response) || [], byNum = {};
      T.forEach(t => { byNum[t.number] = t; });
      for (const m of mails) {
        const d = await tpost('/user/mails/status', { id: m._id });
        if (d.status != 100) continue;
        out.push({ id: m._id, t: m.title, d: m.date, f: m.file || '', c: String((d.response.mail || {}).content || '').slice(0, 1500),
          sent: m.sent, seen: m.seen, signed: m.signed, replied: m.replied,
          p: (d.response.teachers || []).map(x => ({ n: x.name, s: x.seen_at || null, g: x.signed_at || null, r: x.replied_at || null, rt: String(x.reply || '').slice(0, 300) })) });
      }
      // من قائمة المعلمين: الاسم والجوال والعمل الحالي فقط (لا هويات ولا كلمات مرور)
      const staff = T.map(t => ({ n: t.name, ph: String(t.phone || '').replace(/\D/g, ''), job: t.current_job || '' }));
      const r = await api('/api/sync', { method: 'POST', body: JSON.stringify({ v: VER, mails: out, staff }) });
      if (!r.ok) throw new Error(r.error || 'sync');
      localStorage[LK] = Date.now();
      if (manual || showBadge()) setBadge(lastTxt() + ' · ' + out.length + ' تعميم', true);
    } catch (e) {
      if (manual || showBadge()) setBadge('تعذّرت المزامنة (' + e.message + ')', true);
    } finally { busy = false; }
  }

  new MutationObserver(() => { clearTimeout(scan.t); scan.t = setTimeout(scan, 300); }).observe(document.documentElement, { childList: true, subtree: true });
  loadCustom(); scan();
  // مزامنة تلقائية: عند الفتح إذا مضى أكثر من 10 دقائق، ثم كل 10 دقائق ما دامت الصفحة مفتوحة
  const due = () => Date.now() - (+localStorage[LK] || 0) > 10 * 60e3;
  if (TK) { setTimeout(() => due() && sync(false), 4000); setInterval(() => due() && sync(false), 60e3); }
})();
