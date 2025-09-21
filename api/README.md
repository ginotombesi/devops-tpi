# Microservicio API (Flask + MySQL)

Este servicio expone un CRUD muy simple de tareas. Lo elegimos así porque nos
permite demostrar cómo manejar conexiones a MySQL, tratar errores y devolver
respuestas JSON al frontend.

## Correrlo en local sin Docker

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export MYSQL_HOST=localhost
export MYSQL_PORT=3306
export MYSQL_USER=tp_user
export MYSQL_PASSWORD=tp_secret
export MYSQL_DATABASE=todos_db
python app.py
```

> Recomendamos usar un `.env` (no versionado) y `python-dotenv` para cargarlo
automáticamente en caso de usar este modo manual.

## Endpoints principales

- `GET /api/todos`: lista todas las tareas.
- `POST /api/todos`: crea una nueva tarea (requiere un campo `title`).
- `PUT /api/todos/<id>`: marca una tarea como completa/incompleta o cambia el
  título.
- `DELETE /api/todos/<id>`: elimina la tarea.

Todos los endpoints devuelven JSON y códigos de estado HTTP acordes.
