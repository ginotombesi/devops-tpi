from flask import Flask, jsonify, request, abort
import json
import os
from datetime import datetime

app = Flask(__name__)

# Carga única en memoria (imagen inmutable = lectura segura)
DATA_PATH = os.environ.get("DATA_PATH", "/app/data/items.json")
try:
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        ITEMS = json.load(f)
except Exception as e:
    # test de falla
    raise RuntimeError(f"No se pudo leer el JSON en {DATA_PATH}: {e}")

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
