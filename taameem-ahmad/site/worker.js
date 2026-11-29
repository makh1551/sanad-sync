// sk-22.wasl.uk — «تعاميم المدرسة» · لوحة التعاميم + خلفية أداة «تعاميم أحمد» + تغذية سند
const RAW = 'https://raw.githubusercontent.com/makh1551/sanad-sync/main/taameem-ahmad/site/';
async function asset(name, type, ctx) {
  const cache = caches.default, key = new Request('https://sk-22.wasl.uk/__asset/' + name);
  let r = await cache.match(key);
  if (!r) { const g = await fetch(RAW + name, { cf: { cacheTtl: 60 } }); if (!g.ok) return new Response('تعذّر تحميل الصفحة، حاول بعد قليل', { status: 502 });
    r = new Response(g.body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=60' } }); ctx.waitUntil(cache.put(key, r.clone())); }
  return r;
}
const VER = "1.5.0";
const GROUPS = [{"t": "معلمو السلمي", "re": "معلم", "re2": "السلمي"}, {"t": "معلمو الملك خالد", "re": "معلم", "re2": "خالد"}, {"t": "إداريو السلمي", "re": "اداري|ادراي", "re2": "السلمي"}, {"t": "إداريو الملك خالد", "re": "اداري|ادراي", "re2": "خالد"}, {"t": "كل المعلمين", "re": "معلم"}, {"t": "كل الإداريين", "re": "اداري|ادراي"}, {"t": "القيادة", "re": "مدير|وكيل"}, {"t": "الوكلاء", "re": "وكيل"}, {"t": "الموجهون ورائد النشاط", "re": "موجه|رائد"}, {"t": "المدير", "re": "مدير"}];
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' } });
const norm = s => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const nameOf = n => String(n || '').replace(/\(.*$/, '').trim();
const roleOf = n => { const m = String(n || '').match(/\(([^)]*)\)/); return norm(m ? m[1] : ''); };
const inG = (g, n) => { const r = roleOf(n); return new RegExp(g.re).test(r) && (!g.re2 || new RegExp(g.re2).test(r)); };
const NPH = v => { let p = String(v || '').replace(/\D/g, ''); if (p.startsWith('00')) p = p.slice(2); if (p.startsWith('05')) p = '966' + p.slice(1); else if (p.startsWith('5') && p.length === 9) p = '966' + p; return /^9665\d{8}$/.test(p) ? p : ''; };
const CORS = { 'access-control-allow-origin': 'https://s.tahdir.net', 'access-control-allow-headers': 'content-type,x-sync', 'access-control-allow-methods': 'GET,POST,OPTIONS' };

async function kvGet(env, k) { const r = await env.DB.prepare('SELECT v FROM kv WHERE k=?').bind(k).first(); return r ? r.v : null; }
async function kvSet(env, k, v) { await env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, String(v)).run(); }
async function syncToken(env) { let t = await kvGet(env, 'sync_token'); if (!t) { const a = new Uint8Array(16); crypto.getRandomValues(a); t = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); await kvSet(env, 'sync_token', t); } return t; }
async function pinOk(env, req) { const p = req.headers.get('x-pin') || ''; const saved = (await kvGet(env, 'pin')) || env.PIN || ''; return !!p && p === saved; }
async function syncOk(env, req) { const t = req.headers.get('x-sync') || ''; return !!t && t === (await syncToken(env)); }

async function groupsAll(env) { const R = (await env.DB.prepare('SELECT name,names FROM groups ORDER BY name').all()).results || []; const o = {}; R.forEach(r => { try { o[r.name] = JSON.parse(r.names) } catch (e) { } }); return o; }

// مجموعات متغيرة: منسوبو كل مدرسة، المعلمون حسب المادة (من الجدول المدرسي في sk-7)، المتأخرون عن التوقيع
const WW = s => norm(String(s || '').replace(/\(.*?\)/g, ' ').replace(/[–—-].*$/, '')).split(/\s+/).filter(Boolean).map(x => x.replace(/^ال/, ''));
function same(a, b) { let A = WW(a), B = WW(b); if (A.length < 2 || B.length < 2 || A[0] !== B[0]) return false; if (A.length > B.length) { const z = A; A = B; B = z; } return A.every(x => B.includes(x)); }
const SUBJ = { 'قرآن حفظ': 'معلمو القرآن', 'لغتي': 'معلمو لغتي', 'رياضيات': 'معلمو الرياضيات', 'علوم': 'معلمو العلوم', 'إنجليزي': 'معلمو الإنجليزي', 'اجتماعيات': 'معلمو الاجتماعيات', 'رقمية': 'معلمو المهارات الرقمية', 'حياتية': 'معلمو المهارات الحياتية', 'بدنية': 'معلمو البدنية', 'فنية': 'معلمو الفنية' };
async function dynGroups(env) {
  const S = ((await env.DB.prepare('SELECT n FROM staff').all()).results || []).map(r => r.n);
  const o = { 'منسوبو السلمي': [], 'منسوبو الملك خالد': [] };
  let T = [];
  if (env.DBI) { try { T = (await env.DBI.prepare("SELECT tenant,json_extract(data,'$.name') n,json_extract(data,'$.subject') s FROM docs WHERE col='teachers'").all()).results || []; } catch (e) { } }
  for (const n of S) {
    const r = roleOf(n), t = T.find(x => same(x.n, n));
    const sch = /السلمي/.test(r) ? 's' : /خالد/.test(r) ? 'k' : t ? (t.tenant === 'salami' ? 's' : 'k') : '';
    if (sch === 's') o['منسوبو السلمي'].push(nameOf(n)); else if (sch === 'k') o['منسوبو الملك خالد'].push(nameOf(n));
    if (t && SUBJ[t.s] && /معلم/.test(r)) (o[SUBJ[t.s]] = o[SUBJ[t.s]] || []).push(nameOf(n));
  }
  const C = (await env.DB.prepare('SELECT p FROM circ').all()).results || [], cnt = {};
  C.forEach(c => { try { JSON.parse(c.p).forEach(x => { if (!x.g) cnt[x.n] = (cnt[x.n] || 0) + 1; }); } catch (e) { } });
  o['المتأخرون عن التوقيع (3+)'] = Object.keys(cnt).filter(k => cnt[k] >= 3).sort((a, b) => cnt[b] - cnt[a]).map(nameOf);
  const subj = Object.values(SUBJ).filter(k => o[k]).sort((a, b) => o[b].length - o[a].length), out = { 'منسوبو السلمي': o['منسوبو السلمي'], 'منسوبو الملك خالد': o['منسوبو الملك خالد'] };
  subj.forEach(k => out[k] = o[k]); out['المتأخرون عن التوقيع (3+)'] = o['المتأخرون عن التوقيع (3+)'];
  return out;
}

// ملخص مضغوط لسند في KV المشترك (JAH)
async function pushSanad(env) {
  if (!env.JAH) return;
  const R = (await env.DB.prepare('SELECT id,t,d,f,sent,seen,signed,replied,p FROM circ ORDER BY d DESC LIMIT 25').all()).results || [];
  const items = R.map(r => { let P = []; try { P = JSON.parse(r.p) } catch (e) { } return { id: r.id, t: r.t, d: r.d, f: r.f, sent: r.sent, seen: r.seen, signed: r.signed, replied: r.replied, un: P.filter(x => !x.g).map(x => x.n), no: P.filter(x => !x.s).map(x => x.n) }; });
  await env.JAH.put('taameem', JSON.stringify({ at: Date.now(), items }));
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (p === '/' || p === '/index.html') { const r = await asset('app.html', 'text/html;charset=utf-8', ctx); return new Response(r.body, { status: r.status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } }); }
    if (p === '/live.js') { const r = await asset('live.js', 'application/javascript;charset=utf-8', ctx); return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/javascript;charset=utf-8', 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } }); }
    if (p === '/tool.zip') { const r = await asset('tool.zip', 'application/zip', ctx); return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="taameem-ahmad.zip"' } }); }
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /');

    // ----- واجهة الأداة (رمز المزامنة) -----
    if (p === '/api/sync' && req.method === 'POST') {
      if (!(await syncOk(env, req))) return J({ error: 'رمز الربط غير صحيح' }, 401);
      const b = await req.json().catch(() => ({}));
      const st = [];
      for (const m of (b.mails || []).slice(0, 80)) {
        if (!m.id || !m.t) continue;
        const P = (m.p || []).map(x => ({ n: String(x.n || '').slice(0, 120), s: x.s || null, g: x.g || null, r: x.r || null, rt: String(x.rt || '').slice(0, 300) }));
        st.push(env.DB.prepare('INSERT INTO circ(id,t,d,f,c,sent,seen,signed,replied,p,upd) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET t=excluded.t,d=excluded.d,f=excluded.f,c=excluded.c,sent=excluded.sent,seen=excluded.seen,signed=excluded.signed,replied=excluded.replied,p=excluded.p,upd=excluded.upd')
          .bind(String(m.id), String(m.t).slice(0, 300), String(m.d || ''), String(m.f || ''), String(m.c || '').slice(0, 1500), +m.sent || 0, +m.seen || 0, +m.signed || 0, +m.replied || 0, JSON.stringify(P), Date.now()));
      }
      // التعاميم المحذوفة من التحضير الذكي تُحذف هنا أيضاً
      const ids = (b.mails || []).map(m => String(m.id)).filter(Boolean);
      if (ids.length) st.push(env.DB.prepare('DELETE FROM circ WHERE id NOT IN (' + ids.map(() => '?').join(',') + ')').bind(...ids));
      if (Array.isArray(b.staff) && b.staff.length) {
        st.push(env.DB.prepare('DELETE FROM staff'));
        for (const s of b.staff.slice(0, 300)) if (s.n) st.push(env.DB.prepare('INSERT OR REPLACE INTO staff(n,ph,job) VALUES(?,?,?)').bind(String(s.n).slice(0, 120), NPH(s.ph), String(s.job || '').slice(0, 60)));
      }
      st.push(env.DB.prepare("INSERT INTO kv(k,v) VALUES('sync_at',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(Date.now())));
      if (st.length) await env.DB.batch(st);
      await pushSanad(env);
      return new Response(JSON.stringify({ ok: true, n: ids.length }), { headers: Object.assign({ 'content-type': 'application/json' }, CORS) });
    }
    if (p === '/api/groups') {
      const viaSync = await syncOk(env, req), viaPin = !viaSync && await pinOk(env, req);
      const H = Object.assign({ 'content-type': 'application/json' }, CORS);
      if (!viaSync && !viaPin) return new Response(JSON.stringify({ error: 'auth' }), { status: 401, headers: H });
      if (req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (b.del) await env.DB.prepare('DELETE FROM groups WHERE name=?').bind(String(b.del)).run();
        else if (b.name && Array.isArray(b.names) && b.names.length) await env.DB.prepare('INSERT OR REPLACE INTO groups(name,names) VALUES(?,?)').bind(String(b.name).slice(0, 60), JSON.stringify(b.names.map(x => nameOf(x)).slice(0, 200))).run();
      }
      return new Response(JSON.stringify({ groups: await groupsAll(env), dyn: await dynGroups(env) }), { headers: H });
    }

    // ----- واجهة اللوحة (الرمز PIN) -----
    if (p.startsWith('/api/')) {
      if (!(await pinOk(env, req))) return J({ error: 'pin' }, 401);
      if (p === '/api/data') {
        const C = (await env.DB.prepare('SELECT id,t,d,f,sent,seen,signed,replied,p FROM circ ORDER BY d DESC').all()).results || [];
        const S = (await env.DB.prepare('SELECT n,ph,job FROM staff').all()).results || [];
        const L = (await env.DB.prepare('SELECT at,title,grp,n FROM log ORDER BY at DESC LIMIT 50').all()).results || [];
        const phones = {}; S.forEach(s => { if (s.ph) phones[norm(nameOf(s.n))] = 1; });
        return J({ ver: VER, syncAt: +(await kvGet(env, 'sync_at')) || 0, mails: C.map(c => Object.assign(c, { p: JSON.parse(c.p || '[]') })), staff: S.map(s => ({ n: s.n, job: s.job })), phones, groups: await groupsAll(env), dyn: await dynGroups(env), log: L });
      }
      if (p === '/api/pairtoken') return J({ token: await syncToken(env) });
      if (p === '/api/remind' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const c = await env.DB.prepare('SELECT id,t,p FROM circ WHERE id=?').bind(String(b.id || '')).first();
        if (!c) return J({ error: 'التعميم غير موجود' });
        const P = JSON.parse(c.p || '[]'), want = new Set((b.names || []).map(String));
        const S = (await env.DB.prepare('SELECT n,ph FROM staff').all()).results || [], ph = {}; S.forEach(s => { if (s.ph) ph[norm(nameOf(s.n))] = s.ph; });
        const text = String(b.text || '').slice(0, 1200); if (!text.trim()) return J({ error: 'نص الرسالة فارغ' });
        const Q = [], miss = [];
        for (const x of P) { if (x.g || !want.has(x.n)) continue; const to = ph[norm(nameOf(x.n))]; if (!to) { miss.push(nameOf(x.n)); continue; }
          Q.push({ to: [to], text: text.replace(/\{name\}/g, nameOf(x.n).split(' ')[0]).replace(/\{title\}/g, c.t) + '\n\n— سَنَد 🤝 · تعاميم المدرسة' }); }
        if (!Q.length) return J({ error: 'لا يوجد مستلم له جوال', missing: miss.length });
        if (!env.JAH) return J({ error: 'سند غير مربوط' });
        const old = JSON.parse(await env.JAH.get('taameem_q') || '[]');
        await env.JAH.put('taameem_q', JSON.stringify(old.concat(Q).slice(0, 300)));
        await env.DB.prepare('INSERT INTO log(at,cid,title,grp,n) VALUES(?,?,?,?,?)').bind(Date.now(), c.id, c.t, String(b.group || ''), Q.length).run();
        return J({ ok: true, queued: Q.length, missing: miss.length });
      }
      return J({ error: 'not found' }, 404);
    }
    return new Response('Not found', { status: 404 });
  }
};
