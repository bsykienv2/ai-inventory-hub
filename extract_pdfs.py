import pdfplumber

def extract_text(pdf_path, out_file):
    out_file.write(f"--- Extracting {pdf_path} ---\n")
    with pdfplumber.open(pdf_path) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text()
            if text:
                out_file.write(text + "\n")

with open("extracted_text.txt", "w", encoding="utf-8") as f:
    f.write("FILE 1: FORM\n")
    extract_text("FORM_DANG_KY_DU_AN_CUOI_KHOA.xlsx.pdf", f)
    
    f.write("\n\nFILE 2: HUONG DAN\n")
    extract_text("HUONG_DAN_DU_AN_CUOI_KHOA_GOOGLE_AI_BOOTCAMP_2026_CES.pdf", f)
