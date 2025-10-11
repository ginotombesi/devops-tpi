import { useEffect, useMemo, useState } from 'react';
import './App.css';

// Permitimos sobreescribir el origen de las APIs con una variable de entorno en
// caso de correr la app sin Docker (ej: npm start).
const API_BASE = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');
const TODOS_API_URL = `${API_BASE}/api/todos`;
const DATA_API_URL = `${API_BASE}/data`;

const DEFAULT_CHARACTER_FILTERS = Object.freeze({
  query: '',
  status: 'any',
});

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [characters, setCharacters] = useState([]);
  const [characterFilters, setCharacterFilters] = useState({ ...DEFAULT_CHARACTER_FILTERS });
  const [characterLoading, setCharacterLoading] = useState(false);
  const [characterError, setCharacterError] = useState('');
  const [characterMeta, setCharacterMeta] = useState({ total: 0, generated_at: null });

  const statusOptions = useMemo(
    () => [
      { value: 'any', label: 'Todos' },
      { value: 'Alive', label: 'Vivo' },
      { value: 'Dead', label: 'Muerto' },
      { value: 'unknown', label: 'Desconocido' },
    ],
    []
  );

  // Cargamos las tareas al inicio.
  useEffect(() => {
    fetchTodos();
    fetchCharacters(DEFAULT_CHARACTER_FILTERS);
  }, []);

  const fetchTodos = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(TODOS_API_URL);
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

  const fetchCharacters = async (filters = characterFilters) => {
    const normalizedFilters = {
      ...DEFAULT_CHARACTER_FILTERS,
      ...filters,
      query: filters?.query?.trim() ?? '',
    };

    setCharacterFilters(normalizedFilters);
    setCharacterLoading(true);
    setCharacterError('');

    try {
      const searchParams = new URLSearchParams();
      if (normalizedFilters.query) {
        searchParams.set('q', normalizedFilters.query);
      }
      if (normalizedFilters.status && normalizedFilters.status !== 'any') {
        searchParams.set('status', normalizedFilters.status);
      }
      searchParams.set('limit', '12');

      const url = `${DATA_API_URL}${searchParams.toString() ? `?${searchParams}` : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('No se pudieron obtener los personajes');
      }
      const payload = await response.json();
      const items = Array.isArray(payload) ? payload : payload.items ?? [];
      setCharacters(items);
      if (payload && !Array.isArray(payload)) {
        setCharacterMeta({
          total: payload.total ?? items.length,
          generated_at: payload.generated_at ?? null,
          filters: payload.filters ?? normalizedFilters,
        });
      } else {
        setCharacterMeta({ total: items.length, generated_at: null, filters: normalizedFilters });
      }
    } catch (fetchError) {
      setCharacterError(fetchError.message);
      setCharacters([]);
    } finally {
      setCharacterLoading(false);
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
      const response = await fetch(TODOS_API_URL, {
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
      const response = await fetch(`${TODOS_API_URL}/${todo.id}`, {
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
      const response = await fetch(`${TODOS_API_URL}/${todoId}`, {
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

  const handleCharacterFilterChange = (event) => {
    const { name, value } = event.target;
    setCharacterFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleCharacterFilterSubmit = (event) => {
    event.preventDefault();
    fetchCharacters(characterFilters);
  };

  const handleCharacterFilterReset = () => {
    const resetFilters = { ...DEFAULT_CHARACTER_FILTERS };
    setCharacterFilters(resetFilters);
    fetchCharacters(resetFilters);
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
          <div className="section-heading">
            <h2>Explorador de personajes</h2>
            <p>
              Esta sección consume la nueva API Flask expuesta por nginx en{' '}
              <code>/data</code>. Podés filtrar por nombre o estado para validar que la
              API secundaria responde correctamente dentro del mismo dominio.
            </p>
          </div>

          <form className="filter-form" onSubmit={handleCharacterFilterSubmit}>
            <div className="filter-group">
              <label htmlFor="query">Buscar</label>
              <input
                id="query"
                name="query"
                type="text"
                placeholder="Ej: Rick, Morty..."
                value={characterFilters.query}
                onChange={handleCharacterFilterChange}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="status">Estado</label>
              <select
                id="status"
                name="status"
                value={characterFilters.status}
                onChange={handleCharacterFilterChange}
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-actions">
              <button type="submit" disabled={characterLoading}>
                Buscar
              </button>
              <button
                type="button"
                className="secondary"
                onClick={handleCharacterFilterReset}
                disabled={characterLoading}
              >
                Limpiar filtros
              </button>
            </div>
          </form>

          {characterLoading && <p className="info">Consultando datos...</p>}
          {characterError && <p className="error">{characterError}</p>}

          {!characterLoading && !characterError && (
            <>
              <p className="info">
                Mostrando <strong>{characterMeta.total}</strong> personajes.
                {characterMeta.generated_at && (
                  <>
                    {' '}
                    <span className="timestamp">
                      (generado {new Date(characterMeta.generated_at).toLocaleString('es-AR')})
                    </span>
                  </>
                )}
              </p>

              <div className="data-grid">
                {characters.length === 0 ? (
                  <p className="info">No encontramos personajes con esos filtros.</p>
                ) : (
                  characters.map((character) => (
                    <article key={character.id} className="data-card">
                      <img src={character.image} alt={character.name} loading="lazy" />
                      <div>
                        <h3>{character.name}</h3>
                        <dl>
                          <div>
                            <dt>Especie</dt>
                            <dd>{character.species}</dd>
                          </div>
                          <div>
                            <dt>Estado</dt>
                            <dd>{character.status}</dd>
                          </div>
                          <div>
                            <dt>Género</dt>
                            <dd>{character.gender}</dd>
                          </div>
                          {character.origin?.name && (
                            <div>
                              <dt>Origen</dt>
                              <dd>{character.origin.name}</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </>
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