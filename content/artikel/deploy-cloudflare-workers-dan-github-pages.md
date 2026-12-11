---
title: Deploy ke Cloudflare Workers dan GitHub Pages
description: Satu proyek yang sama bisa dipasang di Cloudflare Workers dan GitHub Pages dengan script build yang sama.
date: 2026-12-03
updated: 2026-12-12
topics: [Deploy, Panduan]
draft: true
---

Blog ini dibangun oleh satu script, `scripts/build.mjs`, yang menghasilkan folder `dist/`. Folder itulah yang di-deploy, baik ke Cloudflare maupun GitHub.

## Cloudflare Workers

File `wrangler.jsonc` sudah menunjuk ke folder `dist`. Di dashboard Cloudflare, hubungkan repo GitHub, lalu isi:

- Build command: `npm install && npm run build`
- Deploy command: `npx wrangler deploy`

Setiap `git push` memicu build dan deploy otomatis. Halaman yang tidak ditemukan memakai `404.html`.

## GitHub Pages

1. Buka **Settings, Pages, Source**, lalu pilih **GitHub Actions**.
2. Workflow `.github/workflows/pages.yml` akan berjalan setiap push ke `main`.
3. Hasilnya tersedia di `https://USERNAME.github.io/NAMA-REPO/`.

Semua tautan dibuat relatif, jadi blog tetap jalan di alamat dengan subfolder repo.

## Domain sendiri

Untuk `blog.digta.my.id` di GitHub Pages, buat file `public/CNAME` berisi nama domain itu. Isi `url` di `site.config.json` dengan alamat final agar sitemap dan canonical benar.

## Menguji di komputer

Jalankan `npm install` sekali, lalu `npm run build`, kemudian buka folder `dist` lewat server lokal seperti `npx serve dist`. Membuka `index.html` langsung dengan `file://` tidak disarankan.
