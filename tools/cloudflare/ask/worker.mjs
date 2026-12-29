import { DurableObject } from 'cloudflare:workers';
// kigyo-ask: 相関図の質問欄の「AIの部分」(Cloudflare Workers AI の無料枠だけで動く)。2026/12/29
// ・事実は持たない。やることは「質問の読み取り(名前と種類のJSON)」だけ。答えの文章は書かせない(2026/12/29の試験で、要約を書かせると数字の単位の取り違えが出たため)
// ・質問の中身は保存しない(カウンターだけ。IPは日ごとの塩つきハッシュにして保存)
// ・回数の上限: 1人1時間12回 / 全体で1日300回。上限・枠切れ・エラーのときは ok:false を返し、ブラウザは検索だけの答えに戻る
const ALLOW = ['https://kigyo-relmap.yuma-takeshita.workers.dev'];
const MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const PER_IP_HOUR = 12, GLOBAL_DAY = 300;
const J = (o, origin, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'access-control-allow-origin': origin || ALLOW[0], 'vary': 'origin' } });

async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
}
// 回数のカウンター: Durable Object(SQLite)1つ。D1は無料の数の上限(10個)に達しているので使わない
export class Meter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS meter(k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)');
  }
  async bump(key, limit) {
    const r = this.sql.exec('INSERT INTO meter(k,n,t) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n', key, Date.now()).one();
    if (r.n === 1 && key[0] === 'g') this.sql.exec('DELETE FROM meter WHERE t < ?', Date.now() - 3 * 86400000);  // 古いカウンターを掃除
    return r.n <= limit;
  }
}
const bump = (env, key, limit) => env.METER.get(env.METER.idFromName('meter')).bump(key, limit);
const PARSE = `あなたは質問の読み取り係です。日本語の質問を読み、次のJSONだけを出力します(説明は書かない)。
{"names":["質問に書かれている会社名・人名(質問の表記のまま。最大3つ)"],"intent":"out_invest|in_invest|move|member|deal|conflict|pair|summary"}
intent: out_invest=その会社/人が出資・投資・保有している先, in_invest=その会社への出資者・株主, move=移籍・出身, member=役員・在籍・創業, deal=取引・提携・契約, conflict=対立・訴訟, pair=2者の関係, summary=それ以外。
質問に書かれていない名前は絶対に書かない。`;
export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '';
    const ok = ALLOW.includes(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: {
      'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    const u = new URL(req.url);
    if (u.pathname !== '/ask' || req.method !== 'POST') return new Response('Not Found', { status: 404 });
    if (!ok) return J({ ok: false, reason: 'origin' }, ALLOW[0], 403);
    let b; try { b = await req.json() } catch (e) { return J({ ok: false, reason: 'bad' }, origin, 400) }
    const q = String(b.q || '').slice(0, 200).trim();
    if (!q || b.mode !== 'parse') return J({ ok: false, reason: 'bad' }, origin, 400);
    try {
      const day = new Date().toISOString().slice(0, 10), hour = new Date().toISOString().slice(0, 13);
      const ip = await sha((req.headers.get('cf-connecting-ip') || 'x') + day + 'ask');
      if (!(await bump(env, 'g:' + day, +env.GLOBAL_DAY || GLOBAL_DAY)) || !(await bump(env, 'i:' + hour + ':' + ip, +env.PER_IP_HOUR || PER_IP_HOUR)))
        return J({ ok: false, reason: 'limit' }, origin);
      const messages = [{ role: 'system', content: PARSE }, { role: 'user', content: q }];
      const r = await env.AI.run(MODEL, { messages, max_tokens: 120, temperature: 0 });
      let raw = r && (r.response !== undefined ? r.response : r.result);
      if (raw && typeof raw === 'object') raw = JSON.stringify(raw);   // JSONで答えたときは文字にする
      const text = String(raw || '').trim();
      if (!text) return J({ ok: false, reason: 'empty' }, origin);
      return J({ ok: true, text }, origin);
    } catch (e) {
      return J({ ok: false, reason: 'error'}, origin);   // 枠切れ(無料枠は超えるとエラーで止まる)もここ
    }
  },
};
