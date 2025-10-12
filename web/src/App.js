import { useEffect, useState } from 'react';
import './App.css';

// Permitimos sobreescribir el origen de la API con una variable de entorno en
// caso de correr la app sin Docker (ej: npm start).
const normalizeBase = (value) => (value ? value.replace(/\/$/, '') : '');

const API_BASE = normalizeBase(process.env.REACT_APP_API_URL || '');
const DATA_API_BASE = normalizeBase(process.env.REACT_APP_DATA_API_URL || '') || API_BASE;

const API_URL = API_BASE ? `${API_BASE}/api/todos` : '/api/todos';
const DATA_API_URL = DATA_API_BASE ? `${DATA_API_BASE}/data` : '/data';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [characters, setCharacters] = useState([]);
  const [charactersStats, setCharactersStats] = useState(null);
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

  const fetchCharacters = async () => {
    setCharactersLoading(true);
    setCharactersError('');
    try {
      const [charactersResponse, statsResponse] = await Promise.all([
        fetch(`${DATA_API_URL}?limit=6`),
        fetch(`${DATA_API_URL}/stats`),
      ]);

      if (!charactersResponse.ok) {
        throw new Error('No se pudieron obtener los personajes');
      }

      if (!statsResponse.ok) {
        throw new Error('No se pudieron obtener las estadísticas');
      }

      const [charactersData, statsData] = await Promise.all([
        charactersResponse.json(),
        statsResponse.json(),
      ]);

      setCharacters(charactersData);
      setCharactersStats(statsData);
    } catch (err) {
      setCharactersError(err.message);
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
          <h2>Galería de personajes</h2>
          <p className="section-subtitle">
            Esta sección consume la nueva API interna expuesta por nginx en <code>/data</code>.
          </p>
          {charactersLoading && <p className="info">Cargando personajes...</p>}
          {charactersError && <p className="error">{charactersError}</p>}
          {!charactersLoading && !charactersError && characters.length === 0 && (
            <p className="info">No pudimos encontrar personajes para mostrar.</p>
          )}

          <div className="characters-grid">
            {characters.map((character) => (
              <article key={character.id} className="character-card">
                <img src={character.image} alt={character.name} loading="lazy" />
                <div className="character-body">
                  <div className="character-header">
                    <h3>{character.name}</h3>
                    <span
                      className={`character-status character-status--${character.status?.toLowerCase() || 'unknown'}`}
                    >
                      {character.status || 'Desconocido'}
                    </span>
                  </div>
                  <dl>
                    <div>
                      <dt>Especie</dt>
                      <dd>{character.species}</dd>
                    </div>
                    <div>
                      <dt>Origen</dt>
                      <dd>{character.origin?.name || 'N/A'}</dd>
                    </div>
                    <div>
                      <dt>Ubicación</dt>
                      <dd>{character.location?.name || 'N/A'}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>

          {charactersStats && (
            <div className="characters-stats">
              <h3>Resumen del dataset</h3>
              <p>
                Tenemos <strong>{charactersStats.total}</strong> personajes en la colección.
              </p>
              <ul>
                {Object.entries(charactersStats.by_status).map(([status, count]) => (
                  <li key={status}>
                    <span>{status}</span>
                    <strong>{count}</strong>
                  </li>
                ))}
              </ul>
              <small>Actualizado: {new Date(charactersStats.generated_at).toLocaleString()}</small>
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