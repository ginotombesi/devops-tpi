import { act, render, screen, waitFor } from '@testing-library/react';
import App from './App';

describe('App integration', () => {
  beforeEach(() => {
    global.fetch = jest.fn((input) => {
      const url = typeof input === 'string' ? input : input?.url ?? '';

      if (url.includes('/data')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ items: [], count: 0, source: 'test-dataset.json' }),
        });
      }

      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([]),
      });
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test('muestra encabezados principales y secciones de la app', async () => {
    await act(async () => {
      render(<App />);
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));

    expect(
      screen.getByRole('heading', { level: 1, name: /gestor de tareas - devops - grupo 3/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /listado de tareas/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /personajes disponibles en la nueva api/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/los datos salen del contenedor/i)).toBeInTheDocument();
  });
});
