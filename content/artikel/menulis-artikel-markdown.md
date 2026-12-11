---
title: Menulis Artikel Baru dengan Markdown
description: Setiap artikel adalah satu file .md di content/artikel, dengan data di bagian atas file.
date: 2026-12-06
updated: 2026-12-12
topics: [Panduan, Kustomisasi]
draft: true
---

Artikel ditulis sebagai file Markdown di folder `content/artikel/`. Nama file menjadi alamat artikel, misalnya `resep-kopi.md` tampil di `/artikel/resep-kopi/`.

## Data di bagian atas file

```markdown
---
title: Judul Artikel
description: Ringkasan satu atau dua kalimat.
date: 2026-12-10
topics: [Panduan, Desain]
---
```

- `title`: judul artikel.
- `description`: dipakai di daftar artikel dan sebagai deskripsi pencarian.
- `date`: tanggal terbit, format `TAHUN-BULAN-TANGGAL`. Artikel diurutkan dari yang terbaru.
- `topics`: satu atau beberapa kategori.
- `draft: true`: artikel tidak ikut diterbitkan.
- `slug`: opsional, untuk memilih alamat sendiri.

## Isi artikel

Markdown dibaca oleh pustaka marked dengan gaya GitHub. Yang didukung: judul, paragraf, **tebal**, *miring*, ~~coret~~, daftar bertingkat, checklist, tabel, kutipan, blok kode, tautan, dan gambar.

Checklist dan tabel ditulis seperti ini:

```markdown
- [x] Sudah selesai
- [ ] Belum selesai
  - sub-poin menjorok dua spasi

| Nama | Harga |
|:-----|------:|
| Kopi | 10.000 |
```

Gambar ditulis dengan teks alt dan judul:

```markdown
![Deskripsi gambar](/assets/img/foto.webp "Judul gambar")
```

Tanda `/` di awal path berarti folder `src/assets/`, dan build menyesuaikannya agar jalan di GitHub Pages maupun Cloudflare. HTML mentah ikut tampil apa adanya, tetapi sebaiknya tetap pakai Markdown agar rapi.
