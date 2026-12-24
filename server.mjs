// اسأل بدليل — سيرفر Node بدون أي مكتبات خارجية.
// التشغيل: node server.mjs
// متغيرات البيئة: GEMINI_API_KEY (إجباري للإجابات الذكية)، ADMIN_PASSWORD (لوحة الإدارة)،
// GEMINI_MODEL (اختياري)، PORT (اختياري)، DATA_DIR (اختياري لتخزين الأسئلة).

import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.join(__dirname, 'index.html');
const PORT = Number(process.env.PORT || 3000);
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash']
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i);
const GEMINI_BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com';
const STORE_DIR = process.env.DATA_DIR || __dirname;
const STORE_PATH = path.join(STORE_DIR, 'store.json');

const BUNDLE = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'data.json.gz'))).toString('utf8'));
const QURAN = { surahs: BUNDLE.surahs, ayahs: BUNDLE.ayahs };
const TAFSIR = BUNDLE.tafsir;
const HADITH = BUNDLE.hadith;
const LIB = BUNDLE.library;
const CURATED_HADITH = BUNDLE.curatedHadith;

const COLL = {
    bukhari: 'صحيح البخاري',
    muslim: 'صحيح مسلم',
    abudawud: 'سنن أبي داود',
    tirmidhi: 'سنن الترمذي',
    nasai: 'سنن النسائي',
    ibnmajah: 'سنن ابن ماجه',
};

const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
export function norm(s) {
    return (s || '')
        .replace(DIAC, '')
        .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064A')
        .replace(/\u0629/g, '\u0647')
        .replace(/\u0624/g, '\u0648')
        .replace(/\u0626/g, '\u064A')
        .replace(/[^\u0621-\u064A0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
export function loose(s) {
    return norm(s).replace(/[\u0627\u0648\u0649\u064A]/g, '').replace(/\s+/g, ' ').trim();
}
const STOP = new Set(
    'ما هل حكم في عن من علي الى إلى هو هي انا أنا يا و او أو ايه إيه لو كان كانت كيف ازاي إزاي ليه ليش امتي متى ان أن التي الذي مع ده دي بس ممكن عايز اعرف أعرف اقول أقول قول لي فيه فيها بيه عليها عليه اكون أكون يعمل بتاع ازاى شي شيء'.split(' ')
);
function tokens(q) {
    return norm(q).split(' ').filter((t) => t.length > 1 && !STOP.has(t));
}

const QN = QURAN.ayahs.map((s) => s.map((a) => norm(a)));
const QL = QN.map((s) => s.map((a) => loose(a)));
const HN = HADITH.map((h) => norm(h[3]));
const HL = HN.map((a) => loose(a));
const LIB_NORM = LIB.map((e) => ({ e, hay: norm(e.title + ' ' + (e.keys || []).join(' ') + ' ' + e.answer) }));

export function searchQuran(q, limit = 4) {
    const tk = tokens(q);
    if (!tk.length) return [];
    let total = 0;
    const w = tk.map((t) => {
        const lt = loose(t);
        let df = 0;
        for (let s = 0; s < QN.length; s++) {
            const arr = QN[s];
            for (let a = 0; a < arr.length; a++) {
                if (arr[a].includes(t) || (lt.length >= 2 && QL[s][a].includes(lt))) { df++; break; }
            }
        }
        const idf = Math.log(6236 / (df + 1));
        total += idf;
        return { t, lt, idf };
    });
    if (total <= 0) return [];
    const out = [];
    for (let s = 0; s < QN.length; s++) {
        for (let a = 0; a < QN[s].length; a++) {
            let score = 0;
            for (const x of w) {
                if (QN[s][a].includes(x.t) || (x.lt.length >= 2 && QL[s][a].includes(x.lt))) score += x.idf;
            }
            if (score >= total * 0.45) out.push({ s: s + 1, a: a + 1, score });
        }
    }
    out.sort((x, y) => y.score - x.score || x.s - y.s || x.a - y.a);
    return out.slice(0, limit).map((r) => ({
        s: r.s, a: r.a,
        text: QURAN.ayahs[r.s - 1][r.a - 1],
        tafsir: TAFSIR[r.s + ':' + r.a] || '',
        surah: QURAN.surahs[r.s - 1],
        url: 'https://quran.com/' + r.s + '/' + r.a,
    }));
}

export function searchHadith(q, limit = 6) {
    const tk = tokens(q);
    if (!tk.length) return [];
    let total = 0;
    const w = tk.map((t) => {
        const lt = loose(t);
        let df = 0;
        for (let i = 0; i < HN.length; i++) {
            if (HN[i].includes(t) || (lt.length >= 2 && HL[i].includes(lt))) df++;
        }
        const idf = Math.log(HN.length / (df + 1));
        total += idf;
        return { t, lt, idf };
    });
    if (total <= 0) return [];
    const scored = [];
    for (let i = 0; i < HN.length; i++) {
        let score = 0;
        for (const x of w) {
            if (HN[i].includes(x.t) || (x.lt.length >= 2 && HL[i].includes(x.lt))) score += x.idf;
        }
        if (score >= total * 0.5) scored.push({ i, score });
    }
    scored.sort((a, b) => b.score - a.score || HN[a.i].length - HN[b.i].length);
    const seen = new Set();
    const out = [];
    for (const r of scored) {
        const h = HADITH[r.i];
        const key = h[0] + ':' + norm(h[3]).slice(0, 60);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
            c: h[0], collection: COLL[h[0]] || h[0], n: h[1], grade: h[2] || '', text: h[3],
            url: 'https://sunnah.com/' + h[0] + ':' + h[1],
        });
        if (out.length >= limit) break;
    }
    return out;
}

export function matchCurated(q, extra = []) {
    const qn = norm(q);
    const tk = tokens(q);
    if (!qn) return null;
    let best = null;
    const all = LIB_NORM.concat(extra.map((e) => ({ e, hay: norm(e.title + ' ' + (e.keys || []).join(' ') + ' ' + e.answer) })));
    for (const item of all) {
        const e = item.e;
        const keyHit = (e.keys || []).some((k) => qn.includes(norm(k)));
        const hits = tk.filter((t) => item.hay.includes(t)).length;
        const ratio = tk.length ? hits / tk.length : 0;
        const score = (keyHit ? 2 : 0) + ratio;
        const strong = keyHit || (tk.length > 0 && ratio >= 0.8);
        if (strong && (!best || score > best.score)) best = { entry: e, score };
    }
    return best ? best.entry : null;
}

function evidenceForEntry(e) {
    const ayahs = (e.ayah || []).map((pair) => {
        const s = pair[0], a = pair[1];
        return {
            s, a, text: (QURAN.ayahs[s - 1] || [])[a - 1] || '', tafsir: TAFSIR[s + ':' + a] || '',
            surah: QURAN.surahs[s - 1], url: 'https://quran.com/' + s + '/' + a,
        };
    }).filter((x) => x.text);
    const hadiths = (e.hadith || []).map((pair) => {
        const c = pair[0], n = String(pair[1]);
        const cur = CURATED_HADITH[c + ':' + n];
        if (cur) return { c, collection: cur.c, n, grade: cur.g || '', text: cur.t, url: cur.url };
        const row = HADITH.find((h) => h[0] === c && h[1] === n);
        return row ? { c, collection: COLL[c], n, grade: row[2], text: row[3], url: 'https://sunnah.com/' + c + ':' + n } : null;
    }).filter(Boolean);
    return { ayahs, hadiths };
}

function loadStore() {
    try { return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')); } catch { return { questions: [], answers: [] }; }
}
let STORE = loadStore();
function saveStore() {
    try {
        fs.mkdirSync(STORE_DIR, { recursive: true });
        fs.writeFileSync(STORE_PATH, JSON.stringify(STORE, null, 1), 'utf8');
        return true;
    } catch (e) {
        console.error('store save failed', e.message);
        return false;
    }
}
function addQuestion(q) {
    const nq = norm(q);
    if (!nq) return;
    if (STORE.questions.some((x) => norm(x.q) === nq)) return;
    STORE.questions.unshift({ q, at: new Date().toISOString() });
    STORE.questions = STORE.questions.slice(0, 500);
    saveStore();
}
function publishedAnswers() {
    return STORE.answers.map((a) => ({
        id: a.id, title: a.title, keys: a.keys || [], answer: a.answer,
        ayah: a.ayah || [], hadith: a.hadith || [], note: a.note || '', scholar: a.scholar ? 1 : 0,
    }));
}

const SYSTEM_PROMPT = [
    'أنت مساعد يجيب على أسئلة عن الإسلام بالعربية فقط.',
    'قواعد صارمة:',
    '1) لا تستخدم أي معلومة من معرفتك العامة. استخدم فقط النصوص المرفقة في "الأدلة".',
    '2) كل جملة فيها حكم أو معلومة لازم يتبعها مرجع من الأدلة بنفس الشكل: [Q:سورة:آية] للقرآن أو [H:المجموعة:رقم] للحديث.',
    '3) لو الأدلة مش كفاية للإجابة، اكتب: "الأدلة المتاحة مش كافية للإجابة على السؤال ده، والأفضل تسأل عالمًا." وما تخترعش إجابة.',
    '4) لو السؤال فيه خلاف بين المذاهب، اذكر إن المسألة خلافية واذكر موضع الخلاف باختصار من الأدلة.',
    '5) الجواب يكون من ٣ إلى ٦ جمل، واضح وبسيط، من غير حشو.',
    '6) لا تكتب أي مرجع مش موجود في الأدلة.',
].join('\n');

async function callGemini(question, evidence) {
    const blocks = [];
    for (const v of evidence.ayahs) {
        blocks.push('[Q:' + v.s + ':' + v.a + '] سورة ' + v.surah + ' الآية ' + v.a + ': ' + v.text + (v.tafsir ? '\nالتفسير الميسّر: ' + v.tafsir : ''));
    }
    for (const h of evidence.hadiths) {
        blocks.push('[H:' + h.c + ':' + h.n + '] ' + h.collection + ' حديث ' + h.n + (h.grade ? ' (' + h.grade + ')' : '') + ': ' + h.text);
    }
    const user = 'السؤال: ' + question + '\n\nالأدلة:\n' + blocks.join('\n\n');
    let lastErr = '';
    for (const model of MODELS) {
        try {
            const res = await fetch(
                GEMINI_BASE + '/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(GEMINI_KEY),
                {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                        contents: [{ role: 'user', parts: [{ text: user }] }],
                        generationConfig: { temperature: 0.15, maxOutputTokens: 900, topP: 0.9 },
                    }),
                }
            );
            const data = await res.json();
            if (!res.ok) {
                lastErr = (data && data.error && data.error.message) || ('HTTP ' + res.status);
                if (res.status === 404) continue;
                return { ok: false, error: lastErr, model };
            }
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const text = parts.map((p) => p.text || '').join('').trim();
            if (!text) { lastErr = 'empty'; continue; }
            return { ok: true, text, model };
        } catch (e) {
            lastErr = e.message;
        }
    }
    return { ok: false, error: lastErr || 'no model available' };
}

function validateCitations(text, evidence) {
    const qok = new Set(evidence.ayahs.map((v) => 'Q:' + v.s + ':' + v.a));
    const hok = new Set(evidence.hadiths.map((h) => 'H:' + h.c + ':' + h.n));
    const cited = [...text.matchAll(/\[(Q|H):([^\]]{1,40})\]/g)].map((m) => m[1] + ':' + m[2].trim());
    const bad = cited.filter((c) => (c.startsWith('Q:') ? !qok.has(c) : !hok.has(c)));
    return { cited: [...new Set(cited)], bad, ok: cited.length > 0 && bad.length === 0 };
}

const RL = new Map();
function rateLimited(ip) {
    const now = Date.now();
    const rec = RL.get(ip) || { t: now, n: 0 };
    if (now - rec.t > 3600000) { rec.t = now; rec.n = 0; }
    rec.n++;
    RL.set(ip, rec);
    return rec.n > 60;
}

function json(res, code, obj) {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(obj));
}
function readBody(req) {
    return new Promise((resolve) => {
        let d = '';
        req.on('data', (c) => { d += c; if (d.length > 200000) d = d.slice(0, 200000); });
        req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch { resolve({}); } });
        req.on('error', () => resolve({}));
    });
}
const isAdmin = (req) => Boolean(ADMIN_PASSWORD) && req.headers['x-admin'] === ADMIN_PASSWORD;

async function handleAsk(req, res, body) {
    const question = String(body.question || '').trim().slice(0, 500);
    if (!question) return json(res, 400, { error: 'اكتب السؤال الأول' });
    const ip = req.socket.remoteAddress || 'x';
    if (rateLimited(ip)) return json(res, 429, { error: 'عدد الأسئلة كتير في وقت قصير. جرّب بعد شوية.' });

    const curated = matchCurated(question, publishedAnswers());
    if (curated) {
        const ev = evidenceForEntry(curated);
        return json(res, 200, {
            mode: 'curated', answer: curated.answer, title: curated.title,
            note: curated.note || '', scholar: Boolean(curated.scholar),
            quran: ev.ayahs, hadith: ev.hadiths,
        });
    }

    const quran = searchQuran(question, 4);
    const hadith = searchHadith(question, 6);
    const weak = quran.length === 0 && hadith.length === 0;

    if (!GEMINI_KEY || weak) {
        addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran, hadith,
            answer: weak ? '' : 'دي أقرب النصوص اللي لقيتها لسؤالك، والنصوص نفسها هي الدليل.',
            notice: weak
                ? 'مفيش نصوص قريبة من سؤالك في القرآن ولا في كتب السنة المتاحة، والسؤال ده محتاج عالم.'
                : 'الإجابة المكتوبة بالموديل مش مفعّلة على النسخة دي، فبنعرض لك النصوص اللي اتلقّت. ولو المسألة فيها تفصيل فقهي، اسأل عالمًا.',
        });
    }

    const ai = await callGemini(question, { ayahs: quran, hadiths: hadith });
    if (!ai.ok) {
        addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran, hadith,
            answer: 'دي أقرب النصوص اللي لقيتها لسؤالك.',
            notice: 'الموديل مش متاح دلوقتي (' + ai.error + '). النصوص معروضة زي ما هي، والسؤال اتسجل في لوحة الإدارة.',
        });
    }
    const v = validateCitations(ai.text, { ayahs: quran, hadiths: hadith });
    if (!v.ok) {
        addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran, hadith,
            answer: 'دي أقرب النصوص اللي لقيتها لسؤالك.',
            notice: 'إجابة الموديل اتلغت لأنها استشهدت بمرجع مش موجود في النصوص اللي اتلقّت، والسؤال اتسجل في لوحة الإدارة.',
            rejected: ai.text,
        });
    }
    return json(res, 200, {
        mode: 'ai', answer: ai.text, question, quran, hadith, model: ai.model,
        notice: 'الإجابة دي مكتوبة من النصوص اللي تحت بس، وكل مرجع فيها موجود في النصوص. ولو المسألة شخصية أو خلافية، اسأل عالمًا.',
    });
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    try {
        if (url.pathname === '/api/ask' && req.method === 'POST') return handleAsk(req, res, await readBody(req));
        if (url.pathname === '/api/quran') return json(res, 200, { results: searchQuran(url.searchParams.get('q') || '', 12) });
        if (url.pathname === '/api/hadith') return json(res, 200, { results: searchHadith(url.searchParams.get('q') || '', 12) });
        if (url.pathname === '/api/login' && req.method === 'POST') {
            const b = await readBody(req);
            if (!ADMIN_PASSWORD) return json(res, 400, { error: 'مفيش كلمة سر متظبطة على السيرفر (ADMIN_PASSWORD).' });
            return json(res, b.password === ADMIN_PASSWORD ? 200 : 401, { ok: b.password === ADMIN_PASSWORD });
        }
        if (url.pathname === '/api/questions') {
            if (!isAdmin(req)) return json(res, 401, { error: 'unauthorized' });
            return json(res, 200, { questions: STORE.questions, answers: STORE.answers.length });
        }
        if (url.pathname === '/api/answer' && req.method === 'POST') {
            if (!isAdmin(req)) return json(res, 401, { error: 'unauthorized' });
            const b = await readBody(req);
            const ayah = String(b.ayahs || '').split(/[,،\s]+/).filter(Boolean).map((p) => {
                const m = p.match(/^(\d{1,3})[:：](\d{1,3})$/);
                if (!m) return null;
                const s = Number(m[1]), a = Number(m[2]);
                return (QURAN.ayahs[s - 1] || [])[a - 1] ? [s, a] : null;
            }).filter(Boolean);
            const hadith = String(b.hadiths || '').split(/[,،\s]+/).filter(Boolean).map((p) => {
                const m = p.toLowerCase().match(/^(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah)[:：](.+)$/);
                if (!m) return null;
                return HADITH.some((h) => h[0] === m[1] && h[1] === m[2].trim()) ? [m[1], m[2].trim()] : null;
            }).filter(Boolean);
            if (!b.question || !b.answer) return json(res, 400, { error: 'السؤال والجواب مطلوبين' });
            if (!ayah.length && !hadith.length) return json(res, 400, { error: 'لازم دليل واحد على الأقل: آية أو حديث بمرجع صحيح' });
            const entry = {
                id: 'a' + Date.now(), title: String(b.title || b.question).slice(0, 120),
                keys: String(b.question).split(/\s+/).slice(0, 12),
                answer: String(b.answer).slice(0, 2000), ayah, hadith,
                note: String(b.note || '').slice(0, 800), scholar: Boolean(b.scholar),
                at: new Date().toISOString(),
            };
            STORE.answers.unshift(entry);
            STORE.questions = STORE.questions.filter((x) => norm(x.q) !== norm(b.question));
            const saved = saveStore();
            return json(res, 200, { ok: true, saved, entry });
        }

        if (url.pathname === '/' || url.pathname === '/index.html') {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
            fs.createReadStream(INDEX).pipe(res);
            return;
        }
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('مش موجود');
    } catch (e) {
        console.error(e);
        json(res, 500, { error: 'حصل خطأ في السيرفر' });
    }
});

server.listen(PORT, () => {
    console.log('اسأل بدليل شغال على http://localhost:' + PORT);
    console.log('القرآن: ' + QURAN.ayahs.length + ' سورة، التفسير: ' + Object.keys(TAFSIR).length + ' آية، الأحاديث: ' + HADITH.length);
    console.log('الموديل: ' + (GEMINI_KEY ? 'مفعّل' : 'مش مفعّل (GEMINI_API_KEY مش موجود)'));
    console.log('لوحة الإدارة: ' + (ADMIN_PASSWORD ? 'مفعّلة' : 'مقفولة (ADMIN_PASSWORD مش موجود)'));
});
