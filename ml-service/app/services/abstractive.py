"""Abstractive summarization with a fine-tuned LongT5 model."""
import logging
import re
from pathlib import Path

from app.core.exceptions import ModelUnavailableError
from app.schemas.summarize import SummaryLength
from app.utils.text import remove_redundant_sentences

logger = logging.getLogger(__name__)

_CITATION_RE = re.compile(r"\[\d+(?:[;,]?\s*\d+)*\]")


def target_sentence_count(original_sentences: int, option: SummaryLength) -> int:
    """Tiered table: how many sentences the summary should have, by input size and length option."""
    n = original_sentences
    target = 0

    if 1 <= n <= 20:
        target = {
            SummaryLength.very_short: max(1, min(2, n)),
            SummaryLength.short: max(3, min(4, n)),
            SummaryLength.medium: max(5, min(7, n)),
            SummaryLength.long: max(8, min(max(10, int(n * 0.5)), n)),
        }[option]
    elif 21 <= n <= 100:
        target = {
            SummaryLength.very_short: min(3, n),
            SummaryLength.short: max(5, int(n * 0.08)),
            SummaryLength.medium: max(8, int(n * 0.15)),
            SummaryLength.long: max(15, int(n * 0.25)),
        }[option]
    elif 101 <= n <= 500:
        target = {
            SummaryLength.very_short: min(5, n),
            SummaryLength.short: int(n * 0.08),
            SummaryLength.medium: int(n * 0.15),
            SummaryLength.long: int(n * 0.25),
        }[option]
    elif n > 500:
        target = {
            SummaryLength.very_short: min(7, n),
            SummaryLength.short: int(n * 0.05),
            SummaryLength.medium: int(n * 0.10),
            SummaryLength.long: min(int(n * 0.18), 150),
        }[option]

    if target == 0 and n > 0:
        target = 1
    return min(target, n)


class AbstractiveSummarizer:
    """Holds the LongT5 model/tokenizer; loaded once at startup."""

    def __init__(self) -> None:
        self.model = None
        self.tokenizer = None
        self.device = None
        self.max_input_tokens = 4096

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.tokenizer is not None

    def load(self, model_path: Path, device: str = "cpu", max_input_tokens: int = 4096) -> None:
        """Load the model. On failure, log and stay unloaded so extractive still works."""
        if not Path(model_path).exists():
            logger.warning("LongT5 model not found at %s; abstractive summaries disabled.", model_path)
            return
        try:
            import torch
            from transformers import AutoTokenizer, LongT5ForConditionalGeneration

            self.device = torch.device(device)
            self.model = LongT5ForConditionalGeneration.from_pretrained(model_path).to(self.device)
            self.model.eval()
            self.tokenizer = AutoTokenizer.from_pretrained(model_path)
            self.max_input_tokens = max_input_tokens
            logger.info("LongT5 model and tokenizer loaded from %s", model_path)
        except Exception:  # noqa: BLE001 - keep the service alive
            logger.exception("Failed to load LongT5 model; abstractive summaries disabled.")
            self.model = self.tokenizer = None

    def summarize(self, text: str, original_sentences: int, option: SummaryLength) -> str:
        if not self.is_loaded:
            raise ModelUnavailableError("Abstractive model is not loaded. Please check server logs.")

        num_sentences = target_sentence_count(original_sentences, option)
        max_length = min(num_sentences * 30, 600)  # ~30 tokens per sentence, capped
        min_length = max(5, int(num_sentences * 8))  # ~8 tokens per sentence

        input_text = "summarize: " + _CITATION_RE.sub("", text)
        inputs = self.tokenizer(
            input_text, return_tensors="pt", max_length=self.max_input_tokens, truncation=True
        ).to(self.device)

        summary_ids = self.model.generate(
            inputs["input_ids"],
            max_length=max_length,
            min_length=min_length,
            length_penalty=1.4 if option == SummaryLength.very_short else 1.8,
            repetition_penalty=2.5,
            no_repeat_ngram_size=4,
            num_beams=2,
            early_stopping=True,
        )
        summary = self.tokenizer.decode(summary_ids[0], skip_special_tokens=True)
        return remove_redundant_sentences(summary)


abstractive_summarizer = AbstractiveSummarizer()
