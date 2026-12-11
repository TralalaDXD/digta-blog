---
title: Cara Mengganti Logo Blog
description: Dua file SVG di folder aset cukup ditimpa, dan versi gelap logo dibuat otomatis saat build.
date: 2026-12-08
topics: [Kustomisasi, Desain]
draft: true
---
![Panduan mengganti logo DIGTA](/assets/img/menambahkan-gambar-di-markdown.webp "Tutorial Logo DIGTA")

Logo blog ini memakai dua file SVG di `src/assets/img/`:

- `digta-blog-lockup.svg`: logo lengkap (ikon dan tulisan) yang tampil di navbar.
- `digta-icon.svg`: ikon saja, dipakai sebagai favicon.

## Langkah mengganti

1. Siapkan logo baru dalam format SVG.
2. Timpa kedua file di atas dengan nama yang sama.
3. Jalankan `node scripts/build.mjs`, atau cukup `git push`.

## Versi gelap

Di mode gelap, huruf berwarna gelap tidak terbaca. Karena itu script build membuat `digta-blog-lockup-dark.svg` otomatis, dengan membalik beberapa warna huruf menjadi terang.

> Pembalikan warna hanya bekerja untuk logo bawaan. Kalau logo baru memakai warna lain, ubah daftar warna di bagian "versi gelap logo" pada `scripts/build.mjs`.

## Tips

- Pastikan SVG punya `viewBox`, supaya ukurannya bisa menyesuaikan.
- Hindari elemen `<text>`. Ubah huruf menjadi path agar tampil sama di semua perangkat.
- Tinggi logo di navbar diatur di `style.css` pada aturan `.brand img`.
