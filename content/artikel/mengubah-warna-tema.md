---
title: Mengubah Warna Tema Lewat Variabel CSS
description: Seluruh warna blog dikendalikan oleh beberapa variabel di bagian atas style.css, untuk mode terang dan gelap.
date: 2026-12-07
topics: [Kustomisasi, Desain]
draft: true
---

Semua warna blog berasal dari variabel CSS di bagian atas `src/assets/css/style.css`. Cukup ubah nilainya, dan seluruh halaman ikut berubah.

## Variabel utama

- `--navy`: warna pita judul di beranda dan footer.
- `--brand`: warna tombol dan elemen aktif.
- `--link`: warna tautan dan judul saat disorot.
- `--bg` dan `--surface`: latar halaman dan latar kartu.
- `--ink` dan `--muted`: warna teks utama dan teks pendukung.

## Mode gelap

Nilai untuk mode gelap ada di blok `:root[data-theme="dark"]`. Mode otomatis mengikuti jam (terang pukul 06.00 sampai 17.59), dan pilihan manual dari tombol di navbar disimpan di browser.

## Contoh: ganti biru menjadi hijau tua

```css
:root {
  --navy: #0B3D2E;
  --brand: #198754;
  --link: #146C43;
}
```

Simpan, jalankan build, dan lihat hasilnya. Cek kontras teks putih di atas `--navy` agar tetap mudah dibaca.
