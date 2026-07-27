import { vi, describe, it, expect, beforeEach, type Mock } from 'vitest';

vi.mock('./api', () => ({
  http: { get: vi.fn() },
}));

import { http } from './api';
import { listarPreguntas, obtenerFacetas } from './preguntas';

const get = http.get as unknown as Mock;

describe('listarPreguntas', () => {
  beforeEach(() => get.mockReset());

  it('no envía ningún parámetro cuando el filtro está vacío', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listarPreguntas();
    expect(get).toHaveBeenCalledWith('/question-bank', { params: {} });
  });

  it('incluye solo los parámetros presentes en el filtro', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listarPreguntas({ page: 2, search: 'event loop', technology: 'Node.js' });
    expect(get).toHaveBeenCalledWith('/question-bank', {
      params: { page: 2, search: 'event loop', technology: 'Node.js' },
    });
  });

  it('mapea todos los parámetros cuando el filtro está completo', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listarPreguntas({
      page: 1,
      limit: 10,
      search: 'x',
      technology: 'React',
      interview_type: 'technical',
      difficulty: 'medium',
    });
    expect(get.mock.calls[0][1].params).toEqual({
      page: 1,
      limit: 10,
      search: 'x',
      technology: 'React',
      interview_type: 'technical',
      difficulty: 'medium',
    });
  });

  it('devuelve el cuerpo de la respuesta', async () => {
    const payload = { data: [{ _id: '1' }], meta: { total: 1 } };
    get.mockResolvedValue({ data: payload });
    await expect(listarPreguntas()).resolves.toEqual(payload);
  });

  it('propaga el error cuando la API falla', async () => {
    get.mockImplementationOnce(() => Promise.reject(new Error('500')));
    await expect(listarPreguntas()).rejects.toThrow('500');
  });
});

describe('obtenerFacetas', () => {
  beforeEach(() => get.mockReset());

  it('pide las facetas y devuelve los datos', async () => {
    const facetas = { technologies: ['React'], interview_types: ['technical'], difficulties: ['easy'] };
    get.mockResolvedValue({ data: facetas });
    await expect(obtenerFacetas()).resolves.toEqual(facetas);
    expect(get).toHaveBeenCalledWith('/question-bank/facetas');
  });
});
