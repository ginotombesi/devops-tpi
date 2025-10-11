"""API liviana que expone un catálogo de elementos estáticos.

La profesora solicitó agregar una segunda API para demostrar cómo nginx puede
proxiarlas bajo un mismo dominio. Esta versión agrega utilidades que facilitan
el consumo desde el frontend React y brinda documentación mínima en la raíz.
"""

from datetime import datetime
import json
import os
from typing import Iterable, List, Mapping

from flask import Flask, abort, jsonify, make_response, request

app = Flask(__name__)

# Carga única en memoria (imagen inmutable = lectura segura)
DATA_PATH = os.environ.get("DATA_PATH", "/app/data/items.json")
try:
    with open(DATA_PATH, "r", encoding="utf-8") as file_handler:
        ITEMS: List[Mapping[str, object]] = json.load(file_handler)
except Exception as exc:  # pragma: no cover - falla de arranque visible en logs
    raise RuntimeError(f"No se pudo leer el JSON en {DATA_PATH}: {exc}") from exc

# CORS mínimo: solo para el front atrás de nginx
ALLOWED_ORIGINS = (
    set(os.environ.get("ALLOWED_ORIGINS", "").split(","))
    if os.environ.get("ALLOWED_ORIGINS")
    else set()
)


def _normalize(value: str) -> str:
    return value.strip().lower()


def corsify(resp):
    """Adjunta encabezados CORS cuando el origen está permitido."""

    origin = request.headers.get("Origin")
    if origin and (not ALLOWED_ORIGINS or origin in ALLOWED_ORIGINS):
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Vary"] = "Origin"
    resp.headers.setdefault("Access-Control-Allow-Methods", "GET, OPTIONS")
    resp.headers.setdefault("Access-Control-Allow-Headers", "Content-Type")
    return resp


def _filter_items(dataset: Iterable[Mapping[str, object]]):
    """Filtra el dataset según los parámetros de consulta recibidos."""

    filtered = list(dataset)
    query = request.args.get("q", "").strip()
    if query:
        query_normalized = _normalize(query)

        def matches_query(entry):
            haystack = " ".join(
                str(entry.get(key, "")) for key in ("name", "species", "status")
            )
            return query_normalized in haystack.lower()

        filtered = [item for item in filtered if matches_query(item)]

    status_param = request.args.get("status", "").strip()
    if status_param:
        allowed_statuses = {_normalize(piece) for piece in status_param.split(",") if piece}
        if allowed_statuses:
            filtered = [
                item
                for item in filtered
                if _normalize(str(item.get("status", ""))) in allowed_statuses
            ]

    gender_param = request.args.get("gender", "").strip()
    if gender_param:
        allowed_genders = {_normalize(piece) for piece in gender_param.split(",") if piece}
        if allowed_genders:
            filtered = [
                item
                for item in filtered
                if _normalize(str(item.get("gender", ""))) in allowed_genders
            ]

    # Permitimos acotar el resultado para evitar respuestas gigantescas.
    limit_param = request.args.get("limit", "").strip()
    if limit_param:
        try:
            limit = max(1, min(int(limit_param), 50))
        except ValueError:
            abort(400, description="El parámetro 'limit' debe ser numérico")
        filtered = filtered[:limit]

    return filtered


@app.after_request
def add_cors_headers(response):  # pragma: no cover - probado indirectamente
    return corsify(response)

@app.get("/healthz")
def healthz():
    return {"status": "ok", "ts": datetime.utcnow().isoformat()}, 200

@app.route("/", methods=["GET", "OPTIONS"], strict_slashes=False)
def index():
    """Pequeña documentación embebida para validación manual."""

    if request.method == "OPTIONS":
        return corsify(make_response(("", 204)))

    payload = {
        "name": "data-api",
        "description": "Catálogo estático de personajes de ejemplo",
        "endpoints": {
            "collection": "/data",
            "item": "/data/<id>",
            "health": "/healthz",
        },
        "filters": {
            "q": "Busca por nombre, especie o estado",
            "status": "Filtra por estado (Alive, Dead, unknown)",
            "gender": "Filtra por género (Male, Female, unknown)",
            "limit": "Máximo de resultados a devolver (1-50)",
        },
    }
    return jsonify(payload)


@app.route("/data", methods=["GET", "OPTIONS"], strict_slashes=False)
def list_items():
    if request.method == "OPTIONS":
        return corsify(make_response(("", 204)))

    filtered_items = _filter_items(ITEMS)
    response_payload = {
        "items": filtered_items,
        "total": len(filtered_items),
        "filters": {
            "q": request.args.get("q", ""),
            "status": request.args.get("status", ""),
            "gender": request.args.get("gender", ""),
            "limit": request.args.get("limit", ""),
        },
        "generated_at": datetime.utcnow().isoformat(),
    }
    resp = jsonify(response_payload)
    resp.headers["Cache-Control"] = "public, max-age=60"
    return resp

@app.get("/data/<int:item_id>", strict_slashes=False)
def get_item(item_id):
    for it in ITEMS:
        if it.get("id") == item_id:
            return jsonify({"item": it})
    abort(404, description="Item no encontrado")

if __name__ == "__main__":
    # Desarrollo local (en contenedor usamos gunicorn)
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
