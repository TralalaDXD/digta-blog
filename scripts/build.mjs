/**
 * DIGTA Blog builder (tanpa dependensi).
 * content/artikel/*.md  ->  dist/artikel/<slug>/index.html + dist/index.html
 * Jalankan: node scripts/build.mjs
 */
import { readdir, readFile, writeFile, mkdir, cp, rm, access } from "node:fs/promises";

const SRC = "src", CONTENT = "content/artikel", OUT = "dist";
const cfg = JSON.parse(await readFile("site.config.json", "utf8"));
const SITE = (cfg.url || "").replace(/\/$/, "");

const exists = (p) => access(p).then(() => true, () => false);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const unq = (s) => s.trim().replace(/^(["'])(.*)\1$/, "$2");
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

/* ---------- front matter ---------- */
function parseFront(raw) {
  const m = raw.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta = {}; let key = null;
  for (const line of m[1].split("\n")) {
    let r;
    if ((r = line.match(/^\s+-\s+(.*)$/)) && key) { (meta[key] ??= []).push(unq(r[1])); continue; }
    if ((r = line.match(/^([A-Za-z_]+):\s*(.*)$/))) {
      key = r[1]; const v = r[2].trim();
      if (v === "") meta[key] = [];
      else if (v.startsWith("[") && v.endsWith("]")) meta[key] = v.slice(1, -1).split(",").map(unq).filter(Boolean);
      else meta[key] = unq(v);
    }
  }
  return { meta, body: m[2] };
}

/* ---------- markdown mini ---------- */
const fixUrl = (u, root) => (u.startsWith("/") ? root + u.slice(1) : u);
function inline(s, root) {
  const codes = [];
  s = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;(.*?)&quot;)?\)/g, (_, alt, src, t) => `<img src="${fixUrl(src, root)}" alt="${alt}"${t ? ` title="${t}"` : ""} loading="lazy">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${fixUrl(u, root)}"${/^https?:/.test(u) ? ' rel="noopener"' : ""}>${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}
const LI = /^\s*([-*]|\d+\.)\s+/;
function markdown(md, root) {
  const L = md.replace(/\r/g, "").split("\n"), out = []; let i = 0;
  while (i < L.length) {
    const l = L[i]; let m;
    if (/^```/.test(l)) {
      const lang = l.slice(3).trim(), buf = []; i++;
      while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]);
      i++; out.push(`<pre><code${lang ? ` class="lang-${esc(lang)}"` : ""}>${esc(buf.join("\n"))}</code></pre>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { const n = m[1].length; out.push(`<h${n} id="${slugify(m[2])}">${inline(m[2], root)}</h${n}>`); i++; continue; }
    if (/^---+\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
    if (/^>\s?/.test(l)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, "")); out.push(`<blockquote>${markdown(b.join("\n"), root)}</blockquote>`); continue; }
    if (LI.test(l)) {
      const tag = /^\s*\d+\./.test(l) ? "ol" : "ul", items = [];
      while (i < L.length && LI.test(L[i])) items.push(L[i++].replace(LI, ""));
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t, root)}</li>`).join("")}</${tag}>`); continue;
    }
    const p = [];
    while (i < L.length && L[i].trim() && !/^(```|#{1,4}\s|>|---+\s*$)/.test(L[i]) && !LI.test(L[i])) p.push(L[i++]);
    if (!p.length) p.push(L[i++]);
    out.push(`<p>${inline(p.join(" "), root)}</p>`);
  }
  return out.join("\n");
}

/* ---------- baca artikel ---------- */
const canon = new Map();
const canonTopic = (t) => { const k = t.toLowerCase(); if (!canon.has(k)) canon.set(k, t); return canon.get(k); };
const toList = (v) => [...new Set([].concat(v ?? []).map((s) => canonTopic(String(s).trim())).filter(Boolean))];

const posts = [];
for (const f of (await readdir(CONTENT)).filter((f) => f.endsWith(".md"))) {
  const { meta, body } = parseFront(await readFile(`${CONTENT}/${f}`, "utf8"));
  if (String(meta.draft).toLowerCase() === "true") { console.log(`- Draft dilewati: ${f}`); continue; }
  const slug = meta.slug || slugify(f.replace(/\.md$/, ""));
  const text = body.replace(/[#>*`\-\[\]()!]/g, " ");
  posts.push({
    slug, title: meta.title || slug, date: meta.date || "1970-01-01",
    topics: toList(meta.topics ?? meta.topic ?? "Lainnya"),
    description: meta.description || text.replace(/\s+/g, " ").trim().slice(0, 155),
    minutes: Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200)),
    html: markdown(body, "../../"),
  });
}
posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

const color = (p) => cfg.topicColors?.[p.topics[0]] || cfg.defaultColor || "#0D6EFD";
const pills = (p) => p.topics.map((t) => `<span class="pill">${esc(t)}</span>`).join("");
const meta = (p) => `<div class="meta">${pills(p)}<span>${fmtDate(p.date)}</span><span>${p.minutes} menit baca</span></div>`;

/* ---------- layout ---------- */
const href = (h, root) => (/^(https?:|mailto:)/.test(h) ? h : root + h) || "./";
function layout({ title, desc, root, body, path, type = "website", ld }) {
  const url = SITE ? `${SITE}/${path}` : "";
  const menu = cfg.menu.map((m) => `<a${m.button ? ' class="site"' : ""} href="${esc(href(m.href, root))}"${/^https?:/.test(m.href) ? ' rel="noopener"' : ""}>${esc(m.label)}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${url ? `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">` : ""}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(cfg.name)}">
<link rel="icon" type="image/svg+xml" href="${root}assets/img/digta-icon.svg">
<script>try{var t=localStorage.getItem("digta-theme");if(t!=="light"&&t!=="dark"){var h=new Date().getHours();t=h>=6&&h<18?"light":"dark"}document.documentElement.setAttribute("data-theme",t)}catch(e){document.documentElement.setAttribute("data-theme","light")}</script>
<link rel="stylesheet" href="${root}assets/css/style.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="${root || "./"}" aria-label="${esc(cfg.name)}, beranda">
    <img class="logo-l" src="${root}assets/img/digta-blog-lockup.svg" alt="${esc(cfg.name)}" width="160" height="34">
    <img class="logo-d" src="${root}assets/img/digta-blog-lockup-dark.svg" alt="" width="160" height="34" aria-hidden="true">
  </a>
  <nav class="menu" id="menu" aria-label="Menu utama">${menu}</nav>
  <button class="ibtn" id="theme" type="button" aria-label="Ganti tema terang atau gelap"></button>
  <button class="ibtn burger" id="burger" type="button" aria-label="Buka menu" aria-expanded="false" aria-controls="menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
</div></header>
${body}
<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(cfg.name)}</span><a href="${esc(cfg.mainSite)}" rel="noopener">Kembali ke ${esc(cfg.mainSite.replace(/^https?:\/\//, ""))}</a></div></footer>
<script src="${root}assets/js/site.js" defer></script>
</body>
</html>`;
}

/* ---------- halaman beranda ---------- */
function homePage() {
  const [latest, ...rest] = posts;
  const cnt = {}; posts.forEach((p) => p.topics.forEach((t) => (cnt[t] = (cnt[t] || 0) + 1)));
  const feature = latest ? `<div class="wrap pull"><a class="feature" href="artikel/${latest.slug}/">
  <div class="cover" style="background-color:${color(latest)}"><span>${esc(latest.topics[0])}</span></div>
  <div class="txt"><span class="pill new">Terbaru</span><h2>${esc(latest.title)}</h2><p>${esc(latest.description)}</p>${meta(latest)}</div></a></div>` : "";
  const items = posts.map((p) => `<a class="item"${p === latest ? ' data-latest="1"' : ""} href="artikel/${p.slug}/" data-topics="${esc(p.topics.join("|"))}" data-q="${esc((p.title + " " + p.description + " " + p.topics.join(" ")).toLowerCase())}">
    <div class="cover" style="background-color:${color(p)}"><span>${esc(p.topics[0])}</span></div>
    <div class="b">${meta(p)}<h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></div></a>`).join("\n");
  const topics = [["Semua", posts.length], ...Object.entries(cnt)].map(([t, n]) => `<li><button type="button" data-t="${esc(t)}" aria-pressed="${t === "Semua"}"><span>${esc(t)}</span><span class="n">${n}</span></button></li>`).join("");
  const body = `<main>
<section class="band"><div class="wrap">
  <h1>${esc(cfg.tagline)}</h1><p>${esc(cfg.description)}</p>
  <form class="search" role="search" onsubmit="return false"><input id="q" type="search" placeholder="Cari artikel…" aria-label="Cari artikel" autocomplete="off"><button type="button" id="go">Cari</button></form>
</div></section>
${feature}
<div class="wrap cols" id="artikel">
  <section aria-label="Daftar artikel">
    <div class="head"><h2>Artikel lainnya</h2><span class="count" id="count" aria-live="polite"></span></div>
    <div class="list" id="list" data-per="${cfg.postsPerPage || 6}">${items}</div>
    <div class="empty" id="empty" hidden><strong>Artikel tidak ditemukan</strong><br><span>Coba kata kunci lain atau pilih topik “Semua”.</span></div>
    <nav class="pager" id="pager" aria-label="Halaman"></nav>
  </section>
  <aside class="side">
    <div class="box"><h4>Topik</h4><ul class="topics" id="topics">${topics}</ul></div>
    <div class="box" id="tentang"><h4>Tentang blog</h4><p>${esc(cfg.description)}</p></div>
  </aside>
</div></main>`;
  return layout({ title: `${cfg.name} – ${cfg.tagline}`, desc: cfg.description, root: "", body, path: "",
    ld: { "@context": "https://schema.org", "@type": "Blog", name: cfg.name, description: cfg.description, ...(SITE && { url: SITE + "/" }) } });
}

/* ---------- halaman artikel ---------- */
function articlePage(p) {
  const body = `<main class="wrap art">
<nav class="crumb" aria-label="Breadcrumb"><a href="../../">Beranda</a> / <a href="../../?topik=${encodeURIComponent(p.topics[0])}#artikel">${esc(p.topics[0])}</a> / <span aria-current="page">${esc(p.title)}</span></nav>
<article>
  <header><h1>${esc(p.title)}</h1>${meta(p)}</header>
  <div class="prose">${p.html}</div>
</article>
<p class="back"><a href="../../#artikel">← Semua artikel</a></p>
</main>`;
  return layout({ title: `${p.title} | ${cfg.name}`, desc: p.description, root: "../../", body, path: `artikel/${p.slug}/`, type: "article",
    ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, datePublished: p.date, articleSection: p.topics, ...(SITE && { mainEntityOfPage: `${SITE}/artikel/${p.slug}/` }) } });
}

/* ---------- tulis dist ---------- */
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(`${SRC}/assets`, `${OUT}/assets`, { recursive: true });
if (await exists("public")) await cp("public", OUT, { recursive: true });

// versi gelap logo: balik warna teks agar terbaca di latar gelap
const lockPath = `${OUT}/assets/img/digta-blog-lockup.svg`;
const lock = await readFile(lockPath, "utf8");
const dark = lock.replace(/#211936/gi, "#FFFFFF").replace(/#64748B/gi, "#CBD5E1").replace(/#E9E5F0/gi, "#4A5C80")
  .replace(/#A78BFA/gi, "#D8CCFF").replace(/#7C3AED/gi, "#B79CFF").replace(/#5B21B6/gi, "#9A78F5");
await writeFile(`${OUT}/assets/img/digta-blog-lockup-dark.svg`, dark);

await writeFile(`${OUT}/index.html`, homePage());
for (const p of posts) {
  await mkdir(`${OUT}/artikel/${p.slug}`, { recursive: true });
  await writeFile(`${OUT}/artikel/${p.slug}/index.html`, articlePage(p));
}
const nf = layout({ title: `Halaman tidak ditemukan | ${cfg.name}`, desc: "Halaman tidak ditemukan.", root: SITE ? SITE + "/" : "/",
  body: `<main class="wrap art"><h1>Halaman tidak ditemukan</h1><p><a href="${SITE ? SITE + "/" : "/"}">Kembali ke beranda</a></p></main>`, path: "404.html" });
await writeFile(`${OUT}/404.html`, nf);

await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) {
  const urls = [{ loc: SITE + "/", d: posts[0]?.date }, ...posts.map((p) => ({ loc: `${SITE}/artikel/${p.slug}/`, d: p.date }))];
  await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.d ? `<lastmod>${u.d}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
}
console.log(`Blog dibuat: ${posts.length} artikel -> ${OUT}/`);
