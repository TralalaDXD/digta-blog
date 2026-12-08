# DIGTA Blog

Blog statis tanpa framework dan tanpa dependensi. Artikel ditulis dalam Markdown, lalu script build membuat HTML-nya, termasuk daftar artikel di beranda. Bisa di-deploy ke **Cloudflare Workers** dan **GitHub Pages** dari kode yang sama.

## Struktur

```
digta-blog/
├─ site.config.json            Nama, tagline, menu, warna kategori, jumlah artikel per halaman, url final
├─ scripts/build.mjs           Pembuat situs (node scripts/build.mjs)
├─ content/artikel/*.md        Artikel (satu file = satu artikel)
├─ src/assets/
│  ├─ css/style.css            Warna dan tampilan (variabel di bagian atas)
│  ├─ js/site.js               Tema terang/gelap, menu, pencarian, filter, halaman
│  └─ img/                     digta-blog-lockup.svg dan digta-icon.svg
├─ public/                     File yang disalin apa adanya ke akar situs (mis. CNAME)
├─ wrangler.jsonc              Konfigurasi Cloudflare Workers
├─ .github/workflows/pages.yml Deploy GitHub Pages
└─ dist/                       Hasil build (dibuat otomatis, tidak di-commit)
```

## Perintah

```bash
node scripts/build.mjs      # membuat folder dist/
npx serve dist              # opsional: melihat hasil di komputer
```

Membuka `dist/index.html` langsung dengan `file://` tidak disarankan. Gunakan server lokal.

## Menambah artikel

Buat `content/artikel/nama-artikel.md`:

```markdown
---
title: Judul Artikel
description: Ringkasan satu atau dua kalimat.
date: 2026-12-10
topics: [Panduan, Desain]
---

Isi artikel dalam Markdown.
```

Opsi lain: `draft: true` (tidak diterbitkan) dan `slug: alamat-sendiri`. Kategori pertama di `topics` adalah kategori utama (warna sampul dan breadcrumb). Gambar: `![alt](/assets/img/foto.webp "judul")`. Tanda `/` di awal berarti folder `src/assets/`.

Markdown yang didukung: judul, paragraf, tebal, miring, daftar, kutipan, blok kode, tautan, gambar, dan garis pemisah. HTML mentah dan tabel belum didukung.

## Kustomisasi cepat

- **Logo:** timpa dua file SVG di `src/assets/img/`. Versi gelap logo dibuat otomatis saat build (lihat artikel contoh).
- **Warna:** ubah variabel di bagian atas `src/assets/css/style.css`.
- **Menu, nama, tagline, kategori:** `site.config.json`.
- **SEO:** isi `url` di `site.config.json` (misalnya `https://blog.digta.my.id`) agar sitemap, canonical, dan Open Graph dibuat.

## Deploy

**Cloudflare Workers:** hubungkan repo di dashboard, lalu isi Build command `node scripts/build.mjs` dan Deploy command `npx wrangler deploy`.

**GitHub Pages:** Settings, Pages, Source, **GitHub Actions**. Untuk domain sendiri, buat `public/CNAME` berisi nama domain.

Semua path relatif, jadi aman di alamat dengan subfolder repo.

## Catatan

- Artikel di folder `content/artikel/` hanya contoh tentang kustomisasi blog ini. Hapus atau ganti dengan tulisan Anda.
- Belum ada: RSS, halaman per topik, gaya khusus (diary atau sajak), dan tabel Markdown.
