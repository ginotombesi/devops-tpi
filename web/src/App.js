import { useEffect, useState } from 'react';
import './App.css';

// Permitimos sobreescribir el origen de las APIs con una variable de entorno en
// caso de correr la app sin Docker (ej: npm start).
const API_BASE = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');
const TODO_API_URL = `${API_BASE}/api/todos`;
const DATA_API_URL = `${API_BASE}/data`;
const DATA_PREVIEW_DEFAULT = 6;
const DATA_PREVIEW_STEP = 6;

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loadingTodos, setLoadingTodos] = useState(false);
  const [todoError, setTodoError] = useState('');

  const [characters, setCharacters] = useState([]);
  const [charactersMeta, setCharactersMeta] = useState({ total: 0, limit: DATA_PREVIEW_DEFAULT, source: '' });
  const [loadingCharacters, setLoadingCharacters] = useState(false);
  const [charactersError, setCharactersError] = useState('');

  // Cargamos las tareas y los datos de la API nueva al inicio.
  useEffect(() => {
    fetchTodos();
    fetchCharacters(DATA_PREVIEW_DEFAULT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTodos = async () => {
    setLoadingTodos(true);
    setTodoError('');
    try {
      const response = await fetch(TODO_API_URL);
      if (!response.ok) {
        throw new Error('No se pudieron obtener las tareas');
      }
      const data = await response.json();
      setTodos(data);
    } catch (err) {
      setTodoError(err.message);
    } finally {
      setLoadingTodos(false);
    }
  };

  const fetchCharacters = async (limit = DATA_PREVIEW_DEFAULT) => {
    setLoadingCharacters(true);
    setCharactersError('');
    try {
      const params = new URLSearchParams({ limit: String(limit) });
      const response = await fetch(`${DATA_API_URL}?${params.toString()}`);
      if (!response.ok) {
        throw new Error('No se pudieron obtener los personajes');
      }
      const data = await response.json();
      setCharacters(Array.isArray(data.items) ? data.items : []);
      setCharactersMeta({
        total: Number.isFinite(data.count) ? data.count : 0,
        limit,
        source: data.source || '',
      });
    } catch (err) {
      setCharactersError(err.message);
    } finally {
      setLoadingCharacters(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!newTitle.trim()) {
      setTodoError('Necesitamos un título para la tarea.');
      return;
    }

    setLoadingTodos(true);
    setTodoError('');
    try {
      const response = await fetch(TODO_API_URL, {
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
      setTodoError(err.message);
    } finally {
      setLoadingTodos(false);
    }
  };

  const handleToggle = async (todo) => {
    setLoadingTodos(true);
    setTodoError('');
    try {
      const response = await fetch(`${TODO_API_URL}/${todo.id}`, {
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
      setTodoError(err.message);
    } finally {
      setLoadingTodos(false);
    }
  };

  const handleDelete = async (todoId) => {
    setLoadingTodos(true);
    setTodoError('');
    try {
      const response = await fetch(`${TODO_API_URL}/${todoId}`, {
        method: 'DELETE',
      });

      if (!response.ok && response.status !== 204) {
        throw new Error('No se pudo eliminar la tarea');
      }

      await fetchTodos();
    } catch (err) {
      setTodoError(err.message);
    } finally {
      setLoadingTodos(false);
    }
  };

  const handleLoadMoreCharacters = () => {
    const nextLimit = Math.min(
      charactersMeta.total || DATA_PREVIEW_DEFAULT,
      (charactersMeta.limit || DATA_PREVIEW_DEFAULT) + DATA_PREVIEW_STEP,
    );
    if (nextLimit !== charactersMeta.limit) {
      fetchCharacters(nextLimit);
    }
  };

  const canLoadMore = charactersMeta.total > charactersMeta.limit;

  return (
    <div className="App">
      <header>
        <h1>Gestor de Tareas - DevOps - Grupo 3</h1>
        <p>
          Comunicación con múltiples APIs usando nginx como proxy. Todos los contenedores se orquestan con Docker Compose.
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
              <button type="submit" disabled={loadingTodos}>
                Agregar
              </button>
            </div>
          </form>
        </section>

        <section className="list-section">
          <h2>Listado de tareas</h2>
          {loadingTodos && <p className="info">Cargando tareas...</p>}
          {todoError && <p className="error">{todoError}</p>}
          {!loadingTodos && todos.length === 0 && (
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
                  disabled={loadingTodos}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="data-section">
          <div className="section-header">
            <div>
              <h2>Personajes disponibles en la nueva API</h2>
              <p className="section-subtitle">
                Los datos salen del contenedor <code>data_api</code>, accesible en <code>/data</code> a través de nginx.
              </p>
            </div>
            {charactersMeta.source && (
              <span className="section-source">Fuente: {charactersMeta.source}</span>
            )}
          </div>

          {loadingCharacters && <p className="info">Cargando personajes...</p>}
          {charactersError && <p className="error">{charactersError}</p>}

          {!loadingCharacters && characters.length === 0 && !charactersError && (
            <p className="info">Todavía no hay personajes disponibles.</p>
          )}

          <div className="card-grid">
            {characters.map((character) => (
              <article key={character.id} className="character-card">
                <img src={character.image} alt={character.name} loading="lazy" />
                <div className="card-body">
                  <h3>{character.name}</h3>
                  <p className={`status status-${(character.status || 'unknown').toLowerCase()}`}>
                    {character.status} · {character.species}
                  </p>
                  <dl>
                    <div>
                      <dt>Origen</dt>
                      <dd>{character.origin?.name || 'Desconocido'}</dd>
                    </div>
                    <div>
                      <dt>Ubicación</dt>
                      <dd>{character.location?.name || 'Desconocida'}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>

          {canLoadMore && (
            <div className="card-actions">
              <button type="button" onClick={handleLoadMoreCharacters} disabled={loadingCharacters}>
                Ver más personajes
              </button>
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
