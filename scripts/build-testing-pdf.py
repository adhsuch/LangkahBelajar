"""Export the actual browser/backend checks as a plain Indonesian testing report."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont("DocSerif", "/usr/share/fonts/liberation-serif-fonts/LiberationSerif-Regular.ttf"))
pdfmetrics.registerFont(TTFont("DocSerifBold", "/usr/share/fonts/liberation-serif-fonts/LiberationSerif-Bold.ttf"))
root = Path(__file__).resolve().parents[1]
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='ID', fontName='DocSerif', fontSize=11, leading=15, spaceAfter=9))
styles.add(ParagraphStyle(name='IDTitle', fontName='DocSerifBold', fontSize=17, leading=21, spaceAfter=14))
story=[]
def p(text, title=False): story.append(Paragraph(text, styles['IDTitle' if title else 'ID']))
p('Laporan Testing LangkahBelajar', True)
p('Kelompok NEX (K02)<br/>Ibrahim Ferizarizqi Permana - 18224120<br/>Adham Sachadeva Purwadi - 18224030<br/>Tanggal pemeriksaan: 10 Desember 2026')
p('Lingkungan: Fedora, Node.js 22/24, browser Brave, STB Armbian aarch64 (4 container inti), dan layanan integrasi eksternal di Vercel (https://langkahbelajar-integration.vercel.app). Pengujian memakai data sintetis. Hasil berikut berasal dari perintah yang benar-benar dijalankan.')
rows=[['Pemeriksaan','Hasil'],['Typecheck dan lint','Lulus di seluruh 6 workspace, exit code 0'],['Tes API (Vitest)','51+ tes lulus (termasuk auth Bearer token untuk mobile native)'],['Tes integrasi (Vitest)','17 tes lulus (termasuk ACL NusaJejak, Senandika Sunyi, Wikipedia ID, dan fallback offline)'],['Tes aplikasi mobile (Jest)','20 tes lulus (logika sesi, ApiService.js, validasi form LoginScreen)'],['E2E browser (Playwright)','26 tes lulus pada viewport desktop dan mobile'],['Build produksi & Vercel','Core API (dist/server.cjs) dan layanan integrasi Vercel (api/index.mjs) lulus'],['Audio bawaan','73/73 MP3 lolos dekode. Uji pemutaran asli dan offline tanpa suara perangkat lulus.'],['Integrasi live STB -> Vercel -> Mitra','GET /materials READING L1 (200 live, 14 materi), COUNTING L1 (5 aktivitas), INSTRUCTIONS L2 (4 aktivitas); /integrations/status: nusajejak OK, senandika-sunyi OK, wikipedia-id OK'],['Mobile Bearer auth live (STB)','POST /auth/register (X-Client: mobile) -> 201 + token; GET /auth/me dan /materials dengan Authorization: Bearer -> 200 live'],['Deployment STB (core only)','4 container inti sehat (db, api, gateway, tunnel); integration & provider-sim dihapus dari STB'],['Persistensi setelah restart','Hash daftar ID sesi dan jumlah sesi/hasil latihan sama sebelum/sesudah restart']]
data=[[Paragraph(escape(cell),styles['ID']) for cell in row] for row in rows]
t=Table(data,colWidths=[170,325],repeatRows=1)
t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.5,colors.black),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6)]));story.extend([t,Spacer(1,12)])
p('Cakupan uji integrasi & fungsional: registrasi/login (cookie browser & Bearer mobile), profil anak, sesi dan progres, pembatasan Ruang Anak, aksesibilitas otomatis, audio Indonesia offline, ACL NusaJejak + Senandika Sunyi + Wikipedia ID, serta degradasi aman (cache/fallback tanpa crash) saat provider mitra tidak tersedia. Rincian lengkap ada di docs/TEST_REPORT.md.')
p('Batas pemeriksaan tersisa: build Aplikasi_Release.apk melalui EAS Build (memerlukan login Expo pemilik), uji langsung di perangkat Android fisik, dan rekaman video presentasi YouTube bersama kedua anggota.')
p('Akses publik mengalami HTTP 502 ketika request masuk ke connector duplikat di laptop yang tidak memiliki origin port 80. Connector NEX harus berjalan hanya di STB. Connector laptop sudah dinonaktifkan. STB kini memakai hotspot Wi-Fi; uji tanpa Ethernet untuk Tailscale dan web publik berhasil. Pemeriksaan berhasil saat ini bukan jaminan uptime. Data uji browser dibersihkan setelah bukti dan uji persistensi diambil.')
def footer(canvas,doc):
 canvas.setFont('DocSerif',9);canvas.drawString(50,28,'NEX - Laporan Testing');canvas.drawRightString(A4[0]-50,28,str(doc.page))
SimpleDocTemplate(str(root/'docs/Laporan_Testing.pdf'),pagesize=A4,leftMargin=50,rightMargin=50,topMargin=42,bottomMargin=43,title='NEX - Laporan Testing LangkahBelajar',author='NEX').build(story,onFirstPage=footer,onLaterPages=footer)
print('Generated docs/Laporan_Testing.pdf')
