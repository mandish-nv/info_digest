"""Small text post-processing helpers."""
import re
from collections import OrderedDict

from nltk.tokenize import sent_tokenize, word_tokenize


def remove_redundant_sentences(text: str) -> str:
    sentences = text.split(". ")
    seen: "OrderedDict[str, str]" = OrderedDict()
    for s in sentences:
        s_clean = s.strip().lower()
        if s_clean not in seen:
            seen[s_clean] = s
    return ". ".join(seen.values())


def capitalize_sentences(text: str) -> str:
    """Capitalize the first letter of each sentence."""
    if not text:
        return ""
    text = text[0].upper() + text[1:] if text[0].islower() else text
    return re.sub(r"([.?!])\s*([a-z])", lambda x: x.group(1) + " " + x.group(2).upper(), text)


def count_sentences(text: str) -> int:
    return len(sent_tokenize(text))


def count_words(text: str) -> int:
    return len([token for token in word_tokenize(text) if token.isalnum()])
