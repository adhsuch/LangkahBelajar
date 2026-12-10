"""Export the actual browser/backend checks as a plain Indonesian testing report."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
# Liberation Serif on Fedora, Times New Roman (same metrics) on Windows.
fonts = Path("/usr/share/fonts/liberation-serif-fonts")
regular, bold = (fonts/"LiberationSerif-Regular.ttf", fonts/"LiberationSerif-Bold.ttf") if fonts.exists() else (Path("C:/Windows/Fonts/times.ttf"), Path("C:/Windows/Fonts/timesbd.ttf"))
pdfmetrics.registerFont(TTFont("DocSerif", str(regular)))
pdfmetrics.registerFont(TTFont("DocSerifBold", str(bold)))
root = Path(__file__).resolve().parents[1]
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='ID', fontName='DocSerif', fontSize=11, leading=15, spaceAfter=9))
styles.add(ParagraphStyle(name='Cell', fontName='DocSerif', fontSize=9.5, leading=12))
styles.add(ParagraphStyle(name='IDTitle', fontName='DocSerifBold', fontSize=17, leading=21, spaceAfter=14))
story=[]
def p(text, title=False): story.append(Paragraph(text, styles['IDTitle' if title else 'ID']))
p('Laporan Testing LangkahBelajar', True)
p('Kelompok NEX (K02)<br/>Ibrahim Ferizarizqi Permana - 18224120<br/>Adham Sachadeva Purwadi - 18224030<br/>Tanggal pemeriksaan: 10 Desember 2026')
p('Lingkungan: Fedora, Node.js 22/24, browser Brave, STB Armbian aarch64 (4 container inti), dan layanan integrasi eksternal di Vercel (https://langkahbelajar-integration.vercel.app). Pengujian memakai data sintetis. Hasil berikut berasal dari perintah yang benar-benar dijalankan.')
rows=[['Pemeriksaan','Hasil'],['Typecheck dan lint','Lulus di seluruh 6 workspace, exit code 0'],['Tes API (Vitest)','55 tes lulus (termasuk auth Bearer token untuk mobile native, akses pendamping, dasbor, dan laporan periode)'],['Tes integrasi (Vitest)','18 tes lulus (termasuk ACL NusaJejak, Senandika Sunyi, Wikipedia ID, endpoint mitra ber-API key, dan fallback offline)'],['Tes aplikasi mobile (Jest)','23 tes lulus (logika sesi, ApiService.js, validasi form LoginScreen, pemilihan suara bahasa Indonesia)'],['E2E browser (Playwright)','28 tes lulus pada viewport desktop dan mobile (termasuk dasbor, laporan periode, dan aksesibilitas laporan)'],['Build produksi & Vercel','Core API (dist/server.cjs) dan layanan integrasi Vercel (api/index.mjs) lulus'],['Audio bawaan','73/73 MP3 lolos dekode. Uji pemutaran asli dan offline tanpa suara perangkat lulus.'],['Integrasi live STB -> Vercel -> Mitra','GET /materials READING L1 (200 live, 14 materi), COUNTING L1 (5 aktivitas), INSTRUCTIONS L2 (4 aktivitas); /integrations/status: nusajejak OK, senandika-sunyi OK, wikipedia-id OK'],['Mobile Bearer auth live (STB)','POST /auth/register (X-Client: mobile) -> 201 + token; GET /auth/me dan /materials dengan Authorization: Bearer -> 200 live'],['Log pemanggilan mitra (Vercel, 10 Des 2026)','provider_call nusajejak OK lewat /partner/destinations dengan API key NEX; senandika-sunyi OK; wikipedia-id OK. Saat Senandika sempat 502, permintaan yang sama tetap 200 dengan materi NusaJejak dan materi LangkahBelajar.'],['Deployment STB (core only)','4 container inti sehat (db, api, gateway, tunnel); integration & provider-sim dihapus dari STB'],['Persistensi setelah restart','Hash daftar ID sesi dan jumlah sesi/hasil latihan sama sebelum/sesudah restart']]
data=[[Paragraph(escape(cell),styles['ID']) for cell in row] for row in rows]
t=Table(data,colWidths=[170,325],repeatRows=1)
t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.5,colors.black),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6)]));story.extend([t,Spacer(1,12)])
p('Tabel uji fungsional', True)
frows=[['No','Fitur','Skenario uji','Hasil yang diharapkan','Hasil'],
['1','Login mobile','Isi email atau kata sandi tidak valid, lalu kirim','Pesan per kolom dalam bahasa Indonesia, API tidak dipanggil','Lulus (Jest)'],
['2','Login mobile','Login dengan akun benar','Token disimpan di SecureStore dan dikirim sebagai Bearer pada panggilan berikutnya','Lulus (Jest, live STB)'],
['3','Login mobile','Kata sandi salah','Pesan error dari server tampil dalam bahasa Indonesia','Lulus (Jest)'],
['4','Daftar akun','Nama kosong atau kata sandi kurang dari 10 karakter','Form ditolak dengan pesan per kolom','Lulus (Jest)'],
['5','Tambah anak','Nama panggilan kosong atau tanpa kemampuan','Form ditolak dengan pesan per kolom','Lulus (Jest)'],
['6','ApiService.js','Koneksi putus, server lambat lebih dari 15 detik','Kode NETWORK atau TIMEOUT, pesan jelas, aplikasi tidak crash','Lulus (Jest)'],
['7','ApiService.js','Sesi berakhir di server (401)','Token dihapus dan pengguna kembali ke layar login','Lulus (Jest)'],
['8','Sesi belajar','Kirim jawaban dua kali karena jaringan buruk','Jawaban tercatat sekali berkat Idempotency-Key','Lulus (Jest, tes API)'],
['9','Sesi dan progres','Pendamping dan anak menyelesaikan sesi lalu melihat progres','Progres tersimpan dan tampil','Lulus (E2E)'],
['10','Ruang Anak','Anak mencoba membuka area pendamping','Ditahan oleh gerbang keluar','Lulus (E2E)'],
['11','Halaman terlindungi','Membuka halaman tanpa login','Diarahkan ke halaman login','Lulus (E2E)'],
['12','Kenal Budaya (integrasi)','Minta materi mitra per kemampuan dan tahap','Kartu NusaJejak dan Senandika Sunyi tampil dengan label sumber','Lulus (Jest, log live)'],
['13','Mitra mati (integrasi)','Provider mitra tidak tersedia','Pesan jelas, materi tersimpan tetap tampil, tidak crash','Lulus (E2E, tes integrasi, log live)'],
['14','Audio','Perangkat tanpa suara bahasa Indonesia','Klip MP3 Indonesia diputar, suara Inggris tidak dipakai','Lulus (E2E)'],
['15','Aksesibilitas dan tata letak','Layar utama di HP, tablet, laptop, desktop','Tanpa pelanggaran aksesibilitas serius, tata letak muat','Lulus (E2E)'],
['16','Suara teks mitra','Teks NusaJejak atau Senandika Sunyi tanpa klip MP3','Dibacakan suara bahasa Indonesia perangkat; tanpa suara Indonesia tampil pesan dan bahasa lain tidak dipakai','Lulus (Jest)'],
['17','Kelola akses pendamping','Pemilik mencabut guru, guru mencabut pendamping lain, pemilik dicabut','Guru kehilangan akses (404), ditolak 403, ditolak 409 sehingga pemilik tetap punya akses','Lulus (tes API, E2E)'],
['18','Dasbor banyak anak','Guru mendampingi dua anak, satu anak dengan dua sesi mandiri','Kedua anak tampil dengan jumlah sesi 7 hari, tanda Siap naik tahap, dan tanda Belum latihan minggu ini','Lulus (tes API, E2E)'],
['19','Laporan periode','Periode bawaan, periode lama, tanggal terbalik, lebih dari setahun','Total per kemampuan dan catatan; periode lama kosong; input tidak valid ditolak 400; tabel muat saat dicetak A4','Lulus (tes API, E2E)']]
fdata=[[Paragraph(escape(cell),styles['Cell']) for cell in row] for row in frows]
ft=Table(fdata,colWidths=[24,82,129,165,95],repeatRows=1)
ft.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.5,colors.black),('VALIGN',(0,0),(-1,-1),'TOP'),('BACKGROUND',(0,0),(-1,0),colors.HexColor('#EEEEEE')),('LEFTPADDING',(0,0),(-1,-1),4),('RIGHTPADDING',(0,0),(-1,-1),4)]));story.extend([ft,Spacer(1,12)])
p('Cakupan uji integrasi & fungsional: registrasi/login (cookie browser & Bearer mobile), profil anak, akses pendamping bersama, dasbor dan laporan periode, sesi dan progres, pembatasan Ruang Anak, aksesibilitas otomatis, audio Indonesia offline, ACL NusaJejak + Senandika Sunyi + Wikipedia ID, serta degradasi aman (cache/fallback tanpa crash) saat provider mitra tidak tersedia. Rincian lengkap ada di docs/TEST_REPORT.md.')
p('Batas pemeriksaan tersisa: APK v1.0.1 dari GitHub Release terpasang di tablet Android; berkas yang terpasang diverifikasi lewat adb (hash SHA-256). Login di tablet belum dapat diuji ulang karena STB sempat tidak dapat diakses (Cloudflare 1033). Suara teks mitra dan fitur tahap 1 (Pendamping dan dasbor) di Android memerlukan APK baru dan belum diuji di perangkat. Rekaman video presentasi YouTube bersama kedua anggota belum dibuat.')
p('Akses publik mengalami HTTP 502 ketika request masuk ke connector duplikat di laptop yang tidak memiliki origin port 80. Connector NEX harus berjalan hanya di STB. Connector laptop sudah dinonaktifkan. STB kini memakai hotspot Wi-Fi; uji tanpa Ethernet untuk Tailscale dan web publik berhasil. Pemeriksaan berhasil saat ini bukan jaminan uptime. Data uji browser dibersihkan setelah bukti dan uji persistensi diambil.')
def footer(canvas,doc):
 canvas.setFont('DocSerif',9);canvas.drawString(50,28,'NEX - Laporan Testing');canvas.drawRightString(A4[0]-50,28,str(doc.page))
SimpleDocTemplate(str(root/'docs/Laporan_Testing.pdf'),pagesize=A4,leftMargin=50,rightMargin=50,topMargin=42,bottomMargin=43,title='NEX - Laporan Testing LangkahBelajar',author='NEX').build(story,onFirstPage=footer,onLaterPages=footer)
print('Generated docs/Laporan_Testing.pdf')
