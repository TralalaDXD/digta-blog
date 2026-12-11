import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = "dist";

async function htmlFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

// Move the first standalone article image above the table of contents.
for (const file of await htmlFiles(OUT)) {
  if (path.basename(file) === "404.html") continue;
  const relativeDir = path.relative(OUT, path.dirname(file));
  const depth = relativeDir ? relativeDir.split(path.sep).length : 0;
  const root = "../".repeat(depth);
  let html = await readFile(file, "utf8");

  if (html.includes('<div class="prose">')) {
    const proseStart = html.indexOf('<div class="prose">');
    const articleEnd = html.indexOf("</article>", proseStart);
    if (articleEnd !== -1) {
      const article = html.slice(0, articleEnd);
      const imageMatch = article.match(/<p>\s*(<img\b[^>]*>)\s*<\/p>/);
      if (imageMatch) {
        const imageBlock = `<figure class="article-lead-image">${imageMatch[1]}</figure>`;
        let updated = article.replace(imageMatch[0], "");
        let insertAt = updated.indexOf('<details class="toc"');
        if (insertAt === -1) insertAt = updated.indexOf('<div class="prose">');
        if (insertAt !== -1) {
          updated = `${updated.slice(0, insertAt)}${imageBlock}\n  ${updated.slice(insertAt)}`;
          html = updated + html.slice(articleEnd);
        }
      }
    }
  }

  if (!html.includes("assets/css/fixes.css")) {
    html = html.replace("</head>", `  <link rel="stylesheet" href="${root}assets/css/fixes.css">\n</head>`);
  }
  await writeFile(file, html);
}

// A deliberately minimal standalone 404: no site navigation or footer.
await writeFile(path.join(OUT, "404.html"), `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <meta name="theme-color" content="#F2F5FA">
  <title>Halaman tidak ditemukan | DIGTA Blog</title>
  <style>
    :root{color-scheme:light dark;--bg:#F2F5FA;--ink:#1B2430;--muted:#5B6A7F;--link:#0A58CA;--line:#DCE3EE;--surface:#fff}
    @media(prefers-color-scheme:dark){:root{--bg:#0B1322;--ink:#E5EBF6;--muted:#9AABC6;--link:#8BB9FE;--line:#25365A;--surface:#131E34}}
    *{box-sizing:border-box}
    body{min-height:100vh;margin:0;padding:24px;display:grid;place-items:center;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
    main{width:min(100%,520px);padding:48px 28px;text-align:center;background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 36px rgba(5,44,101,.08)}
    img{display:block;width:min(220px,75%);height:auto;margin:0 auto 32px}
    h1{margin:0 0 22px;font-size:clamp(26px,6vw,36px);line-height:1.2}
    a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:8px;background:#0D6EFD;color:#fff;text-decoration:none;font-weight:700}
    a:hover{filter:brightness(1.08)}
    a:focus-visible{outline:3px solid var(--link);outline-offset:3px}
  </style>
</head>
<body>
  <main>
    <img src="https://blog.digta.my.id/assets/img/digta-blog-lockup.svg" alt="DIGTA Blog">
    <h1>Halaman tidak ditemukan</h1>
    <a href="./">Kembali ke beranda</a>
  </main>
</body>
</html>
`);
