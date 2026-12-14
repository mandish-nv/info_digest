"""Summarization endpoints."""
from fastapi import APIRouter, File, Form, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.schemas.summarize import (
    HealthResponse,
    SummarizeFileResponse,
    SummarizeResponse,
    SummarizeTextRequest,
    SummaryLength,
    SummaryType,
)
from app.services.abstractive import abstractive_summarizer
from app.services.document_parser import extract_text
from app.services.summarizer import summarize

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["health"])
async def health() -> HealthResponse:
    return HealthResponse(status="ok", abstractive_model_loaded=abstractive_summarizer.is_loaded)


@router.post("/summarize/text", response_model=SummarizeResponse, tags=["summarize"])
async def summarize_text(request: SummarizeTextRequest) -> dict:
    # CPU-bound model work runs in a thread so the event loop stays responsive.
    return await run_in_threadpool(
        summarize, request.text, request.selectedOptionValue, request.summaryType
    )


@router.post("/summarize/file", response_model=SummarizeFileResponse, tags=["summarize"])
async def summarize_file(
    file: UploadFile = File(..., description="The document (.txt, .pdf, .docx) to summarize."),
    ratio: float = Form(0.3, ge=0.0, le=1.0),
    selectedOptionValue: SummaryLength = Form(...),
    summaryType: SummaryType = Form(SummaryType.extractive),
) -> dict:
    try:
        contents = await file.read()
    finally:
        await file.close()

    text = await run_in_threadpool(extract_text, file.filename or "", contents)
    result = await run_in_threadpool(summarize, text, selectedOptionValue, summaryType)
    return {
        **result,
        "original_filename": file.filename,
        "processed_ratio": ratio,
        "selectedOptionValue": selectedOptionValue,
    }
