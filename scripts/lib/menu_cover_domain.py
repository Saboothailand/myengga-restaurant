"""Retain the approved cover and add its official website and menu QR."""
import io
from pypdf import PdfReader
from reportlab.pdfgen import canvas
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

OFFICIAL_URL = 'https://myeong-ga.com'
MENU_URL = OFFICIAL_URL + '/th/menu-book'

def official_cover(page):
    width, height = float(page.mediabox.width), float(page.mediabox.height)
    buffer = io.BytesIO()
    art = canvas.Canvas(buffer, pagesize=(width, height))
    art.setFillColorRGB(0.87, 0.75, 0.47)
    art.setFont('Times-Roman', 16)
    size = 64
    x, qr_y = width / 2 - size / 2, height * 0.202
    # A white four-module quiet zone keeps this scannable on the black cover.
    art.setFillColorRGB(1, 1, 1)
    art.rect(x, qr_y, size, size, fill=1, stroke=0)
    qr = QrCodeWidget(MENU_URL, barLevel='M', barBorder=4)
    bounds = qr.getBounds()
    drawing = Drawing(size, size, transform=[size / (bounds[2] - bounds[0]), 0,
                                             0, size / (bounds[3] - bounds[1]), 0, 0])
    drawing.add(qr)
    renderPDF.draw(drawing, art, x, qr_y)
    art.linkURL(MENU_URL, (x, qr_y, x + size, qr_y + size), relative=0)
    art.setFillColorRGB(0.87, 0.75, 0.47)
    y = height * 0.171
    art.drawCentredString(width / 2, y, 'myeong-ga.com')
    art.linkURL(OFFICIAL_URL, (width / 2 - 75, y - 4, width / 2 + 75, y + 20), relative=0)
    art.save()
    page.merge_page(PdfReader(buffer).pages[0])
    return page
