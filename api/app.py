"""Aplicación Flask principal del microservicio de API.

Este módulo expone un pequeño CRUD de tareas que se apoya en MySQL.
Toda la configuración sensible (host, usuario, contraseña, nombre de la
base, etc.) se resuelve mediante variables de entorno que inyecta Docker
Compose. De esa forma evitamos hardcodear secretos en el código.

La idea es mantenerlo lo más didáctico posible, por eso dejamos muchos
comentarios paso a paso explicando qué hace cada parte del código.
"""

from __future__ import annotations

import os
from typing import Any, Dict, Optional

from flask import Flask, jsonify, request, current_app
from flask_cors import CORS
import mysql.connector
from mysql.connector import MySQLConnection


# ---------------------------------------------------------------------------
# Configuración de la app
# ---------------------------------------------------------------------------

def create_app() -> Flask:
    """Instancia la aplicación Flask y registra sus rutas."""

    app = Flask(__name__)

    # Habilitamos CORS para que el front pueda llamar a la API desde el mismo
    # dominio que atiende nginx (nginx se encarga de hacer el proxy).
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    register_routes(app)

    return app


def get_db_connection() -> Optional[MySQLConnection]:
    """Genera la conexión a MySQL usando variables de entorno."""

    db_host = os.getenv("MYSQL_HOST")
    db_port = int(os.getenv("MYSQL_PORT", "3306"))
    db_user = os.getenv("MYSQL_USER")
    db_password = os.getenv("MYSQL_PASSWORD")
    db_database = os.getenv("MYSQL_DATABASE")

    if not all([db_host, db_user, db_password, db_database]):
        missing = [
            key
            for key, value in {
                "MYSQL_HOST": db_host,
                "MYSQL_USER": db_user,
                "MYSQL_PASSWORD": db_password,
                "MYSQL_DATABASE": db_database,
            }.items()
            if not value
        ]
        current_app.logger.error(
            "Faltan variables de entorno para MySQL: %s", ", ".join(missing)
        )
        return None

    try:
        connection = mysql.connector.connect(
            host=db_host,
            port=db_port,
            user=db_user,
            password=db_password,
            database=db_database,
            charset="utf8mb4",
            collation="utf8mb4_unicode_ci",
            autocommit=False,
        )
        return connection
    except mysql.connector.Error as error:
        current_app.logger.error("No se pudo conectar a MySQL: %s", error)
        return None


def register_routes(app: Flask) -> None:
    """Registra las rutas del CRUD dentro de la app."""

    @app.route("/api", methods=["GET"])
    def root() -> Any:
        """Pequeño mensaje de bienvenida para comprobar conectividad."""

        return jsonify({"message": "Bienvenidos a la API de tareas"})

    @app.route("/api/todos", methods=["POST"])
    def create_todo() -> Any:
        """Inserta una nueva tarea en la base de datos."""

        payload: Dict[str, Any] = request.get_json(force=True, silent=True) or {}
        title = payload.get("title")

        if not title:
            return jsonify({"error": "El título es obligatorio"}), 400

        connection = get_db_connection()
        if connection is None:
            return jsonify({"error": "No se pudo conectar a la base de datos"}), 500

        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute("INSERT INTO todos (title) VALUES (%s)", (title,))
            connection.commit()

            cursor.execute("SELECT * FROM todos WHERE id = %s", (cursor.lastrowid,))
            new_todo = cursor.fetchone()
            return jsonify(new_todo), 201
        except mysql.connector.Error as error:
            connection.rollback()
            current_app.logger.error("Error creando tarea: %s", error)
            return jsonify({"error": "Error creando la tarea"}), 500
        finally:
            cursor.close()
            connection.close()

    @app.route("/api/todos", methods=["GET"])
    def list_todos() -> Any:
        """Devuelve todas las tareas ordenadas por fecha."""

        connection = get_db_connection()
        if connection is None:
            return jsonify({"error": "No se pudo conectar a la base de datos"}), 500

        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM todos ORDER BY created_at DESC")
            todos = cursor.fetchall()
            return jsonify(todos)
        except mysql.connector.Error as error:
            current_app.logger.error("Error listando tareas: %s", error)
            return jsonify({"error": "Error consultando la base"}), 500
        finally:
            cursor.close()
            connection.close()

    @app.route("/api/todos/<int:todo_id>", methods=["GET"])
    def get_todo(todo_id: int) -> Any:
        """Busca una tarea puntual."""

        connection = get_db_connection()
        if connection is None:
            return jsonify({"error": "No se pudo conectar a la base de datos"}), 500

        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM todos WHERE id = %s", (todo_id,))
            todo = cursor.fetchone()
            if todo is None:
                return jsonify({"error": "Tarea no encontrada"}), 404
            return jsonify(todo)
        except mysql.connector.Error as error:
            current_app.logger.error("Error consultando tarea: %s", error)
            return jsonify({"error": "Error consultando la base"}), 500
        finally:
            cursor.close()
            connection.close()

    @app.route("/api/todos/<int:todo_id>", methods=["PUT"])
    def update_todo(todo_id: int) -> Any:
        """Actualiza los datos de una tarea."""

        payload: Dict[str, Any] = request.get_json(force=True, silent=True) or {}

        connection = get_db_connection()
        if connection is None:
            return jsonify({"error": "No se pudo conectar a la base de datos"}), 500

        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM todos WHERE id = %s", (todo_id,))
            existing = cursor.fetchone()
            if existing is None:
                return jsonify({"error": "Tarea no encontrada"}), 404

            title = payload.get("title", existing["title"])
            completed = int(bool(payload.get("completed", existing["completed"])))

            cursor.execute(
                "UPDATE todos SET title = %s, completed = %s WHERE id = %s",
                (title, completed, todo_id),
            )
            connection.commit()

            cursor.execute("SELECT * FROM todos WHERE id = %s", (todo_id,))
            updated = cursor.fetchone()
            return jsonify(updated)
        except mysql.connector.Error as error:
            connection.rollback()
            current_app.logger.error("Error actualizando tarea: %s", error)
            return jsonify({"error": "Error actualizando la tarea"}), 500
        finally:
            cursor.close()
            connection.close()

    @app.route("/api/todos/<int:todo_id>", methods=["DELETE"])
    def delete_todo(todo_id: int) -> Any:
        """Borra una tarea."""

        connection = get_db_connection()
        if connection is None:
            return jsonify({"error": "No se pudo conectar a la base de datos"}), 500

        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM todos WHERE id = %s", (todo_id,))
            todo = cursor.fetchone()
            if todo is None:
                return jsonify({"error": "Tarea no encontrada"}), 404

            cursor.execute("DELETE FROM todos WHERE id = %s", (todo_id,))
            connection.commit()
            return "", 204
        except mysql.connector.Error as error:
            connection.rollback()
            current_app.logger.error("Error eliminando tarea: %s", error)
            return jsonify({"error": "Error eliminando la tarea"}), 500
        finally:
            cursor.close()
            connection.close()

    @app.errorhandler(400)
    def bad_request(_: Exception) -> Any:
        return jsonify({"error": "Solicitud incorrecta"}), 400

    @app.errorhandler(404)
    def not_found(_: Exception) -> Any:
        return jsonify({"error": "Recurso no encontrado"}), 404

    @app.errorhandler(500)
    def internal_error(_: Exception) -> Any:
        return jsonify({"error": "Error interno del servidor"}), 500


# Creamos la app global para que gunicorn o flask puedan importarla fácilmente.
app = create_app()

if __name__ == "__main__":
    # En desarrollo local podemos ejecutar directamente `python app.py`.
    app.run(host="0.0.0.0", port=5000, debug=True)
