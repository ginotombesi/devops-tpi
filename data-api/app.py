from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Iterable

from flask import Flask, abort, jsonify, request

app = Flask(__name__)


def _discover_data_path() -> Path:
    """Encuentra la ruta al archivo JSON con los datos.

    - Si se configuró ``DATA_PATH`` usamos ese valor (acepta rutas relativas).
    - Caso contrario asumimos ``data/items.json`` relativo a este archivo.

    Esto permite correr el servicio tanto dentro del contenedor (donde la
    ruta absoluta ``/app/data/items.json`` existe) como en entornos locales
    de desarrollo sin necesidad de variables extra.
    """

    env_value = os.environ.get("DATA_PATH")
    if env_value:
        candidate = Path(env_value)
    else:
        candidate = Path(__file__).resolve().parent / "data" / "items.json"

    if not candidate.is_absolute():
        candidate = Path(__file__).resolve().parent / candidate

    return candidate


def _load_items(data_path: Path) -> Iterable[dict]:
    try:
        with data_path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    except Exception as exc:  # pragma: no cover - protege inicialización
        raise RuntimeError(
            f"No se pudo leer el JSON en {data_path}: {exc}"
        ) from exc


# Carga única en memoria (imagen inmutable = lectura segura)
DATA_PATH = _discover_data_path()
ITEMS = list(_load_items(DATA_PATH))

# CORS minimo: solo para el front atras de nginx
ALLOWED_ORIGINS = set(os.environ.get("ALLOWED_ORIGINS", "").split(",")) if os.environ.get("ALLOWED_ORIGINS") else set()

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
    resp = jsonify(ITEMS)
    resp.headers["Cache-Control"] = "public, max-age=60"
    return corsify(resp)

@app.get("/data/<int:item_id>", strict_slashes=False)
def get_item(item_id):
    for it in ITEMS:
        if it.get("id") == item_id:
            return corsify(jsonify(it))
    abort(404, description="Item no encontrado")

if __name__ == "__main__":
    # Desarrollo local (en contenedor usamos gunicorn)
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
