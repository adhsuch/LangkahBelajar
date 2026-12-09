README - LangkahBelajar

Kelompok NEX (K02)<br/>Ibrahim Ferizarizqi Permana - 18224120<br/>Adham Sachadeva Purwadi - 18224030

Dokumentasi microservice untuk II3160 Teknologi Sistem Terintegrasi dan II3140 Pengembangan Aplikasi Web dan Mobile. Diperbarui 9 Desember 2026.

Mulai memakai LangkahBelajar

Pindai QR aplikasi web untuk langsung membuka LangkahBelajar di ponsel. QR panduan Expo membuka halaman peluncur di browser. Halaman itu memuat tombol dan QR sesi Expo Go terbaru; Metro di laptop harus tetap berjalan.

Aplikasi web: https://nex.stei.site/api/app/

Panduan Expo Go SDK 58 (buka di browser): https://nex.stei.site/api/expo-go

1. Buka aplikasi, pilih Daftar, lalu isi nama pendamping, email unik, dan password minimal 10 karakter. Gunakan data sintetis untuk demonstrasi.

2. Masuk, tambahkan profil anak, kemudian atur kebutuhan belajar. Buka profil anak dan pilih Mulai sesi belajar. Ikuti latihan serta catat hasil dan bantuan yang diberikan.

3. Gunakan menu Progres, Materi, dan Profil. Login dan penyimpanan hasil memerlukan internet; materi yang sudah disimpan dapat dibuka offline.

Untuk Expo Go: pasang versi yang mendukung SDK 58. Pindai QR panduan memakai Kamera dan buka halaman di browser, lalu tekan Buka LangkahBelajar di Expo Go. Jika halaman dibuka di laptop, Android dapat memindai QR sesi di halaman itu memakai Scan QR code di Expo Go. Jika sesi pengembangan berhenti, gunakan aplikasi web. Aplikasi Expo memakai WebView; APK rilis dan uji ponsel fisik belum dilakukan.


---


1. Tentang layanan

LangkahBelajar membantu pendamping mengatur latihan bertahap untuk anak sekolah dasar. API menyediakan akun pendamping, profil anak, sesi latihan, pencatatan hasil, progres, rutinitas, dan catatan. Gunakan data sintetis untuk demonstrasi dan pengujian.

Keperluan | Tautan
Base URL API | https://nex.stei.site/api
Swagger UI | https://nex.stei.site/api/docs
Kontrak OpenAPI | https://nex.stei.site/api/openapi.json
Koleksi Postman | https://nex.stei.site/api/postman.json
Repositori | https://github.com/adhsuch/LangkahBelajar
Dokumen ini | https://nex.stei.site/api/README.pdf

2. Arsitektur deployment

```
Klien HTTPS -> Cloudflare Tunnel -> Nginx host:80
             -> gateway:80 (127.0.0.1:8080 di STB)
             -> Core API:4000 -> PostgreSQL:5432
```

STB menjalankan Armbian aarch64. Database memakai named volume di penyimpanan SanDisk. Tidak ada port database yang dipublikasikan. Frontend PWAM tersedia di /api/app/ pada origin yang sama. Container integrasi dan katalog demo sintetis berjalan di bridge privat STB; tidak ada port tambahan yang dipublikasikan. Katalog demo bukan integrasi nyata dengan kelompok lain.

Container | Batas memori | Batas CPU
Core API | 256 MiB | 0,5
PostgreSQL | 256 MiB | 0,5
Gateway Nginx | 64 MiB | 0,25
Cloudflare connector | 128 MiB | 0,25
Integrasi demo | 96 MiB | 0,25
Provider sintetis | 64 MiB | 0,25
Total | 864 MiB | 2

Route tunnel kelas mengarah ke http://localhost:80 untuk /api dan https://localhost:1122 untuk aaPanel. Karena kedua alamat itu milik STB, connector memakai jaringan host melalui docker-compose.course.yml. API dan database tetap memakai bridge privat. aaPanel dibuka lewat https://nex.stei.site/aapanel. Jalankan connector NEX hanya di STB. Connector duplikat di Fedora, yang tidak memiliki origin pada port 80, terbukti menyebabkan sebagian respons publik 502; nonaktifkan cloudflared.service laptop dengan autentikasi admin.


---


3. Cara memperoleh akses

Pengguna aplikasi: buat akun pendamping sintetis dengan email unik melalui POST /auth/register. Password harus berisi 10-128 karakter. Respons mengembalikan user dan cookie sesi lb_session yang bersifat HttpOnly, Secure, dan SameSite=Strict. Login memakai POST /auth/login; logout memakai POST /auth/logout.

Kelompok lain: hubungi anggota NEX melalui kanal komunikasi kelas. Sebutkan nama kelompok dan kebutuhan akses. Setiap kelompok mendapat API key tersendiri dengan scope skills:read. Kirim key sebagai header X-API-Key saat memanggil GET /partner/skills. Key ini tidak memberi akses ke data anak, sesi, atau catatan pendamping.

Operator dapat membuat key dengan perintah berikut di lingkungan backend. Simpan hasilnya secara privat dan kirim hanya kepada kelompok penerima. Untuk mencabut akses, ubah active menjadi false pada record api_clients kelompok tersebut; hanya hash key yang disimpan di database.

```
npm run api-key:create -w @langkahbelajar/api -- \
  "nama-kelompok" skills:read
```

Akun uji: tidak ada password bersama yang dipublikasikan. Gunakan registrasi mandiri dengan email @example.test yang unik dan profil anak sintetis. Pada Postman, jalankan Register atau Login terlebih dahulu agar cookie jar terisi.

4. Contoh request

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


5. Daftar endpoint

Semua path pada tabel berada di bawah /api. Rincian body, parameter, contoh nilai, dan skema respons tersedia pada Swagger UI dan OpenAPI. Operasi yang membaca data anak memerlukan hubungan akses pendamping dengan anak tersebut. ID tidak dikenal atau tidak boleh diakses mengembalikan 404.

Kelompok | Method dan path
Health dan partner | GET /health; GET /partner/skills
Akun | POST /auth/register, /auth/login, /auth/logout, /auth/password; GET/PATCH /auth/me
Profil anak | GET/POST /children; GET/PATCH /children/{id}; POST /children/{id}/caregivers
Preferensi dan skill | GET/PATCH /children/{id}/learning-profile; GET /skills; GET /children/{id}/skills
Sesi latihan | POST /children/{id}/sessions; GET /children/{id}/sessions/resumable; GET /sessions/{id}
Perubahan sesi | PATCH /sessions/{id}/start, /pause, /resume, /stop
Hasil dan langkah | POST /sessions/{id}/steps/{stepId}/results; POST /sessions/{id}/steps/{stepId}/advance
Progres | GET /children/{id}/progress; GET /children/{id}/progress/{skillCode}; POST /children/{id}/progress/{skillCode}/review
Rutinitas dan catatan | GET/PATCH /children/{id}/routines; GET/POST /children/{id}/notes; GET /children/{id}/summaries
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


6. Menjalankan di STB

Buat .env dari .env.example dan isi POSTGRES_PASSWORD, INTEGRATION_URL, INTEGRATION_API_KEY, serta TUNNEL_TOKEN secara lokal. Produksi HTTPS memakai COOKIE_SECURE=true dan TRUST_PROXY_HOPS=1. Token yang digunakan harus token tunnel kelas; token dari akun pribadi yang berbeda tidak menggantikan tunnel kelas.

```
export DOCKER_HOST=unix:///run/langkahbelajar-docker.sock
docker compose -f docker-compose.yml \
  -f docker-compose.course.yml -f docker-compose.demo.yml --profile public config --quiet
docker compose -f docker-compose.yml \
  -f docker-compose.course.yml -f docker-compose.demo.yml --profile public up -d --no-build
curl -i http://127.0.0.1:8080/api/health
```

Untuk instalasi baru, build image terlebih dahulu sesuai README.md. Sebelum migrasi atau pembaruan database, buat pg_dump pada penyimpanan privat. Pertahankan named volume; jangan menjalankan down -v atau menghapus volume database. Stack saat ini disiapkan melalui langkahbelajar-stack.service.

Internet STB kini memakai hotspot Wi-Fi. Uji 9 Desember tanpa Ethernet berhasil untuk SSH Tailscale dan web publik NEX. STB dapat diakses melalui Tailscale 100.68.217.8; hotspot dan STB harus tetap menyala. Connector Cloudflare duplikat pada laptop sudah dinonaktifkan.

7. Hasil pemeriksaan dan batasnya

Pemeriksaan | Hasil yang benar-benar dijalankan
OpenAPI 3.1 | Validasi struktur lulus; 38 operasi dan 57 skema. Semua contoh request cocok dengan skema.
Uji API lokal STB | 22 pemeriksaan lulus: akun sintetis, akses privat, profil anak, progres, catatan, login/logout, perubahan password, dan API key.
Kesesuaian respons | 18 contoh respons nyata cocok dengan skema OpenAPI.
API key | Key valid berhasil; key salah 401; scope kurang 403; key dicabut 401. Data uji dibersihkan.
Browser publik | Swagger termuat; Try it out pada GET /health menghasilkan 200 dan status ok.
Persistensi database | 8 Desember: seluruh stack direstart. Hash daftar ID sesi, jumlah sesi, dan jumlah hasil latihan sama sebelum/sesudah restart.
Pengujian proyek | Typecheck, lint, 51 tes API, 15 tes integrasi, build produksi, dan 26 E2E browser lulus. Database uji terpisah dari produksi.
Audio Indonesia | 73/73 MP3 sintetis tersedia. Semua berkas lolos dekode; uji browser memutar MP3 asli tanpa suara perangkat, termasuk offline.
Expo Go | Dependensi SDK sesuai; manifest Android dan bundle Metro publik HTTP 200. Belum diuji di ponsel fisik.
Keterbatasan | Akses publik sempat menghasilkan 502; bukan jaminan uptime. Penilaian pelafalan audio oleh pendidik, integrasi nyata dua kelompok, APK rilis, dan video masih perlu diselesaikan.

8. Registry dan pengumpulan

Registry kelas sudah memuat k02-NEX dengan URL https://nex.stei.site/api/docs (baris 37 pada Anggota &amp; Jadwal dan Mapping, diperiksa 7 Desember 2026). Tracker menempatkan NEX di SET H bersama k02-NusaJejak dan k02-Senandika Sunyi.

Untuk Tugas 2, kumpulkan URL microservice/dokumentasi, URL repositori, dan README.pdf. Integrasi nyata dengan minimal dua kelompok serta deliverable aplikasi mobile merupakan pekerjaan tahap berikutnya dan tidak dinyatakan lulus hanya dari dokumentasi ini. Repositori masih privat; pastikan penilai dan kelompok partner memperoleh akses yang diperlukan.


---


9. Screenshot aplikasi

Screenshot berwarna asli dari aplikasi NEX yang berjalan di STB. Akun dan profil pada gambar adalah data sintetis.

Gambar 1. Layar masuk aplikasi.

Gambar 2. Halaman anak, navigasi, dan tombol memulai sesi.


---


10. Latihan dan hasil tersimpan

Gambar 3. Latihan membaca dengan pilihan jawaban.

Gambar 4. Aplikasi mengonfirmasi jawaban sudah tersimpan di API STB.


---


11. Screenshot dokumentasi API

Screenshot berikut berasal dari halaman publik NEX saat pengujian, dengan warna tampilan asli. Dokumen menggunakan teks hitam di atas latar putih tanpa elemen dekoratif.

Gambar 5. Halaman Swagger dan petunjuk akses kelompok NEX.

Gambar 6. Try it out pada endpoint health, dengan respons server HTTP 200.

Dokumen ini merujuk bagian Kontrak API &amp; Autentikasi serta Tugas 2: Microservice di STB pada deck Tugas Besar TST-PWAM yang diberikan pengajar. Rincian pengujian tersimpan pada docs/TEST_REPORT.md.
