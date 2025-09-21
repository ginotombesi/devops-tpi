import { useEffect, useState } from 'react';
import './App.css';

// Permitimos sobreescribir el origen de la API con una variable de entorno en
// caso de correr la app sin Docker (ej: npm start).
const API_BASE = process.env.REACT_APP_API_URL || '';
const API_URL = `${API_BASE.replace(/\/$/, '')}/api/todos`;

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargamos las tareas al inicio.
  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error('No se pudieron obtener las tareas');
      }
      const data = await response.json();
      setTodos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!newTitle.trim()) {
      setError('Necesitamos un título para la tarea.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle.trim() }),
      });

      if (!response.ok) {
        throw new Error('No se pudo crear la tarea');
      }

      setNewTitle('');
      await fetchTodos();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (todo) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/${todo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: !todo.completed }),
      });

      if (!response.ok) {
        throw new Error('No se pudo actualizar la tarea');
      }

      await fetchTodos();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (todoId) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/${todoId}`, {
        method: 'DELETE',
      });

      if (!response.ok && response.status !== 204) {
        throw new Error('No se pudo eliminar la tarea');
      }

      await fetchTodos();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header>
        <h1>Gestor de Tareas - DevOps</h1>
        <p>
          Esta SPA mínima se comunica con nuestra API usando nginx como proxy.
          Todos los contenedores se orquestan con Docker Compose.
        </p>
      </header>

      <main>
        <section className="form-section">
          <h2>Nueva tarea</h2>
          <form onSubmit={handleSubmit}>
            <label htmlFor="title">Título</label>
            <div className="form-row">
              <input
                id="title"
                type="text"
                placeholder="Ej: Preparar demo"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
              />
              <button type="submit" disabled={loading}>
                Agregar
              </button>
            </div>
          </form>
        </section>

        <section className="list-section">
          <h2>Listado</h2>
          {loading && <p className="info">Cargando...</p>}
          {error && <p className="error">{error}</p>}
          {!loading && todos.length === 0 && (
            <p className="info">Aún no tenemos tareas cargadas.</p>
          )}
          <ul>
            {todos.map((todo) => (
              <li key={todo.id} className={todo.completed ? 'completed' : ''}>
                <div>
                  <input
                    type="checkbox"
                    checked={Boolean(todo.completed)}
                    onChange={() => handleToggle(todo)}
                  />
                  <span>{todo.title}</span>
                </div>
                <button
                  type="button"
                  className="delete"
                  onClick={() => handleDelete(todo.id)}
                  disabled={loading}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer>
        <small>
          Trabajo práctico integrador - DevOps 2025. Construido por el equipo
          estudiantil siguiendo buenas prácticas de contenedores.
        </small>
      </footer>
    </div>
  );
}

export default App;
