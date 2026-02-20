import pypdf
import docx
import io
from fastapi import UploadFile, HTTPException

async def extract_text_from_pdf(file: UploadFile) -> str:
    try:
        content = await file.read()
        pdf_reader = pypdf.PdfReader(io.BytesIO(content))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error parsing PDF: {str(e)}")

async def extract_text_from_docx(file: UploadFile) -> str:
    try:
        content = await file.read()
        doc = docx.Document(io.BytesIO(content))
        text = "\n".join([para.text for para in doc.paragraphs])
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error parsing DOCX: {str(e)}")

async def extract_text(file: UploadFile) -> str:
    if file.filename.endswith(".pdf"):
        return await extract_text_from_pdf(file)
    elif file.filename.endswith(".docx"):
        return await extract_text_from_docx(file)
    else:
        raise HTTPException(status_code=400, detail="Unsupported file format")
