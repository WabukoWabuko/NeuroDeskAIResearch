from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
import fitz  # PyMuPDF
import uuid
from datetime import datetime

app = FastAPI(title="NeuroDesk Ingestion Service")

class IngestionResponse(BaseModel):
    document_id: str
    title: str
    chunks_created: int
    status: str

@app.post("/ingest/pdf", response_model=IngestionResponse)
async def ingest_pdf(file: UploadFile = File(...), project_id: str = "default"):
    content = await file.read()
    doc = fitz.open(stream=content, filetype="pdf")
    
    document_id = str(uuid.uuid4())
    chunks = []
    
    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text("text")
        if text.strip():
            chunks.append({
                "id": str(uuid.uuid4()),
                "document_id": document_id,
                "content": text.strip(),
                "page_number": page_num + 1,
                "metadata": {"project_id": project_id}
            })
    
    return IngestionResponse(
        document_id=document_id,
        title=file.filename or "Untitled PDF",
        chunks_created=len(chunks),
        status="success"
    )

@app.get("/health")
async def health():
    return {"service": "ingestion", "status": "healthy"}