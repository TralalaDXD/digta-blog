---
title: Mengatur Kategori dan Warna Sampul
description: Satu artikel boleh punya beberapa kategori. Kategori pertama menentukan warna sampul di daftar.
date: 2026-12-05
topics: [Kustomisasi]
draft: true
---

Kategori ditulis sebagai daftar di bagian atas file artikel:

```markdown
topics: [Kustomisasi, Desain]
```

## Aturan

- Satu artikel boleh punya beberapa kategori, dan akan muncul di filter masing-masing.
- Kategori **pertama** adalah kategori utama. Ia menentukan warna dan tulisan di sampul, serta breadcrumb di halaman artikel.
- Penulisan huruf besar-kecil disamakan otomatis, jadi `seo` dan `SEO` dianggap sama.
- Sebaiknya 2 sampai 3 kategori saja per artikel.

## Warna per kategori

Warna sampul diatur di `site.config.json`:

```json
"topicColors": {
  "Kustomisasi": "#0D6EFD",
  "Desain": "#0F7B6C"
}
```

Kategori yang belum didaftarkan memakai `defaultColor`.

## Filter di beranda

Daftar topik di sisi kanan dibuat otomatis dari semua kategori yang dipakai, lengkap dengan jumlah artikelnya. Alamat seperti `/?topik=Desain#artikel` langsung membuka beranda dengan filter Desain.
