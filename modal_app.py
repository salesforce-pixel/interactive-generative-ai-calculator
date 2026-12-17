"""Agentforce Credit Calculator on Modal.

Serves the static site in ./public from a small FastAPI app.

    modal serve modal_app.py    # live-reloading dev URL
    modal deploy modal_app.py   # permanent URL
"""

from pathlib import Path

import modal

PUBLIC_DIR = Path(__file__).parent / "public"

image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install("fastapi[standard]==0.115.*")
    .add_local_dir(PUBLIC_DIR, remote_path="/assets")
)

app = modal.App("agentforce-credit-calculator", image=image)


@app.function(scaledown_window=900)
@modal.concurrent(max_inputs=100)
@modal.asgi_app(label="agentforce-calculator")
def web():
    from fastapi import FastAPI, Request
    from fastapi.staticfiles import StaticFiles

    api = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

    @api.middleware("http")
    async def headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Cache-Control"] = "public, max-age=300"
        return response

    api.mount("/", StaticFiles(directory="/assets", html=True), name="static")
    return api
