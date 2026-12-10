README - LangkahBelajar

Kelompok NEX (K02)<br/>Ibrahim Ferizarizqi Permana - 18224120<br/>Adham Sachadeva Purwadi - 18224030

Dokumentasi microservice dan integrasi untuk II3160 Teknologi Sistem Terintegrasi dan II3140 Pengembangan Aplikasi Web dan Mobile. Diperbarui 10 Desember 2026.

Mulai memakai LangkahBelajar

Pindai QR aplikasi web untuk langsung membuka LangkahBelajar di ponsel. QR panduan Expo membuka halaman peluncur di browser. Halaman itu memuat tombol dan QR sesi Expo Go terbaru; Metro di laptop harus tetap berjalan.

Aplikasi web: https://nex.stei.site/api/app/

Panduan Expo Go SDK 58 (buka di browser): https://nex.stei.site/api/expo-go

1. Buka aplikasi, pilih Daftar, lalu isi nama pendamping, email unik, dan password minimal 10 karakter. Gunakan data sintetis untuk demonstrasi.

2. Masuk, tambahkan profil anak, kemudian atur kebutuhan belajar. Buka profil anak dan pilih Mulai sesi belajar. Ikuti latihan serta catat hasil dan bantuan yang diberikan.

3. Gunakan menu Progres, Materi, dan Profil. Login dan penyimpanan hasil memerlukan internet; materi yang sudah disimpan dapat dibuka offline.

Aplikasi mobile native Expo SDK 58 (apps/mobile) memiliki auth stack, 4 tab (Anak, Kenal Budaya, Progres, Akun), validasi form Zod, ApiService.js dengan login Bearer token, layar Pendamping untuk berbagi dan mencabut akses, serta 23 unit test Jest. APK rilis dibangun lewat EAS (eas.json profil release-apk) dan dibagikan melalui GitHub Release.


---


1. Tentang layanan

LangkahBelajar membantu pendamping mengatur latihan bertahap untuk anak sekolah dasar. API menyediakan akun pendamping, profil anak, sesi latihan, pencatatan hasil, progres, rutinitas, dan catatan. Satu anak dapat didampingi bersama oleh orang tua dan guru; guru yang mendampingi banyak anak memakai dasbor dan laporan periode. Gunakan data sintetis untuk demonstrasi dan pengujian.

Keperluan | Tautan
Base URL API (STB) | https://nex.stei.site/api
Layanan Integrasi (Vercel) | https://langkahbelajar-integration.vercel.app
Swagger UI | https://nex.stei.site/api/docs
Kontrak OpenAPI | https://nex.stei.site/api/openapi.json
Koleksi Postman | https://nex.stei.site/api/postman.json
Repositori | https://github.com/adhsuch/LangkahBelajar
Dokumen ini | https://nex.stei.site/api/README.pdf

2. Konteks bisnis

Masalah dan pengguna. LangkahBelajar ditujukan bagi anak sekolah dasar dengan ADHD, disleksia, dan autisme yang berlatih kemampuan dasar: membaca, menulis, berhitung, mengikuti instruksi, keterlibatan, dan rutinitas. Anak memakai aktivitas, sedangkan orang tua atau guru menjadi pendamping yang memilih target dan meninjau hasil. Karena itu, pihak yang menilai manfaat dan membiayai layanan adalah pendamping atau lembaganya, bukan anak.

Model yang dipilih: gratis untuk keluarga, berbayar untuk lembaga. Satu keluarga umumnya hanya memiliki satu anak berkebutuhan khusus dan sudah menanggung biaya terapi, sehingga paket keluarga berbayar sulit diterima. Sebaliknya, Sekolah Luar Biasa (SLB), sekolah inklusi, dan klinik tumbuh kembang mendampingi banyak anak sekaligus dan membutuhkan dokumentasi perkembangan. Yang dijual kepada lembaga adalah alat kerja lembaga, bukan latihan yang sama dengan versi gratis.

Segmen | Yang diperoleh | Biaya
Keluarga | Semua latihan, Ruang Anak, progres, catatan, rutinitas, Kenal Budaya, dan berbagi profil anak dengan guru atau terapis | Gratis
Guru atau terapis perorangan | Fitur yang sama untuk beberapa anak, termasuk dasbor dan laporan periode | Gratis sampai batas yang direncanakan (3 anak per pendamping)
SLB, sekolah inklusi, klinik tumbuh kembang | Dasbor kelas, laporan untuk Program Pembelajaran Individual (PPI), akun lembaga dengan serah terima data saat guru berganti, dan pelatihan pendamping | Lisensi per anak per tahun (hipotesis Rp100-200 ribu); dapat dibiayai CSR, yayasan, atau hibah pendidikan inklusif

Angka harga di atas masih hipotesis dan belum divalidasi dengan calon pengguna.

Alur adopsi. Orang tua mencoba gratis, lalu membagikan profil anak kepada guru atau terapis. Lembaga melihat manfaatnya untuk banyak anak, lalu berlangganan atau disponsori. Pembayaran lembaga dilakukan di luar aplikasi melalui kerja sama (MoU) dan tagihan, lalu paket diaktifkan dari sisi server. Aplikasi tidak menampilkan pilihan paket atau tombol bayar.

Blok Business Model Canvas | Isi
Segmen pelanggan | Orang tua anak SD dengan ADHD, disleksia, autisme; SLB dan sekolah inklusi; klinik tumbuh kembang
Proposisi nilai | Latihan dasar bertahap yang diatur per anak, progres yang jelas untuk pendamping, laporan untuk PPI, aman dan tanpa iklan
Saluran | Komunitas orang tua anak berkebutuhan khusus, sekolah dan klinik, rekomendasi terapis, web (PWA) dan Android
Hubungan pelanggan | Swalayan untuk keluarga; pendampingan dan pelatihan untuk lembaga
Sumber pendapatan | Lisensi lembaga per anak per tahun, sponsor CSR atau hibah, pelatihan pendamping
Sumber daya utama | Bank latihan, desain aksesibel, data progres, API mitra konten
Aktivitas utama | Menyusun latihan bersama ahli pendidikan khusus, mengembangkan aplikasi, menjaga keamanan data anak
Mitra utama | SLB dan klinik, kelompok penyedia konten (NusaJejak, Senandika Sunyi), ahli pendidikan khusus
Struktur biaya | Server (STB dan Vercel), pengembangan, kurasi konten bersama ahli, pemasaran ke lembaga

Prinsip yang dijaga. Tidak ada iklan, karena pengguna adalah anak dan iklan mengganggu anak dengan ADHD. Data anak tidak dijual dan tidak dipakai untuk keperluan lain; data pribadi anak dilindungi UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi sehingga persetujuan orang tua diperlukan. LangkahBelajar diposisikan sebagai alat bantu belajar pendamping, bukan alat diagnosis atau terapi. Fitur aksesibilitas dan latihan inti tidak dikunci di balik pembayaran.

Tahap | Isi | Status
Tahap 1: dampingi bersama | Daftar dan pencabutan akses pendamping (GET dan DELETE /children/{id}/caregivers), dasbor banyak anak (GET /dashboard), laporan periode yang dapat dicetak atau disimpan sebagai PDF (GET /children/{id}/report). Berada di BC Pendampingan serta Identitas dan Akses yang sudah ada di makalah. | Selesai di web, API, dan Android; Android memerlukan APK baru
Tahap 2: akun lembaga | Data lembaga dengan admin dan guru, serah terima pendampingan saat guru berganti, catatan persetujuan orang tua, batas gratis 3 anak per pendamping. Perluasan BC Identitas dan Akses di luar lingkup makalah. | Rencana
Tahap 3: komersial | Paket lisensi yang diaktifkan manual dari server, format laporan PPI yang disusun bersama guru SLB mitra pilot. | Rencana

Validasi. Wawancara 5-10 orang tua dan 2-3 SLB atau klinik tentang kebutuhan dan kesediaan membayar, lalu pilot gratis satu semester di satu SLB. Metrik yang diukur: anak aktif per minggu, sesi per anak per minggu, retensi setelah 4 minggu, dan persentase pendamping yang membuka laporan.


---


3. Arsitektur deployment

```
Klien HTTPS -> Cloudflare Tunnel -> Nginx host:80
             -> gateway:80 (127.0.0.1:8080 di STB)
             -> Core API:4000 -> PostgreSQL (127.0.0.1:5432)
Core API:4000 -> Layanan Integrasi Vercel (ACL + cache + fallback)
             -> NusaJejak + Senandika Sunyi + Wikipedia ID
```

STB menjalankan Armbian aarch64 hanya dengan 4 container inti (Core API, PostgreSQL, Gateway Nginx, Cloudflare Tunnel); container integrasi dan provider demo telah dihapus dari STB. Layanan integrasi (Tugas 3) berjalan terpisah di Vercel (https://langkahbelajar-integration.vercel.app). Database memakai named volume di penyimpanan SanDisk dan hanya mengikat 127.0.0.1:5432 (tidak terbuka ke internet).

Container (STB) | Batas memori | Batas CPU
Core API | 256 MiB | 0,5
PostgreSQL | 256 MiB | 0,5
Gateway Nginx | 64 MiB | 0,25
Cloudflare connector | 128 MiB | 0,25
Total STB | 704 MiB | 1,5

Route tunnel kelas mengarah ke http://localhost:80 untuk /api dan https://localhost:1122 untuk aaPanel. Karena kedua alamat itu milik STB, connector memakai jaringan host melalui docker-compose.course.yml. API dan database tetap memakai bridge privat. aaPanel dibuka lewat https://nex.stei.site/aapanel. Jalankan connector NEX hanya di STB. Connector duplikat di Fedora, yang tidak memiliki origin pada port 80, terbukti menyebabkan sebagian respons publik 502; nonaktifkan cloudflared.service laptop dengan autentikasi admin.


---


4. Cara memperoleh akses

Pengguna aplikasi: buat akun pendamping sintetis dengan email unik melalui POST /auth/register. Password harus berisi 10-128 karakter. Respons mengembalikan user dan cookie sesi lb_session yang bersifat HttpOnly, Secure, dan SameSite=Strict. Login memakai POST /auth/login; logout memakai POST /auth/logout.

Kelompok lain: hubungi anggota NEX melalui kanal komunikasi kelas. Sebutkan nama kelompok dan kebutuhan akses. Setiap kelompok mendapat API key tersendiri dengan scope skills:read. Kirim key sebagai header X-API-Key saat memanggil GET /partner/skills. Key ini tidak memberi akses ke data anak, sesi, atau catatan pendamping.

Operator dapat membuat key dengan perintah berikut di lingkungan backend. Simpan hasilnya secara privat dan kirim hanya kepada kelompok penerima. Untuk mencabut akses, ubah active menjadi false pada record api_clients kelompok tersebut; hanya hash key yang disimpan di database.

```
npm run api-key:create -w @langkahbelajar/api -- \
  "nama-kelompok" skills:read
```

Akun uji: tidak ada password bersama yang dipublikasikan. Gunakan registrasi mandiri dengan email @example.test yang unik dan profil anak sintetis. Pada Postman, jalankan Register atau Login terlebih dahulu agar cookie jar terisi.

5. Contoh request

```
BASE="https://nex.stei.site"
curl -i "$BASE/api/health"
# Respons 200: {"status":"ok"}
```

```
umask 077
curl -i -c session.cookies "$BASE/api/auth/register" \
  -H "Content-Type: application/json" --data @- <<'JSON'
{
  "email": "pendamping-unik@example.test",
  "password": "example-test-password",
  "displayName": "Pendamping Contoh"
}
JSON
curl -i -b session.cookies "$BASE/api/auth/me"
```

```
curl -i "$BASE/api/partner/skills" \
  -H "X-API-Key: $PARTNER_API_KEY"
```

Isi PARTNER_API_KEY secara lokal dari key yang diberikan privat. Respons partner berisi enam kode keterampilan: READING, WRITING, COUNTING, INSTRUCTIONS, ENGAGEMENT, dan ROUTINE. Jangan memasukkan key atau session.cookies ke Git.

Swagger UI menyediakan Try it out dan Authorize untuk PartnerKey. Cookie tidak dapat diisi manual melalui JavaScript browser. Gunakan sesi dari login pada origin yang sama; jika dibatasi browser, gunakan Postman atau contoh curl dengan cookie jar. Semua request body dibatasi 32 KiB.


---


6. Daftar endpoint

Semua path pada tabel berada di bawah /api. Rincian body, parameter, contoh nilai, dan skema respons tersedia pada Swagger UI dan OpenAPI. Operasi yang membaca data anak memerlukan hubungan akses pendamping dengan anak tersebut. ID tidak dikenal atau tidak boleh diakses mengembalikan 404.

Kelompok | Method dan path
Health dan partner | GET /health; GET /partner/skills
Akun | POST /auth/register, /auth/login, /auth/logout, /auth/password; GET/PATCH /auth/me
Profil anak | GET/POST /children; GET/PATCH /children/{id}; GET/POST /children/{id}/caregivers; DELETE /children/{id}/caregivers/{caregiverId}
Preferensi dan skill | GET/PATCH /children/{id}/learning-profile; GET /skills; GET /children/{id}/skills
Sesi latihan | POST /children/{id}/sessions; GET /children/{id}/sessions/resumable; GET /sessions/{id}
Perubahan sesi | PATCH /sessions/{id}/start, /pause, /resume, /stop
Hasil dan langkah | POST /sessions/{id}/steps/{stepId}/results; POST /sessions/{id}/steps/{stepId}/advance
Progres | GET /children/{id}/progress; GET /children/{id}/progress/{skillCode}; POST /children/{id}/progress/{skillCode}/review
Rutinitas dan catatan | GET/PATCH /children/{id}/routines; GET/POST /children/{id}/notes; GET /children/{id}/summaries
Dasbor dan laporan | GET /dashboard; GET /children/{id}/report?from=YYYY-MM-DD&to=YYYY-MM-DD
Katalog dan integrasi | GET /materials; GET /materials/stored; GET /activities; GET /integrations/status

Parameter dan validasi yang perlu diperhatikan

Parameter | Aturan
id dan stepId | UUID dari respons API. Akses diverifikasi per pendamping.
skill dan skillCode | Salah satu dari enam kode keterampilan.
level | Bilangan bulat 1-10; wajib untuk /materials dan /activities.
format | TEXT, VISUAL, atau AUDIO; opsional pada /materials.
Idempotency-Key | Header wajib 8-128 karakter saat mengirim hasil. Payload sama mengulang hasil secara aman; payload berbeda dengan key sama ditolak 409.

Format error

```
{"error":{"code":"VALIDATION_ERROR",
 "message":"Invalid input",
 "fields":[{"path":"email","message":"..."}]}}
```

Kode penting: 400 input tidak valid, 401 belum login/key tidak valid, 403 scope atau hak pemilik tidak cukup, 404 record tidak tersedia, 409 konflik, 422 sesi tidak sesuai anak, 429 batas percobaan, dan 500 gangguan layanan. Perubahan password berhasil mengembalikan 204 tanpa body.


---


7. Menjalankan di STB

Buat .env dari .env.example dan isi POSTGRES_PASSWORD, INTEGRATION_URL, INTEGRATION_API_KEY, serta TUNNEL_TOKEN secara lokal. Produksi HTTPS memakai COOKIE_SECURE=true dan TRUST_PROXY_HOPS=1. Token yang digunakan harus token tunnel kelas; token dari akun pribadi yang berbeda tidak menggantikan tunnel kelas.

```
export DOCKER_HOST=unix:///run/langkahbelajar-docker.sock
docker compose -f docker-compose.yml -f docker-compose.course.yml --profile public config --quiet
docker compose -f docker-compose.yml -f docker-compose.course.yml --profile public up -d --no-build
curl -i http://127.0.0.1:8080/api/health
```

Untuk instalasi baru, build image terlebih dahulu sesuai README.md. Sebelum migrasi atau pembaruan database, buat pg_dump pada penyimpanan privat. Pertahankan named volume; jangan menjalankan down -v atau menghapus volume database. Stack saat ini disiapkan melalui langkahbelajar-stack.service.

Internet STB kini memakai hotspot Wi-Fi. Uji 9-10 Desember tanpa Ethernet berhasil untuk SSH Tailscale, Core API publik, dan pemanggilan ke layanan integrasi Vercel. Connector Cloudflare duplikat pada laptop sudah dinonaktifkan.

8. Integrasi lintas kelompok (Tugas 3) dan hasil pemeriksaan

Layanan integrasi berjalan di luar STB pada https://langkahbelajar-integration.vercel.app (dokumentasi: apps/integration/README.txt). Tidak ada data atau identitas anak yang dikirim ke sistem mitra; seluruh transformasi melewati Anti-Corruption Layer (ACL) dengan timeout 2,5 detik, cache memori + PostgreSQL, dan fallback aman saat mitra mati.

Mitra / Sumber | Endpoint & Autentikasi | Pemetaan Fitur & Batas
k02-NusaJejak (Reyna & Geodipa) | GET https://nusajejak.stei.site/api/partner/destinations (X-API-Key) dan /events (publik) | Materi READING visual/teks, latihan urutan etika INSTRUCTIONS, kuis READING, menyalin kata WRITING, kegiatan ENGAGEMENT/ROUTINE. Batas 30 request/menit dari NEX, timeout 2,5 dtk, 1 retry.
k02-Senandika Sunyi (Syauqi & Rafi) | GET https://senandika-sunyi.stei.site/api/destinations (atau /partner/destinations dengan X-API-Key) | Latihan berhitung kontekstual Bali (COUNTING) dan materi/kuis READING budaya Bali. Batas 30 request/menit dari NEX, timeout 2,5 dtk, degradasi aman jika offline.
Wikipedia Indonesia (Public API) | GET https://id.wikipedia.org/api/rest_v1/page/summary/{judul} (User-Agent khusus) | Memperkaya ringkasan teks bacaan destinasi NusaJejak dengan cache memori.
Mitra memakai API NEX | GET https://nex.stei.site/api/partner/skills (X-API-Key per kelompok, scope skills:read) | Key unik aktif untuk k02-NusaJejak dan k02-Senandika Sunyi. Hanya mengembalikan 6 kode kemampuan dan maxLevel tanpa data anak. Batas 60 request/menit per key (lalu 429 dengan Retry-After); mitra menyimpan cache minimal 1 jam.

Pemeriksaan | Hasil yang benar-benar dijalankan
OpenAPI 3.1 | Validasi struktur lulus; 42 operasi dan 60 skema. Semua contoh request cocok dengan skema.
Pengujian otomatis | Typecheck, lint, 55 tes API, 18 tes integrasi (termasuk ACL mitra & fallback), 23 tes Jest mobile native, build produksi, dan 28 E2E browser lulus.
Live STB -> Vercel -> Mitra (10 Des) | GET /materials?skill=READING&level=1 (200 live, 14 materi), COUNTING L1 (5 aktivitas), INSTRUCTIONS L2 (4 aktivitas), /integrations/status: nusajejak OK, senandika-sunyi OK, wikipedia-id OK.
Mobile Bearer Auth (10 Des) | POST /auth/register (X-Client: mobile) -> 201 token; GET /auth/me & /materials dengan Authorization: Bearer -> 200 live.
Audio Indonesia | 73/73 MP3 sintetis lolos dekode; uji browser memutar MP3 asli termasuk offline.
Sisa pekerjaan final | APK baru untuk suara teks mitra dan fitur tahap 1, uji ulang di tablet Android setelah STB dapat diakses, dan rekaman video YouTube bersama kedua anggota.

9. Registry dan pengumpulan

Registry kelas memuat k02-NEX dengan URL https://nex.stei.site/api/docs (baris 37, SET H bersama k02-NusaJejak dan k02-Senandika Sunyi). Layanan integrasi Tugas 3 berada di https://langkahbelajar-integration.vercel.app dengan panduan pada apps/integration/README.txt.

Pastikan penilai memperoleh akses ke repositori GitHub, URL STB, URL layanan integrasi Vercel, README.pdf, Laporan_Testing.pdf, Aplikasi_Release.apk, dan link video YouTube sebelum batas pengumpulan 13 Desember 2026 pukul 23.59 WIB.


---


10. Screenshot aplikasi

Screenshot berwarna asli dari aplikasi NEX yang berjalan di STB. Akun dan profil pada gambar adalah data sintetis.

Gambar 1. Layar masuk aplikasi.

Gambar 2. Halaman anak, navigasi, dan tombol memulai sesi.


---


11. Latihan dan hasil tersimpan

Gambar 3. Latihan membaca dengan pilihan jawaban.

Gambar 4. Aplikasi mengonfirmasi jawaban sudah tersimpan di API STB.


---


12. Screenshot dokumentasi API

Screenshot berikut berasal dari halaman publik NEX saat pengujian, dengan warna tampilan asli. Dokumen menggunakan teks hitam di atas latar putih tanpa elemen dekoratif.

Gambar 5. Halaman Swagger dan petunjuk akses kelompok NEX.

Gambar 6. Try it out pada endpoint health, dengan respons server HTTP 200.

Dokumen ini merujuk bagian Kontrak API &amp; Autentikasi serta Tugas 2: Microservice di STB pada deck Tugas Besar TST-PWAM yang diberikan pengajar. Rincian pengujian tersimpan pada docs/TEST_REPORT.md.


---


13. Fitur kemitraan sekolah (tahap 1)

Screenshot dari build lokal dengan data sintetis: satu guru (Pak Budi), satu orang tua (Ibu Rina), dan tiga anak.

Gambar 7. Dasbor guru: sesi 7 hari terakhir, anak yang siap naik tahap, dan anak yang belum berlatih.

Gambar 8. Panel Dampingi bersama: pemilik profil melihat pendamping lain dan dapat mencabut akses.


---


Gambar 9. Laporan periode per kemampuan beserta catatan guru dan orang tua; tombol Cetak atau simpan PDF menghasilkan dokumen satu halaman A4.
