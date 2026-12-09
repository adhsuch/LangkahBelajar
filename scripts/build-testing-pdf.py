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
p('Kelompok NEX (K02)<br/>Ibrahim Ferizarizqi Permana - 18224120<br/>Adham Sachadeva Purwadi - 18224030<br/>Tanggal pemeriksaan: 9 Desember 2026')
p('Lingkungan: Fedora, Node.js 24.22.3, browser Brave, dan database PostgreSQL uji terpisah di STB Armbian aarch64. Pengujian memakai data sintetis. Hasil berikut berasal dari perintah yang benar-benar dijalankan.')
rows=[['Pemeriksaan','Hasil'],['Typecheck dan lint','Lulus, exit code 0'],['Tes API (Vitest)','51 tes lulus'],['Tes integrasi (Vitest)','15 tes lulus'],['E2E browser (Playwright)','26 tes lulus pada viewport desktop dan mobile'],['Build produksi dan build STB','Lulus; module JavaScript tertanam diverifikasi sintaksnya'],['Audio bawaan','73/73 MP3 lolos dekode. Uji pemutaran asli dan offline tanpa suara perangkat lulus.'],['Expo SDK 58','Dependensi sesuai; manifest Android dan bundle Metro publik HTTP 200'],['Alur aplikasi publik','Registrasi, tambah anak, mulai sesi, dan simpan jawaban berhasil'],['Deployment','Compose valid; lima container sehat dan tunnel berjalan'],['Persistensi setelah restart','Hash daftar ID sesi dan jumlah sesi/hasil latihan sama']]
data=[[Paragraph(escape(cell),styles['ID']) for cell in row] for row in rows]
t=Table(data,colWidths=[170,325],repeatRows=1)
t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.5,colors.black),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6)]));story.extend([t,Spacer(1,12)])
p('Cakupan E2E: sesi dan progres, pembatasan Ruang Anak, jawaban salah, menghitung benda, ukuran layar, aksesibilitas otomatis, suara Indonesia, redirect login, serta gangguan provider dan materi offline. Rincian perintah dan batas bukti ada di docs/TEST_REPORT.md.')
p('Batas pemeriksaan: pengujian viewport mobile bukan uji ponsel fisik. Expo menggunakan WebView; uji native/Jest, pemindaian Expo Go pada perangkat, penilaian pelafalan oleh pendidik, APK rilis, dan integrasi nyata minimal dua kelompok belum diverifikasi. Katalog latihan saat ini sintetis. Hasil ini tidak menyatakan seluruh rubrik PWAM selesai.')
p('Akses publik mengalami HTTP 502 ketika request masuk ke connector duplikat di laptop yang tidak memiliki origin port 80. Connector NEX harus berjalan hanya di STB. Connector laptop sudah dinonaktifkan. STB kini memakai hotspot Wi-Fi; uji tanpa Ethernet untuk Tailscale dan web publik berhasil. Pemeriksaan berhasil saat ini bukan jaminan uptime. Data uji browser dibersihkan setelah bukti dan uji persistensi diambil.')
def footer(canvas,doc):
 canvas.setFont('DocSerif',9);canvas.drawString(50,28,'NEX - Laporan Testing');canvas.drawRightString(A4[0]-50,28,str(doc.page))
SimpleDocTemplate(str(root/'docs/Laporan_Testing.pdf'),pagesize=A4,leftMargin=50,rightMargin=50,topMargin=42,bottomMargin=43,title='NEX - Laporan Testing LangkahBelajar',author='NEX').build(story,onFirstPage=footer,onLaterPages=footer)
print('Generated docs/Laporan_Testing.pdf')
