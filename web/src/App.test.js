import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([]),
  });
});

afterEach(() => {
  jest.resetAllMocks();
});

test('renderiza encabezado y secciones principales', async () => {
  render(<App />);

  expect(
    screen.getByRole('heading', { name: /gestor de tareas - devops - grupo 3/i })
  ).toBeInTheDocument();

  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));

  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/todos$/));
  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/data$/));

  expect(
    await screen.findByRole('heading', { name: /catálogo de personajes \(api externa\)/i })
  ).toBeInTheDocument();
});
