---
title: Mengatur Menu dan Tautan di Navbar
description: Menu, judul, dan jumlah artikel per halaman diatur dari satu file, site.config.json.
date: 2026-12-04
topics: [Kustomisasi, Panduan]
draft: true
---

Sebagian besar pengaturan blog ada di `site.config.json` di folder utama.

## Isi file

- `name`: nama blog, dipakai di judul halaman.
- `tagline` dan `description`: tulisan di pita biru beranda dan deskripsi pencarian.
- `url`: alamat final blog, misalnya `https://blog.digta.my.id`. Bila diisi, build membuat `sitemap.xml`, tautan canonical, dan data Open Graph.
- `mainSite`: alamat situs utama, dipakai di footer.
- `postsPerPage`: jumlah artikel per halaman di beranda.

## Menu navbar

```json
"menu": [
  { "label": "Beranda", "href": "" },
  { "label": "Artikel", "href": "#artikel" },
  { "label": "digta.my.id", "href": "https://digta.my.id", "button": true }
]
```

- `href` kosong berarti beranda, dan yang diawali `#` menuju bagian di beranda.
- Alamat yang diawali `http` dibuka apa adanya.
- `"button": true` menampilkan item sebagai tombol biru tua.

Setelah mengubah file ini, jalankan build ulang atau push ke GitHub.
