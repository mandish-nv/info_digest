"""Single entry point that orchestrates extractive / abstractive summarization."""
from app.core.exceptions import EmptyDocumentError
from app.schemas.summarize import SummaryLength, SummaryType
from app.services.abstractive import abstractive_summarizer
from app.services.extractive import extractive_summarize
from app.utils.text import capitalize_sentences, count_sentences, count_words


def summarize(text: str, length: SummaryLength, summary_type: SummaryType) -> dict:
    """Summarize text and return the fields shared by the text and file endpoints."""
    if not text.strip():
        raise EmptyDocumentError(
            "Extracted text is empty or contains only whitespace. Cannot summarize an empty document."
        )

    original_sentences = count_sentences(text)

    # Keywords always come from the extractive pipeline.
    extractive_summary, keyword_scores = extractive_summarize(text, length.value)

    if summary_type == SummaryType.abstractive:
        summary = abstractive_summarizer.summarize(text, original_sentences, length)
    else:
        summary = extractive_summary

    summary = capitalize_sentences(summary)
    return {
        "summary": summary,
        "originalContentText": text,
        "original_length_sentences": original_sentences,
        "summary_sentences_count": count_sentences(summary),
        "keywords": list(keyword_scores.keys()),
        "originalWordCount": count_words(text),
        "summaryWordCount": count_words(summary),
    }
