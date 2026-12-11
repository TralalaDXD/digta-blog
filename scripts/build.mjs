/**
 * DIGTA Blog builder (tanpa dependensi).
 * content/artikel/*.md  ->  dist/artikel/<slug>/index.html + dist/index.html
 * Jalankan: node scripts/build.mjs
 */
import { readdir, readFile, writeFile, mkdir, cp, rm, access } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { Marked } from "marked";

const SRC = "src", CONTENT = "content/artikel", OUT = "dist";
const cfg = JSON.parse(await readFile("site.config.json", "utf8"));
const SITE = (cfg.url || "").replace(/\/$/, "");
const TZ = cfg.timezone || "+07:00";

const exists = (p) => access(p).then(() => true, () => false);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const unq = (s) => s.trim().replace(/^(["'])(.*)\1$/, "$2");
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
const isoDate = (d) => `${d}T00:00:00${TZ}`;
const stripTags = (s) => String(s).replace(/<[^>]+>/g, "");
const decode = (s) => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/* ---------- ukuran gambar (PNG, JPEG, GIF, WebP) tanpa dependensi ---------- */
const sizeCache = new Map();
function imgSize(file) {
  if (sizeCache.has(file)) return sizeCache.get(file);
  let r = null;
  try {
    const b = readFileSync(file);
    if (b.toString("ascii", 1, 4) === "PNG") r = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    else if (b.toString("ascii", 0, 3) === "GIF") r = { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
    else if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const t = b.toString("ascii", 12, 16);
      if (t === "VP8 ") r = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      else if (t === "VP8L") { const n = b.readUInt32LE(21); r = { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
      else if (t === "VP8X") r = { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { r = { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }; break; }
        i += 2 + len;
      }
    }
  } catch { r = null; }
  sizeCache.set(file, r);
  return r;
}
// "/assets/img/a.webp" -> "src/assets/img/a.webp"
const localFile = (u) => (u.startsWith("/") && !u.startsWith("//") ? `${SRC}${u}` : null);
// URL absolut untuk meta (og:image dll.)
const absUrl = (u) => (/^https?:/.test(u) ? u : `${SITE}/${u.replace(/^\//, "")}`);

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

/* ---------- markdown (pustaka marked, mode GFM) ---------- */
const fixUrl = (u, root) => (u.startsWith("/") && !u.startsWith("//") ? root + u.slice(1) : u);
// ctx: { root, img (penghitung gambar), ids (id judul unik), heads (untuk daftar isi), breaks (Sastra) }
function markdown(md, ctx) {
  const m = new Marked({ gfm: true, breaks: !!ctx.breaks });
  m.use({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const text = decode(stripTags(html));
        let id = slugify(text) || "bagian", k = id, c = 1;
        while (ctx.ids.has(k)) k = `${id}-${++c}`;
        ctx.ids.add(k);
        if (depth === 2 || depth === 3) ctx.heads.push({ n: depth, id: k, text });
        return `<h${depth} id="${k}">${html}</h${depth}>\n`;
      },
      image({ href, title, text }) {
        const f = localFile(href), dim = f && imgSize(f), first = ctx.img++ === 0;
        return `<img src="${esc(fixUrl(href, ctx.root))}" alt="${esc(decode(text))}"${title ? ` title="${esc(decode(title))}"` : ""}${dim ? ` width="${dim.w}" height="${dim.h}"` : ""}${first ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
      },
      link({ href, title, tokens }) {
        const ext = /^https?:/.test(href);
        return `<a href="${esc(fixUrl(href, ctx.root))}"${title ? ` title="${esc(decode(title))}"` : ""}${ext ? ' rel="noopener"' : ""}>${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });
  return m.parse(md)
    // tabel lebar bisa digulir ke samping di ponsel
    .replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, "</table></div>")
    // butir checklist diberi class agar bulatan daftar disembunyikan
    .replace(/<li>(\s*<p>)?(\s*)<input /g, (_, p, sp) => `<li class="task">${p || ""}${sp}<input `);
}

/* ---------- baca artikel ---------- */
const canon = new Map();
const canonTopic = (t) => { const k = t.toLowerCase(); if (!canon.has(k)) canon.set(k, t); return canon.get(k); };
const toList = (v) => [...new Set([].concat(v ?? []).map((s) => canonTopic(String(s).trim())).filter(Boolean))];
const DIARY = String(cfg.diary?.topic || "").toLowerCase();
const SASTRA = String(cfg.diary?.literaryTopic || "").toLowerCase();
const isOff = (v) => String(v).toLowerCase() === "false";

// gambar kategori dari site.config.json -> topicImages, dicocokkan tanpa peduli huruf besar/kecil
const topicImgs = new Map(Object.entries(cfg.topicImages || {}).map(([k, v]) => [k.toLowerCase(), v]));
const warned = new Set();
function topicImage(topics) {
  for (const t of topics) {
    const src = topicImgs.get(t.toLowerCase());
    if (!src) continue;
    const f = localFile(src);
    if (f && !existsSync(f)) {
      if (!warned.has(src)) { console.warn(`! Gambar kategori "${t}" tidak ditemukan: ${f}`); warned.add(src); }
      continue;
    }
    return { src, alt: t };
  }
  return null;
}

const posts = [];
for (const f of (await readdir(CONTENT)).filter((f) => f.endsWith(".md"))) {
  const { meta, body } = parseFront(await readFile(`${CONTENT}/${f}`, "utf8"));
  if (String(meta.draft).toLowerCase() === "true") { console.log(`- Draft dilewati: ${f}`); continue; }
  const slug = meta.slug || slugify(f.replace(/\.md$/, ""));
  const text = body.replace(/```[\s\S]*?```/g, " ").replace(/[#>*`\-\[\]()!]/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  const topics = toList(meta.topics ?? meta.topic ?? "Lainnya");
  const has = (t) => !!t && topics.some((x) => x.toLowerCase() === t);
  const sastra = has(SASTRA);
  const ctx = { root: "../../", img: 0, ids: new Set(), heads: [], breaks: sastra };
  const html = markdown(body, ctx);

  // thumbnail: image di front matter -> gambar pertama di isi -> gambar default (hanya untuk meta)
  // gambar pertama yang benar-benar ada; contoh di blok kode atau `kode` diabaikan
  const plain = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const firstImg = [...plain.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)]
    .find((m) => { const f = localFile(m[2]); return !f || existsSync(f); });
  // thumbnail (beranda + og:image): image di front matter -> gambar pertama di isi -> gambar kategori -> gambar default
  const image = meta.image ? { src: meta.image, alt: meta.imageAlt || meta.title, from: "artikel" }
    : firstImg ? { src: firstImg[2], alt: firstImg[1] || meta.title, from: "artikel" }
    : (() => { const t = topicImage(topics); return t ? { ...t, from: "kategori" } : null; })()
    || { src: cfg.defaultImage, alt: cfg.defaultImageAlt || cfg.name, from: "default" };

  posts.push({
    slug, title: meta.title || slug, date: meta.date || "1970-01-01", updated: meta.updated || "",
    author: meta.author || cfg.author || cfg.name,
    topics, words, image, html, heads: ctx.heads,
    toc: !isOff(meta.toc), related: !isOff(meta.related),
    diary: has(DIARY), sastra,
    description: meta.description || text.replace(/\s+/g, " ").trim().slice(0, 155),
    minutes: Math.max(1, Math.round(words / 200)),
  });
}
posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

const color = (p) => cfg.topicColors?.[p.topics[0]] || cfg.defaultColor || "#0D6EFD";
const pills = (p) => p.topics.map((t) => `<span class="pill">${esc(t)}</span>`).join("");
const meta = (p) => `<div class="meta">${pills(p)}<span>${fmtDate(p.date)}</span>${p.updated && p.updated !== p.date ? `<span>Diperbarui ${fmtDate(p.updated)}</span>` : ""}<span>${p.minutes} menit baca</span></div>`;

/* ---------- layout ---------- */
const href = (h, root) => (/^(https?:|mailto:)/.test(h) ? h : root + h) || "./";
function layout({ title, desc, root, body, path, type = "website", ld, image, article, noindex, bodyClass, head = "" }) {
  const url = SITE ? `${SITE}/${path}` : "";
  const img = image || { src: cfg.defaultImage, alt: cfg.defaultImageAlt || cfg.name };
  const imgAbs = SITE && img.src ? absUrl(img.src) : "";
  const dim = img.src && localFile(img.src) ? imgSize(localFile(img.src)) : null;
  const menu = cfg.menu.map((m) => `<a${m.button ? ' class="site"' : ""} href="${esc(href(m.href, root))}"${/^https?:/.test(m.href) ? ' rel="noopener"' : ""}>${esc(m.label)}</a>`).join("");
  const tags = [
    `<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">`,
    url && `<link rel="canonical" href="${url}">`,
    url && `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="${esc(cfg.name)}">`,
    `<meta property="og:locale" content="${esc(cfg.locale || "id_ID")}">`,
    imgAbs && `<meta property="og:image" content="${esc(imgAbs)}">`,
    imgAbs && dim && `<meta property="og:image:width" content="${dim.w}">\n<meta property="og:image:height" content="${dim.h}">`,
    imgAbs && `<meta property="og:image:alt" content="${esc(img.alt || title)}">`,
    `<meta name="twitter:card" content="${imgAbs ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    imgAbs && `<meta name="twitter:image" content="${esc(imgAbs)}">`,
    imgAbs && `<meta name="twitter:image:alt" content="${esc(img.alt || title)}">`,
    article && `<meta property="article:published_time" content="${isoDate(article.date)}">`,
    article && `<meta property="article:modified_time" content="${isoDate(article.updated || article.date)}">`,
    article && `<meta property="article:section" content="${esc(article.topics[0])}">`,
    article && article.topics.map((t) => `<meta property="article:tag" content="${esc(t)}">`).join("\n"),
    article && `<meta name="author" content="${esc(article.author)}">`,
  ].filter(Boolean).join("\n");
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${tags}
<meta name="theme-color" content="${esc(cfg.themeColor || "#052C65")}">
<link rel="icon" type="image/svg+xml" href="${root}assets/img/digta-icon.svg">
<link rel="apple-touch-icon" href="${root}assets/img/apple-touch-icon.png">
<script>try{var t=localStorage.getItem("digta-theme");if(t!=="light"&&t!=="dark"){var h=new Date().getHours();t=h>=6&&h<18?"light":"dark"}document.documentElement.setAttribute("data-theme",t)}catch(e){document.documentElement.setAttribute("data-theme","light")}</script>
${head}<link rel="stylesheet" href="${root}assets/css/style.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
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

/* ---------- data terstruktur (JSON-LD) ---------- */
const publisher = () => ({
  "@type": "Organization", name: cfg.author || cfg.name, url: cfg.mainSite,
  ...(SITE && cfg.logoImage && { logo: { "@type": "ImageObject", url: absUrl(cfg.logoImage) } }),
});

/* ---------- halaman beranda ---------- */
// sampul kartu di beranda: gambar thumbnail + label kategori kecil
function cover(p, first = false) {
  const src = p.image.src, f = localFile(src), dim = f && imgSize(f);
  const url = /^https?:|^\/\//.test(src) ? src : src.replace(/^\//, "");
  return `<div class="cover" style="background-color:${color(p)}"><img src="${esc(url)}" alt=""${dim ? ` width="${dim.w}" height="${dim.h}"` : ""}${first ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"><span>${esc(p.topics[0])}</span></div>`;
}
function homePage() {
  const [latest] = posts;
  const cnt = {}; posts.forEach((p) => p.topics.forEach((t) => (cnt[t] = (cnt[t] || 0) + 1)));
  const feature = latest ? `<div class="wrap pull"><a class="feature" href="artikel/${latest.slug}/">
  ${cover(latest, true)}
  <div class="txt"><span class="pill new">Terbaru</span><h2>${esc(latest.title)}</h2><p>${esc(latest.description)}</p>${meta(latest)}</div></a></div>` : "";
  // tampilan awal tanpa menunggu JS: artikel terbaru (sudah di kartu besar) dan kartu di luar halaman 1 diberi hidden,
  // jadi thumbnail-nya tidak sempat diunduh. site.js tetap mengatur ulang saat filter/cari/pindah halaman.
  const per = cfg.postsPerPage || 6;
  const firstPage = new Set(posts.filter((p) => p !== latest).slice(0, per));
  const items = posts.map((p) => `<a class="item"${p === latest ? ' data-latest="1"' : ""}${firstPage.has(p) ? "" : " hidden"} href="artikel/${p.slug}/" data-topics="${esc(p.topics.join("|"))}" data-q="${esc((p.title + " " + p.description + " " + p.topics.join(" ")).toLowerCase())}">
    ${cover(p)}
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
    <div class="list" id="list" data-per="${per}">${items}</div>
    <div class="empty" id="empty" hidden><strong>Artikel tidak ditemukan</strong><br><span>Coba kata kunci lain atau pilih topik “Semua”.</span></div>
    <nav class="pager" id="pager" aria-label="Halaman"></nav>
  </section>
  <aside class="side">
    <div class="box"><h4>Topik</h4><ul class="topics" id="topics">${topics}</ul></div>
    <div class="box" id="tentang"><h4>Tentang blog</h4><p>${esc(cfg.description)}</p></div>
  </aside>
</div></main>`;
  const ld = [
    { "@context": "https://schema.org", "@type": "WebSite", name: cfg.name, description: cfg.description, inLanguage: "id-ID", ...(SITE && { url: SITE + "/" }) },
    { "@context": "https://schema.org", "@type": "Blog", name: cfg.name, description: cfg.description, inLanguage: "id-ID", publisher: publisher(),
      ...(SITE && { url: SITE + "/", image: absUrl(cfg.defaultImage) }),
      blogPost: posts.slice(0, 10).map((p) => ({ "@type": "BlogPosting", headline: p.title, datePublished: isoDate(p.date), ...(SITE && { url: `${SITE}/artikel/${p.slug}/` }) })) },
  ];
  return layout({ title: `${cfg.name} – ${cfg.tagline}`, desc: cfg.description, root: "", body, path: "", ld });
}

/* ---------- daftar isi & artikel terkait ---------- */
function tocHtml(p) {
  const min = cfg.tocMinHeadings ?? 2;
  if (!p.toc || p.sastra || p.heads.length < min) return "";
  const tree = [];
  for (const x of p.heads) {
    if (x.n === 3 && tree.length) tree[tree.length - 1].kids.push(x);
    else tree.push({ ...x, kids: [] });
  }
  const a = (x) => `<a href="#${x.id}">${esc(x.text)}</a>`;
  const li = tree.map((x) => `<li>${a(x)}${x.kids.length ? `<ol>${x.kids.map((k) => `<li>${a(k)}</li>`).join("")}</ol>` : ""}</li>`).join("");
  return `<details class="toc" open><summary>Daftar isi</summary><ol>${li}</ol></details>`;
}
function relatedOf(p) {
  const n = cfg.relatedPosts ?? 3;
  if (!p.related || !n) return [];
  const score = (q) => q.topics.filter((t) => p.topics.includes(t)).length * 10 + (q.topics[0] === p.topics[0] ? 5 : 0);
  return posts.filter((q) => q !== p)
    .map((q) => ({ q, s: score(q) }))
    .sort((a, b) => b.s - a.s || b.q.date.localeCompare(a.q.date))
    .slice(0, n).map((x) => x.q);
}
function relatedHtml(p) {
  const list = relatedOf(p);
  if (!list.length) return "";
  return `<section class="related" aria-labelledby="terkait"><h2 id="terkait">Artikel terkait</h2><div class="rel">${list.map((q) => `<a class="rel-item" href="../${q.slug}/"><span class="dot" style="background-color:${color(q)}"></span><span class="rt"><span class="rk">${esc(q.topics[0])}</span><strong>${esc(q.title)}</strong><span class="rd">${fmtDate(q.date)}</span></span></a>`).join("")}</div></section>`;
}

/* ---------- halaman artikel ---------- */
function articlePage(p) {
  const topicUrl = `../../?topik=${encodeURIComponent(p.topics[0])}#artikel`;
  const body = `<main class="wrap art">
<nav class="crumb" aria-label="Breadcrumb"><a href="../../">Beranda</a> / <a href="${topicUrl}">${esc(p.topics[0])}</a> / <span aria-current="page">${esc(p.title)}</span></nav>
<article>
  <header><h1>${esc(p.title)}</h1>${meta(p)}</header>
  ${tocHtml(p)}
  <div class="prose">${p.html}</div>
</article>
${relatedHtml(p)}
<p class="back"><a href="../../#artikel">← Semua artikel</a></p>
</main>`;
  const url = SITE ? `${SITE}/artikel/${p.slug}/` : "";
  const ld = [
    { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title.slice(0, 110), description: p.description,
      datePublished: isoDate(p.date), dateModified: isoDate(p.updated || p.date),
      author: { "@type": "Organization", name: p.author, url: cfg.mainSite }, publisher: publisher(),
      articleSection: p.topics[0], keywords: p.topics.join(", "), wordCount: p.words, inLanguage: "id-ID",
      ...(SITE && { url, mainEntityOfPage: { "@type": "WebPage", "@id": url }, image: [absUrl(p.image.src)] }) },
    ...(SITE ? [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: p.topics[0], item: `${SITE}/?topik=${encodeURIComponent(p.topics[0])}` },
      { "@type": "ListItem", position: 3, name: p.title, item: url },
    ] }] : []),
  ];
  const fonts = (p.diary || p.sastra) && cfg.diary?.fontsUrl
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="${esc(cfg.diary.fontsUrl)}">\n` : "";
  return layout({ title: `${p.title} | ${cfg.name}`, desc: p.description, root: "../../", body, path: `artikel/${p.slug}/`, type: "article",
    ld, image: p.image, article: p, bodyClass: [p.diary && "is-diary", p.sastra && "is-sastra"].filter(Boolean).join(" "), head: fonts });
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
const nf = layout({ title: `Halaman tidak ditemukan | ${cfg.name}`, desc: "Halaman tidak ditemukan.", root: SITE ? SITE + "/" : "/", noindex: true,
  body: `<main class="wrap art"><h1>Halaman tidak ditemukan</h1><p><a href="${SITE ? SITE + "/" : "/"}">Kembali ke beranda</a></p></main>`, path: "404.html" });
await writeFile(`${OUT}/404.html`, nf);

await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) {
  const last = (p) => p.updated || p.date;
  const newest = posts.map(last).sort().pop();
  const urls = [{ loc: SITE + "/", d: newest }, ...posts.map((p) => ({ loc: `${SITE}/artikel/${p.slug}/`, d: last(p) }))];
  await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.d ? `<lastmod>${u.d}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
}

// Cloudflare Workers: file yang tidak ikut diunggah walau ada di dist/
await writeFile(`${OUT}/.assetsignore`, [".assetsignore", ".DS_Store", "Thumbs.db", "*.md", "*.map", "*.psd", "*.ai", "*.fig", "*.xcf", "*.sketch", ""].join("\n"));

console.log(`Blog dibuat: ${posts.length} artikel -> ${OUT}/`);
