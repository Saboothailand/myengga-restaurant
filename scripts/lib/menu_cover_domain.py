"""Retain the approved cover and add the official website in its empty footer."""
import io
from pypdf import PdfReader
from reportlab.pdfgen import canvas

OFFICIAL_URL = 'https://myeong-ga.com'

def official_cover(page):
    width, height = float(page.mediabox.width), float(page.mediabox.height)
    buffer = io.BytesIO()
    art = canvas.Canvas(buffer, pagesize=(width, height))
    art.setFillColorRGB(0.87, 0.75, 0.47)
    art.setFont('Times-Roman', 16)
    y = height * 0.218
    art.drawCentredString(width / 2, y, 'myeong-ga.com')
    art.linkURL(OFFICIAL_URL, (width / 2 - 75, y - 4, width / 2 + 75, y + 20), relative=0)
    art.save()
    page.merge_page(PdfReader(buffer).pages[0])
    return page
