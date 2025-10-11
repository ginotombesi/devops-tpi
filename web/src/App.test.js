import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react-dom/test-utils';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
    delete global.fetch;
  });

  it('renderiza los encabezados principales', async () => {
    await act(async () => {
      render(<App />);
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve();
    });

    expect(
      await screen.findByRole('heading', { name: /Gestor de Tareas - DevOps - Grupo 3/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /Explorador de personajes/i })
    ).toBeInTheDocument();
  });
});
