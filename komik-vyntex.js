/**
 * Komik Vyntex Full Scraper
 * Creator: IzzXd
 * Base: https://komik.vyntex.my.id
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */

const fs = require('fs');
const crypto = require('crypto');
const axios = require('axios');

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ _k[i % _k.length];
    return out.toString('utf8');
}

function _hd() {
    try {
        const src = fs.readFileSync(__filename, 'utf8');
        const m = src.match(/^\s*\/\*\*[\s\S]*?\*\//);
        if (!m) return '';
        const keys = ['Creator:', 'Saluran:', 'Note:'];
        const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
        const pick = keys.map(k => lines.find(l => l.startsWith(k)));
        if (pick.some(x => !x)) return '';
        return crypto.createHash('sha256').update(pick.join('')).digest('hex');
    } catch (_) {
        return '';
    }
}

function _ck() {
    const h = _hd();
    if (!h || h !== _ld()) throw new Error('ctx invalid');
}

const CREATOR = 'IzzXd';
const SALURAN = 'https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325';
const BASE_URL = 'https://komik.vyntex.my.id';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function formatSuccess(startTime, data) {
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: `${Date.now() - startTime}ms`,
        status: true,
        ...data
    };
}

function formatError(startTime, err) {
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: `${Date.now() - startTime}ms`,
        status: false,
        error: err && err.message ? err.message : String(err)
    };
}

function extractSlug(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
        try {
            const u = new URL(raw);
            const parts = u.pathname.split('/').filter(Boolean);
            return parts[parts.length - 1] || '';
        } catch (_) {
            return raw;
        }
    }
    return raw.replace(/^\/+|\/+$/g, '').split('/').pop() || '';
}

async function apiRequest(path, params = {}) {
    _ck();
    const res = await axios.get(`${BASE_URL}${path}`, {
        params,
        headers: {
            'User-Agent': UA,
            'Referer': `${BASE_URL}/`,
            'Accept': 'application/json, text/plain, */*'
        },
        timeout: 45000,
        validateStatus: () => true
    });
    if (res.status < 200 || res.status >= 300) {
        throw new Error(res.data?.error || res.data?.message || `HTTP ${res.status}`);
    }
    return res.data;
}

async function home(page = 1) {
    _ck();
    const startTime = Date.now();
    try {
        const data = await apiRequest('/api/home', { page: Number(page) || 1 });
        return formatSuccess(startTime, { data });
    } catch (err) {
        return formatError(startTime, err);
    }
}

async function search(query) {
    _ck();
    const startTime = Date.now();
    try {
        if (!query || !String(query).trim()) throw new Error('Query pencarian wajib diisi');
        const data = await apiRequest('/api/search', { q: String(query).trim() });
        return formatSuccess(startTime, { query: String(query).trim(), data });
    } catch (err) {
        return formatError(startTime, err);
    }
}

async function genre(slug, page = 1) {
    _ck();
    const startTime = Date.now();
    try {
        const clean = extractSlug(slug);
        if (!clean) throw new Error('Genre wajib diisi');
        const data = await apiRequest(`/api/genre/${encodeURIComponent(clean)}`, { page: Number(page) || 1 });
        return formatSuccess(startTime, { genre: clean, data });
    } catch (err) {
        return formatError(startTime, err);
    }
}

async function detail(slugOrUrl) {
    _ck();
    const startTime = Date.now();
    try {
        const slug = extractSlug(slugOrUrl);
        if (!slug) throw new Error('Slug atau URL komik wajib diisi');
        const data = await apiRequest(`/api/comic/${encodeURIComponent(slug)}`);
        return formatSuccess(startTime, { slug, data });
    } catch (err) {
        return formatError(startTime, err);
    }
}

async function chapter(slugOrUrl) {
    _ck();
    const startTime = Date.now();
    try {
        const slug = extractSlug(slugOrUrl);
        if (!slug) throw new Error('Slug atau URL chapter wajib diisi');
        let data;
        try {
            data = await apiRequest(`/api/chapter/${encodeURIComponent(slug)}`);
        } catch (_) {
            data = await apiRequest(`/api/chapter-fallback/${encodeURIComponent(slug)}`);
        }
        return formatSuccess(startTime, { slug, data });
    } catch (err) {
        return formatError(startTime, err);
    }
}

async function bulkDownload(slugOrUrl) {
    _ck();
    const startTime = Date.now();
    try {
        const det = await detail(slugOrUrl);
        if (!det.status) throw new Error(det.error);

        const chaptersRaw = det.data?.chapters || det.data?.chapterList || det.data?.list_chapter || [];
        const chapters = [];
        for (const ch of chaptersRaw) {
            const chSlug = extractSlug(ch.slug || ch.url || ch.link || ch.id);
            if (!chSlug) continue;
            const chRes = await chapter(chSlug);
            chapters.push({
                slug: chSlug,
                title: ch.title || ch.name || ch.chapter || chSlug,
                status: chRes.status,
                data: chRes.status ? chRes.data : null,
                error: chRes.status ? undefined : chRes.error
            });
        }

        return formatSuccess(startTime, {
            slug: det.slug,
            title: det.data?.title || det.data?.name || det.slug,
            total_chapters: chapters.length,
            chapters
        });
    } catch (err) {
        return formatError(startTime, err);
    }
}

function printUsage() {
    console.log(
        [
            'Usage:',
            ' node komik-vyntex.js home [page]',
            ' node komik-vyntex.js search "<query>"',
            ' node komik-vyntex.js genre "<genre_slug>" [page]',
            ' node komik-vyntex.js detail "<comic_slug_or_url>"',
            ' node komik-vyntex.js chapter "<chapter_slug_or_url>"',
            ' node komik-vyntex.js dl "<comic_slug_or_url>"'
        ].join('\n')
    );
}

async function main() {
    const [action, arg1, arg2] = process.argv.slice(2);
    if (action === 'home') {
        console.log(JSON.stringify(await home(arg1 || 1), null, 2));
        return;
    }
    if (action === 'search' && arg1) {
        console.log(JSON.stringify(await search(arg1), null, 2));
        return;
    }
    if (action === 'genre' && arg1) {
        console.log(JSON.stringify(await genre(arg1, arg2 || 1), null, 2));
        return;
    }
    if (action === 'detail' && arg1) {
        console.log(JSON.stringify(await detail(arg1), null, 2));
        return;
    }
    if (action === 'chapter' && arg1) {
        console.log(JSON.stringify(await chapter(arg1), null, 2));
        return;
    }
    if ((action === 'dl' || action === 'bulk') && arg1) {
        console.log(JSON.stringify(await bulkDownload(arg1), null, 2));
        return;
    }
    printUsage();
}

module.exports = {
    home,
    search,
    genre,
    detail,
    chapter,
    bulkDownload
};

if (require.main === module) {
    main();
}
