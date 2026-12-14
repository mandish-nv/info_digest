"""Request / response models for the summarization API."""
from enum import Enum

from pydantic import BaseModel, Field


class SummaryType(str, Enum):
    extractive = "extractive"
    abstractive = "abstractive"


class SummaryLength(str, Enum):
    very_short = "very_short"
    short = "short"
    medium = "medium"
    long = "long"


class SummarizeTextRequest(BaseModel):
    text: str = Field(..., min_length=1)
    ratio: float = Field(0.3, ge=0.0, le=1.0)
    selectedOptionValue: SummaryLength
    summaryType: SummaryType = SummaryType.extractive


class SummarizeResponse(BaseModel):
    summary: str
    originalContentText: str
    original_length_sentences: int
    summary_sentences_count: int
    keywords: list[str]
    originalWordCount: int
    summaryWordCount: int


class SummarizeFileResponse(SummarizeResponse):
    original_filename: str
    processed_ratio: float
    selectedOptionValue: SummaryLength
    message: str = "File processed and summarized successfully."


class HealthResponse(BaseModel):
    status: str
    abstractive_model_loaded: bool
