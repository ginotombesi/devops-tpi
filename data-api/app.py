from collections import Counter
from datetime import datetime
import json
import os
from typing import Any, Dict, Iterable, List

from flask import Flask, abort, jsonify, request


app = Flask(__name__)

# Carga única en memoria (imagen inmutable = lectura segura)
DATA_PATH = os.environ.get("DATA_PATH", "/app/data/items.json")


def _load_items(path: str) -> List[Dict[str, Any]]:
    """Load the static dataset from disk and return it as a list of dicts."""

    with open(path, "r", encoding="utf-8") as handler:
        data = json.load(handler)

    if not isinstance(data, list):
        raise RuntimeError("El archivo JSON debe contener una lista de elementos")

    return data


try:
    ITEMS = _load_items(DATA_PATH)
except Exception as exc:  # pragma: no cover - el contenedor debe fallar si no cargamos los datos
    raise RuntimeError(f"No se pudo leer el JSON en {DATA_PATH}: {exc}") from exc


def _casefold(value: str) -> str:
    return value.casefold()


def _filter_items(
    items: Iterable[Dict[str, Any]],
    name_query: str | None = None,
    status_filter: str | None = None,
) -> List[Dict[str, Any]]:
    """Filter the dataset by name and status while keeping the original order."""

    filtered = []
    name_query_cf = _casefold(name_query) if name_query else None
    status_filter_cf = _casefold(status_filter) if status_filter else None

    for item in items:
        candidate_name = _casefold(str(item.get("name", "")))
        candidate_status = _casefold(str(item.get("status", "")))

        if name_query_cf and name_query_cf not in candidate_name:
            continue
        if status_filter_cf and status_filter_cf != candidate_status:
            continue

        filtered.append(item)

    return filtered


# CORS minimo: solo para el front atras de nginx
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
    """Simple endpoint used by Docker to confirm that the service is alive."""

    return {"status": "ok", "ts": datetime.utcnow().isoformat()}, 200


@app.get("/data", strict_slashes=False)
def list_items():
    """Return the full dataset applying optional filters via query string."""

    name_query = request.args.get("q", "").strip() or None
    status_filter = request.args.get("status", "").strip() or None
    limit = request.args.get("limit", type=int)

    results = _filter_items(ITEMS, name_query=name_query, status_filter=status_filter)

    if limit is not None:
        if limit <= 0:
            abort(400, description="El parámetro 'limit' debe ser mayor a cero")
        results = results[:limit]

    resp = jsonify(results)
    resp.headers["Cache-Control"] = "public, max-age=60"
    return corsify(resp)


@app.get("/data/stats", strict_slashes=False)
def data_stats():
    """Return simple aggregate information about the dataset."""

    status_counts = Counter(_casefold(str(item.get("status", "Desconocido"))) for item in ITEMS)
    normalized_to_display = {
        status.title(): count for status, count in status_counts.items()
    }

    payload = {
        "total": len(ITEMS),
        "by_status": normalized_to_display,
        "generated_at": datetime.utcnow().isoformat(),
    }

    return corsify(jsonify(payload))


@app.get("/data/<int:item_id>", strict_slashes=False)
def get_item(item_id):
    for it in ITEMS:
        if it.get("id") == item_id:
            return corsify(jsonify(it))
    abort(404, description="Item no encontrado")

if __name__ == "__main__":
    # Desarrollo local (en contenedor usamos gunicorn)
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
