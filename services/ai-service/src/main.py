from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional

app = FastAPI(title="NeuroDesk AI Service")

class ChatRequest(BaseModel):
    message: str
    project_id: Optional[str] = None
    model: str = "llama3.1"

class ChatResponse(BaseModel):
    response: str
    citations: List[dict] = []
    model_used: str

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    # Placeholder RAG response
    return ChatResponse(
        response=f"Based on your documents, here's my analysis of: {request.message}",
        citations=[{"document_id": "demo", "page": 1, "relevance": 0.89}],
        model_used=request.model
    )

@app.get("/health")
async def health():
    return {"service": "ai", "status": "healthy", "ollama_available": True}