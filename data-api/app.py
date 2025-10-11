from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Iterable, List, Tuple

from flask import Flask, abort, jsonify, request

app = Flask(__name__)


def _candidate_paths() -> Iterable[Path]:
    """Return candidate locations for the data file.

    We prefer the path defined in the DATA_PATH environment variable so the
    container image keeps working as before. When the application runs locally
    (for example, with ``python app.py``) the env var usually is not present, so
    we fall back to the repository path.
    """

    env_path = os.environ.get("DATA_PATH")
    if env_path:
        yield Path(env_path)

    # Relative to the current file -> works for local development/tests.
    yield Path(__file__).resolve().parent / "data" / "items.json"


def _load_items() -> Tuple[List[dict], Path]:
    errors = []

    for candidate in _candidate_paths():
        try:
            with candidate.open("r", encoding="utf-8") as fh:
                return json.load(fh), candidate
        except FileNotFoundError as exc:  # pragma: no cover - defensive
            errors.append(f"No existe: {candidate} ({exc})")
        except json.JSONDecodeError as exc:
            raise RuntimeError(
                f"El archivo JSON {candidate} está corrupto: {exc}"
            ) from exc

    error_msg = " | ".join(errors) if errors else "Ruta de datos no definida"
    raise RuntimeError(
        "No se pudo leer el dataset de personajes. "
        "Revisá la variable DATA_PATH o la carpeta data/. "
        f"Detalle: {error_msg}"
    )


ITEMS, ITEMS_SOURCE = _load_items()

# CORS minimo: solo para el front atrás de nginx
ALLOWED_ORIGINS = (
    set(os.environ.get("ALLOWED_ORIGINS", "").split(","))
    if os.environ.get("ALLOWED_ORIGINS")
    else set()
)


def corsify(resp):
    origin = request.headers.get("Origin")
    if origin and (not ALLOWED_ORIGINS or origin in ALLOWED_ORIGINS):
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Vary"] = "Origin"
    return resp


@app.get("/healthz")
def healthz():
    return {"status": "ok", "ts": datetime.utcnow().isoformat()}, 200


@app.get("/data", strict_slashes=False)
def list_items():
    """Lista los personajes almacenados.

    Se soportan filtros simples a través de query params para que el front pueda
    reutilizar la API sin tener que descargar todo el dataset cada vez.
    """

    filtered = ITEMS

    name = request.args.get("name")
    status = request.args.get("status")
    species = request.args.get("species")
    limit = request.args.get("limit", type=int)

    if name:
        filtered = [
            item for item in filtered if name.lower() in item.get("name", "").lower()
        ]
    if status:
        filtered = [
            item for item in filtered if item.get("status", "").lower() == status.lower()
        ]
    if species:
        filtered = [
            item
            for item in filtered
            if species.lower() in item.get("species", "").lower()
        ]
    if limit is not None and limit >= 0:
        filtered = filtered[:limit]

    resp = jsonify(
        {
            "items": filtered,
            "count": len(filtered),
            "source": str(ITEMS_SOURCE),
        }
    )
    resp.headers["Cache-Control"] = "public, max-age=60"
    return corsify(resp)


@app.get("/data/<int:item_id>", strict_slashes=False)
def get_item(item_id: int):
    for item in ITEMS:
        if item.get("id") == item_id:
            return corsify(jsonify(item))
    abort(404, description="Item no encontrado")


if __name__ == "__main__":
    # Desarrollo local (en contenedor usamos gunicorn)
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
