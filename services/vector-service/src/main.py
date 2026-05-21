from fastapi import FastAPI
from pydantic import BaseModel
from typing import List

app = FastAPI(title="NeuroDesk Vector Service")

class SearchRequest(BaseModel):
    query: str
    project_id: str | None = None
    limit: int = 10

class SearchResult(BaseModel):
    chunk_id: str
    document_id: str
    content: str
    score: float
    metadata: dict

@app.post("/search", response_model=List[SearchResult])
async def semantic_search(request: SearchRequest):
    # Placeholder - will connect to pgvector later
    return [
        SearchResult(
            chunk_id="demo-1",
            document_id="demo-doc",
            content="This is sample chunk content from the PDF...",
            score=0.92,
            metadata={"page": 1}
        )
    ]

@app.get("/health")
async def health():
    return {"service": "vector", "status": "healthy"}