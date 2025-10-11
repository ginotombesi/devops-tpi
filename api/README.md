# Microservicio API (Flask + MySQL)

Este servicio expone un CRUD muy simple de tareas. Lo elegimos así porque nos
permite demostrar cómo manejar conexiones a MySQL, tratar errores y devolver
respuestas JSON al frontend.

## Endpoints principales

- `GET /api/todos`: lista todas las tareas.
- `POST /api/todos`: crea una nueva tarea (requiere un campo `title`).
- `PUT /api/todos/<id>`: marca una tarea como completa/incompleta o cambia el
  título.
- `DELETE /api/todos/<id>`: elimina la tarea.

Todos los endpoints devuelven JSON y códigos de estado HTTP acordes.