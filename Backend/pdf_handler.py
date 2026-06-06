import fitz

pdf_text = ""

def extract_text(file_bytes):
    global pdf_text
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    pdf_text = text
    return text

def get_pdf_text():
    return pdf_text