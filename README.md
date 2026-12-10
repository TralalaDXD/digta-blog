# DIGTA Blog

Blog statis tanpa framework. Satu-satunya dependensi adalah [marked](https://marked.js.org) untuk membaca Markdown. Artikel ditulis dalam Markdown, lalu `scripts/build.mjs` membuat semua HTML-nya, lengkap dengan meta SEO, data terstruktur, sitemap, daftar isi, dan artikel terkait. Bisa di-deploy ke **Cloudflare Workers** dan **GitHub Pages** dari kode yang sama.

## Daftar isi

1. [Struktur](#struktur)
2. [Perintah](#perintah)
3. [Menambah artikel](#menambah-artikel)
4. [Thumbnail dan gambar share](#thumbnail-dan-gambar-share)
5. [SEO on-page](#seo-on-page)
6. [Font khusus kategori Diary dan Sastra](#font-khusus-kategori-diary-dan-sastra)
7. [Daftar isi otomatis](#daftar-isi-otomatis)
8. [Artikel terkait](#artikel-terkait)
9. [Pengaturan site.config.json](#pengaturan-siteconfigjson)
10. [Kustomisasi tampilan](#kustomisasi-tampilan)
11. [Deploy dan file yang tidak ikut terdeploy](#deploy-dan-file-yang-tidak-ikut-terdeploy)
12. [Riwayat perubahan](#riwayat-perubahan)

## Struktur

```
digta-blog/
├─ package.json               Dependensi (marked) dan perintah npm run build
├─ site.config.json            Nama, url, menu, warna kategori, thumbnail default, font Diary, dll.
├─ scripts/build.mjs           Pembuat situs (node scripts/build.mjs)
├─ content/artikel/*.md        Artikel (satu file = satu artikel)
├─ src/assets/
│  ├─ css/style.css            Warna dan tampilan (variabel di bagian atas)
│  ├─ js/site.js               Tema terang/gelap, menu, pencarian, filter, halaman
│  └─ img/
│     ├─ digta-blog-lockup.svg Logo navbar (versi gelap dibuat otomatis saat build)
│     ├─ digta-icon.svg        Favicon
│     ├─ apple-touch-icon.png  Ikon 180×180 untuk iPhone dan logo publisher di data terstruktur
│     └─ og-default.jpg        Thumbnail default share, 1200×630
├─ public/                     File yang disalin apa adanya ke akar situs (mis. CNAME)
├─ wrangler.jsonc              Konfigurasi Cloudflare Workers (hanya mengunggah dist/)
├─ .github/workflows/pages.yml Deploy GitHub Pages
└─ dist/                       Hasil build (dibuat otomatis, tidak di-commit)
```

## Perintah

```bash
npm install                 # sekali saja: memasang marked ke node_modules/
npm run build               # membuat folder dist/ (sama dengan node scripts/build.mjs)
npx serve dist              # opsional: melihat hasil di komputer
```

Butuh Node.js 18 atau lebih baru.

Membuka `dist/index.html` langsung dengan `file://` tidak disarankan. Gunakan server lokal.

## Menambah artikel

Buat `content/artikel/nama-artikel.md`. Nama file menjadi alamat artikel: `resep-kopi.md` tampil di `/artikel/resep-kopi/`.

```markdown
---
title: Judul Artikel
description: Ringkasan satu atau dua kalimat (ideal 120–155 karakter).
date: 2026-12-10
topics: [Panduan, Desain]
---

Isi artikel dalam Markdown.
```

Semua field yang dikenali:

| Field | Wajib | Fungsi |
|---|---|---|
| `title` | ya | Judul artikel, juga dipakai di `<title>` dan Open Graph. |
| `description` | disarankan | Ringkasan di daftar artikel, meta description, dan share. Jika kosong, diambil 155 huruf pertama isi. |
| `date` | ya | Tanggal terbit `TAHUN-BULAN-TANGGAL`. Artikel diurutkan dari yang terbaru. |
| `topics` | disarankan | Satu atau beberapa kategori. Kategori **pertama** adalah kategori utama (warna sampul, breadcrumb, `article:section`). |
| `updated` | tidak | Tanggal diperbarui. Tampil sebagai "Diperbarui …" dan dipakai di `dateModified` serta `lastmod` sitemap. |
| `image` | tidak | Thumbnail share khusus, mis. `/assets/img/sampul-kopi.jpg`. Lihat bagian thumbnail. |
| `imageAlt` | tidak | Teks alternatif untuk `image`. Jika kosong, memakai judul. |
| `author` | tidak | Nama penulis. Jika kosong, memakai `author` di `site.config.json`. |
| `toc` | tidak | `toc: false` untuk mematikan daftar isi di artikel ini. |
| `related` | tidak | `related: false` untuk mematikan artikel terkait di artikel ini. |
| `draft` | tidak | `draft: true` membuat artikel tidak diterbitkan. |
| `slug` | tidak | Alamat sendiri, menggantikan nama file. |

Gambar di isi: `![alt](/assets/img/foto.webp "judul")`. Tanda `/` di awal berarti folder `src/assets/`. Simpan gambar di `src/assets/img/`, sebaiknya WebP dan lebar maksimal sekitar 1600 px.

Build otomatis menambahkan `width` dan `height` asli pada gambar PNG, JPG, GIF, dan WebP lokal (mencegah tata letak bergeser). Gambar pertama dimuat segera (`fetchpriority="high"`), gambar berikutnya dimuat saat digulir (`loading="lazy"`).

### Sintaks Markdown

Markdown dibaca oleh pustaka **marked** dalam mode GFM (gaya GitHub):

| Sintaks | Contoh |
|---|---|
| Judul | `## Subjudul`, `### Sub-subjudul` (sampai `######`) |
| Tebal, miring | `**tebal**` atau `__tebal__`, `*miring*` atau `_miring_` |
| Coret | `~~teks~~` |
| Kode | `` `kode` `` dan blok ```` ``` ```` |
| Daftar bertingkat | sub-poin menjorok **dua spasi** di bawah poin induk |
| Checklist | `- [x] selesai`, `- [ ] belum` |
| Tabel | baris `\| a \| b \|` dengan pemisah `\|---\|---\|`; perataan `:---` kiri, `---:` kanan, `:---:` tengah |
| Kutipan, garis | `> kutipan`, `---` |
| Escape | `\*bintang\*` agar tanda tampil apa adanya |
| Tautan otomatis | `<https://digta.my.id>` atau tulis URL langsung |
| HTML mentah | ikut tampil apa adanya |

Checklist di halaman hanya tampilan (tidak bisa dicentang pembaca). Tabel lebar bisa digulir ke samping di ponsel. Catatan kaki `[^1]` belum didukung.

Build menyesuaikan hasil marked dengan fitur blog: id judul unik untuk daftar isi, path gambar dan tautan berawalan `/`, ukuran gambar otomatis, `rel="noopener"` di tautan luar, dan patahan baris untuk Sastra. Penyesuaian ini ada di fungsi `markdown()` pada `scripts/build.mjs`. Tampilan checklist, tabel, dan coret ada di bagian "sintaks GFM" pada `style.css`.

Beri satu baris kosong antara gambar dan paragraf berikutnya agar keduanya terpisah.

## Thumbnail dan gambar share

Setiap artikel punya satu thumbnail. Thumbnail itu dipakai di **sampul kartu beranda** (artikel utama dan daftar) dan di meta share `og:image`, `twitter:image`, serta `image` di data terstruktur. Di halaman artikel sendiri thumbnail tidak ditampilkan. Urutan pemilihannya:

1. `image` di front matter, jika diisi.
2. Gambar **pertama** di isi artikel. Contoh gambar di dalam blok kode atau `kode` diabaikan, begitu juga gambar lokal yang filenya tidak ada.
3. **Gambar kategori** dari `topicImages` di `site.config.json`. Kategori dicek berurutan sesuai `topics`; yang pertama punya gambar dipakai.
4. Thumbnail default `src/assets/img/og-default.jpg` (dari `defaultImage`).

Beranda dan halaman 404 sendiri selalu memakai thumbnail default untuk meta share.

**Menambah gambar kategori:** simpan gambar di `src/assets/img/` (misalnya buat folder `kategori/`), lalu daftarkan di `site.config.json`:

```json
"topicImages": {
  "Diary": "/assets/img/kategori/diary.webp",
  "Digta": "/assets/img/kategori/digta.jpg"
}
```

Nama kategori tidak peduli huruf besar/kecil. Ukuran yang disarankan 1200×630 px, WebP atau JPG, di bawah 150 KB. Kalau path salah atau file tidak ada, build menampilkan peringatan `! Gambar kategori … tidak ditemukan` dan artikel memakai gambar default; build tidak gagal.

**Tampilan di beranda:** gambar dipotong mengisi kotak sampul (rasio 1200:630, `object-fit: cover`), dengan label kategori utama kecil di pojok kiri bawah. Gambar artikel utama dimuat segera, kartu lain dimuat saat digulir. Warna kategori (`topicColors`) tetap dipakai sebagai latar selama gambar dimuat. Pengaturannya ada di aturan `.cover` pada `style.css`. Untuk menghilangkan label kategori, hapus aturan `.cover span` dan bagian `<span>` di fungsi `cover()` pada `scripts/build.mjs`.

Gambar artikel dipakai apa adanya (build tidak mengecilkan gambar), jadi kompres gambar sebelum diunggah agar beranda tetap ringan.

**Mengganti thumbnail default:** timpa `src/assets/img/og-default.jpg` dengan gambar baru berukuran **1200×630 px**, format JPG atau PNG, di bawah 300 KB. Kalau nama filenya berbeda, ubah `defaultImage` dan `defaultImageAlt` di `site.config.json`.

Catatan format: WhatsApp dan Facebook tidak membaca SVG untuk gambar share. Untuk `image` khusus, JPG atau PNG paling aman; WebP sudah didukung sebagian besar platform tetapi kadang gagal di WhatsApp versi lama.

Setelah deploy, periksa hasil share lewat [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) dan [Rich Results Test](https://search.google.com/test/rich-results). WhatsApp menyimpan cache pratinjau, jadi perubahan gambar bisa baru terlihat beberapa hari kemudian.

## SEO on-page

Yang dibuat otomatis oleh build (selama `url` di `site.config.json` terisi):

- **Semua halaman:** `<title>`, meta description, `robots` (`max-image-preview:large`), canonical, Open Graph lengkap (url, title, description, type, site_name, locale, image beserta ukuran dan alt), Twitter Card `summary_large_image`, `theme-color`, favicon SVG, dan apple-touch-icon.
- **Beranda:** JSON-LD `WebSite` dan `Blog` (beserta publisher dan 10 artikel terbaru).
- **Artikel:** JSON-LD `BlogPosting` (headline, description, image, datePublished, dateModified, author, publisher dengan logo, articleSection, keywords, wordCount) dan `BreadcrumbList`; meta `article:published_time`, `article:modified_time`, `article:section`, `article:tag`, dan `author`; id unik di setiap judul.
- **Halaman 404:** `noindex`.
- **robots.txt** dan **sitemap.xml** dengan `lastmod` (memakai `updated` jika ada).

Jika `url` dikosongkan, canonical, og:url, og:image, dan sitemap **tidak** dibuat. Jangan kosongkan untuk situs produksi.

Tips menulis: satu `#` judul sudah dibuat dari `title`, jadi mulai isi artikel dari `##`. Tulis `description` yang unik di setiap artikel, dan isi teks alt untuk setiap gambar.

## Font khusus kategori Diary dan Sastra

Ada dua gaya untuk tulisan personal, dipicu oleh kategori di `topics`:

| Penulisan | Gaya |
|---|---|
| `topics: [Diary]` | **Diary biasa** (cerita/prosa): judul, subjudul, daftar isi, dan "Artikel terkait" memakai huruf tulisan tangan **Caveat**; isi memakai huruf serif **Lora** dengan jarak baris lega; warna aksen ungu. |
| `topics: [Diary, Sastra]` atau `topics: [Sastra]` | **Sastra** (sajak/puisi): seperti Diary, tetapi isi **full Caveat** 24 px, rata tengah, kolom lebih sempit, **patahan baris dipertahankan**, dan **tanpa daftar isi**. |

Posisi kategori dalam `topics` bebas. Artikel dengan `Sastra` saja otomatis mendapat gaya Sastra.

Font dimuat dari Google Fonts lewat **satu** tautan (Caveat dan Lora sekaligus), **hanya di halaman Diary/Sastra**, jadi halaman lain tetap ringan. Browser hanya mengunduh font yang benar-benar terpakai.

**Menulis sajak:**

```markdown
---
title: Hujan di Jendela
date: 2026-12-11
topics: [Diary, Sastra]
---

Hujan turun pelan
di jendela yang lupa ditutup

Lalu sunyi datang
duduk di kursi sebelah
```

Satu baris di file menjadi satu baris di halaman, dan baris kosong menjadi jeda antarbait. Jangan awali baris sajak dengan `-`, `*`, `>`, atau angka diikuti titik, karena baris seperti itu terbaca sebagai daftar atau kutipan.

**Mengubah:**

- Nama kategori pemicu: `diary.topic` (bawaan `Diary`) dan `diary.literaryTopic` (bawaan `Sastra`) di `site.config.json`, misalnya diganti `Jurnal` atau `Puisi`.
- Font: ganti `diary.fontsUrl` dengan tautan Google Fonts lain, lalu ubah `--hand` (tulisan tangan) dan `--serif` (isi Diary) di bagian "artikel kategori Diary" pada `style.css`.
- Isi Diary biasa memakai font bawaan blog, bukan Lora: hapus `font-family:var(--serif);` dari aturan `.is-diary .prose`.
- Sastra tidak rata tengah: hapus `;text-align:center` di aturan `.is-sastra .prose` (bagian "sub-Diary Sastra" di `style.css`).
- Ukuran huruf Sastra: ubah `24px` di aturan yang sama.
- Warna aksen: `--diary` di bagian Diary (ada versi terang dan gelap). Warna sampul di beranda: `topicColors` di `site.config.json`.

**Self-host (tanpa Google Fonts):** taruh file `.woff2` di `src/assets/fonts/`, tambahkan `@font-face` untuk Caveat dan Lora di `style.css`, lalu kosongkan `diary.fontsUrl` (`""`).

## Daftar isi otomatis

Dibuat dari judul `##` dan `###` artikel, tampil di bawah judul artikel dalam kotak yang bisa dilipat. `###` menjadi sub-daftar dari `##` di atasnya.

- Batas minimum judul: `tocMinHeadings` di `site.config.json` (bawaan 2). Artikel dengan judul lebih sedikit tidak menampilkan daftar isi.
- Mematikan untuk satu artikel: `toc: false` di front matter.
- Artikel Sastra tidak pernah menampilkan daftar isi.
- Tampilan: bagian "daftar isi otomatis" di `style.css`.

## Artikel terkait

Tampil di akhir artikel. Urutan dipilih dari jumlah kategori yang sama, lalu kategori utama yang sama, lalu tanggal terbaru. Jika artikel lain belum cukup mirip, sisanya diisi artikel terbaru.

- Jumlah: `relatedPosts` di `site.config.json` (bawaan 3, `0` untuk mematikan di semua artikel).
- Mematikan untuk satu artikel: `related: false` di front matter.
- Tampilan: bagian "artikel terkait" di `style.css`.

## Pengaturan site.config.json

| Kunci | Fungsi |
|---|---|
| `name`, `tagline`, `description` | Nama blog, judul beranda, dan deskripsi situs. |
| `url` | Alamat final tanpa `/` di akhir, mis. `https://blog.digta.my.id`. Wajib untuk SEO. |
| `mainSite` | Situs utama (tautan footer, `url` publisher). |
| `author` | Penulis bawaan artikel dan nama publisher. |
| `locale`, `timezone` | `og:locale` dan zona waktu tanggal terbit (bawaan `id_ID`, `+07:00`). |
| `themeColor` | Warna bilah browser di ponsel. |
| `defaultImage`, `defaultImageAlt` | Thumbnail default share dan teks alt-nya. |
| `logoImage` | Logo publisher di data terstruktur (PNG). |
| `topicImages` | Gambar thumbnail per kategori, dipakai jika artikel tidak punya gambar. |
| `menu` | Menu navbar. `button: true` membuat tombol menonjol. |
| `postsPerPage` | Jumlah artikel per halaman di beranda. |
| `relatedPosts` | Jumlah artikel terkait. |
| `tocMinHeadings` | Jumlah judul minimum agar daftar isi tampil. |
| `diary.topic`, `diary.literaryTopic`, `diary.fontsUrl` | Kategori pemicu gaya Diary dan Sastra, serta tautan font-nya. |
| `defaultColor`, `topicColors` | Warna sampul per kategori di beranda. |

## Kustomisasi tampilan

- **Logo:** timpa dua file SVG di `src/assets/img/`. Versi gelap logo dibuat otomatis saat build (daftar warnanya ada di bagian "versi gelap logo" pada `scripts/build.mjs`). Ganti juga `apple-touch-icon.png` (180×180).
- **Warna:** ubah variabel di bagian atas `src/assets/css/style.css`.
- **Menu, nama, tagline, kategori:** `site.config.json`.

## Deploy dan file yang tidak ikut terdeploy

**Cloudflare Workers:** hubungkan repo di dashboard, lalu isi Build command `npm install && npm run build` dan Deploy command `npx wrangler deploy`. Jika Build command sebelumnya `node scripts/build.mjs`, **wajib diganti**, karena tanpa `npm install` build gagal mencari `marked`.

`wrangler.jsonc` hanya mengunggah folder `dist/`. Jadi `content/`, `scripts/`, `node_modules/`, `package.json`, `README.md`, `site.config.json`, dan `.github/` tidak pernah ikut terdeploy. Sebagai pengaman tambahan, build menulis `dist/.assetsignore` yang mengecualikan file berikut walau sempat tersalin ke `dist/`:

```
.assetsignore  .DS_Store  Thumbs.db  *.md  *.map  *.psd  *.ai  *.fig  *.xcf  *.sketch
```

Untuk menambah pengecualian, ubah daftar di bagian akhir `scripts/build.mjs` (baris yang menulis `.assetsignore`). Formatnya sama seperti `.gitignore`. Hindari menyimpan file sumber desain di `src/assets/`, karena isi folder itu disalin ke `dist/`.

**GitHub Pages:** Settings, Pages, Source, **GitHub Actions**. Workflow sudah menjalankan `npm install` sebelum build. Untuk domain sendiri, buat `public/CNAME` berisi nama domain. Canonical tetap mengarah ke `url` di `site.config.json`, jadi mesin pencari tahu alamat utamanya.

Semua path di halaman relatif, jadi aman di alamat dengan subfolder repo.

## Riwayat perubahan

**Desember 2026**

- `url` diisi `https://blog.digta.my.id`, sehingga canonical, og:url, og:image, dan sitemap aktif.
- Meta SEO lengkap: robots, Open Graph image, Twitter Card, `og:locale`, meta `article:*`, `theme-color`, apple-touch-icon, `noindex` di 404.
- JSON-LD diperluas: `WebSite`, `Blog`, `BlogPosting` lengkap, dan `BreadcrumbList`.
- Thumbnail share: field `image`, gambar pertama artikel, atau `og-default.jpg` (baru, 1200×630).
- Field front matter baru: `image`, `imageAlt`, `updated`, `author`, `toc`, `related`.
- Gambar otomatis diberi `width`/`height`; gambar pertama dimuat segera, sisanya lazy.
- Id judul dijamin unik dalam satu artikel.
- Daftar isi otomatis dan artikel terkait.
- Gaya khusus kategori Diary (judul Caveat, isi Lora).
- `dist/.assetsignore` untuk Cloudflare Workers.
- Gambar contoh dikonversi dari PNG 1,8 MB ke WebP 140 KB.
- Parser Markdown diganti pustaka **marked** (GFM): checklist, daftar bertingkat, tabel, coret, `_miring_`, `__tebal__`, escape, tautan otomatis, HTML mentah. Ditambahkan `package.json`; workflow GitHub dan Build command Cloudflare kini menjalankan `npm install`.
- Thumbnail gambar di kartu beranda, dengan urutan: gambar artikel, gambar kategori (`topicImages`), lalu gambar default. Urutan yang sama dipakai untuk `og:image`. Deteksi gambar pertama kini mengabaikan contoh di blok kode.
- Contoh artikel Diary: `content/artikel/catatan-pertama-di-blog-ini.md` (boleh dihapus).
- Gaya Sastra (sub-Diary): isi full Caveat, rata tengah, patahan baris dipertahankan, tanpa daftar isi. Contoh: `content/artikel/sajak-hujan.md` (boleh dihapus).
- Huruf besar di awal paragraf (drop cap) Diary dihapus; huruf pertama kembali normal.

## Catatan

- Artikel di `content/artikel/` hanya contoh tentang kustomisasi blog ini. Hapus atau ganti dengan tulisan Anda.
- Belum ada: RSS, halaman statis per topik, tombol bagikan, catatan kaki Markdown, halaman Tentang/Kontak, dan 404 HTML mandiri.
