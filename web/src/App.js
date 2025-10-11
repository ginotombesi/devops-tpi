import { useEffect, useState } from 'react';
import './App.css';

// Permitimos sobreescribir el origen de las APIs con una variable de entorno
// en caso de correr la app sin Docker (ej: npm start).
const RAW_API_BASE = process.env.REACT_APP_API_URL || '';

function App() {
  const apiBase = RAW_API_BASE.replace(/\/$/, '');
  const todosApiUrl = `${apiBase}/api/todos`;
  const dataApiUrl = `${apiBase}/data`;

  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [characters, setCharacters] = useState([]);
  const [charactersLoading, setCharactersLoading] = useState(false);
  const [charactersError, setCharactersError] = useState('');

  // Cargamos las tareas al inicio.
  useEffect(() => {
    fetchTodos();
    fetchCharacters();
  }, []);

  const fetchTodos = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(todosApiUrl);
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

  const fetchCharacters = async () => {
    setCharactersLoading(true);
    setCharactersError('');
    try {
      const response = await fetch(dataApiUrl);
      if (!response.ok) {
        throw new Error('No se pudieron obtener los personajes');
      }
      const payload = await response.json();
      setCharacters(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setCharactersError(err.message || 'Error inesperado al obtener datos');
    } finally {
      setCharactersLoading(false);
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
      const response = await fetch(todosApiUrl, {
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
      const response = await fetch(`${todosApiUrl}/${todo.id}`, {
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
      const response = await fetch(`${todosApiUrl}/${todoId}`, {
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
        <h1>Gestor de Tareas - DevOps - Grupo 3</h1>
        <p>
          Comunicacion con API usando nginx como proxy.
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

        <section className="data-section">
          <h2>Catálogo de personajes (API externa)</h2>
          <p className="section-description">
            Esta sección consume el nuevo microservicio <code>data_api</code>
            {' '}expuesto vía Nginx en <code>/data</code>. Los datos están
            cacheados y servidos desde un JSON estático para demostrar cómo
            podemos agregar otro backend detrás del mismo dominio.
          </p>
          {charactersLoading && (
            <p className="info">Cargando catálogo de personajes...</p>
          )}
          {charactersError && <p className="error">{charactersError}</p>}
          {!charactersLoading && !charactersError && characters.length === 0 && (
            <p className="info">No se encontraron personajes disponibles.</p>
          )}
          {!charactersLoading && !charactersError && characters.length > 0 && (
            <div className="card-grid">
              {characters.slice(0, 6).map((character) => (
                <article key={character.id} className="card">
                  <img
                    src={character.image}
                    alt={character.name}
                    loading="lazy"
                    width={120}
                    height={120}
                  />
                  <h3>{character.name}</h3>
                  <p className="card-meta">
                    <span className={`status ${character.status?.toLowerCase()}`}>
                      {character.status}
                    </span>
                    <span>{character.species}</span>
                  </p>
                  <a
                    href={character.url}
                    target="_blank"
                    rel="noreferrer"
                    className="card-link"
                  >
                    Ver ficha completa
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        <small>
          Trabajo práctico integrador - DevOps 2025. Grupo 3
        </small>
      </footer>
    </div>
  );
}

export default App;