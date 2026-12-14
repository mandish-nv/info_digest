"""Domain exceptions and their HTTP mapping."""
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse


class DocumentParseError(Exception):
    """The uploaded document could not be read or decoded."""


class EmptyDocumentError(Exception):
    """The input contains no summarizable text."""


class ModelUnavailableError(Exception):
    """The abstractive model is not loaded."""


def register_exception_handlers(app: FastAPI) -> None:
    def _handler(code: int):
        async def handle(_: Request, exc: Exception) -> JSONResponse:
            return JSONResponse(status_code=code, content={"detail": str(exc)})
        return handle

    app.add_exception_handler(DocumentParseError, _handler(status.HTTP_422_UNPROCESSABLE_ENTITY))
    app.add_exception_handler(EmptyDocumentError, _handler(status.HTTP_422_UNPROCESSABLE_ENTITY))
    app.add_exception_handler(ModelUnavailableError, _handler(status.HTTP_503_SERVICE_UNAVAILABLE))
