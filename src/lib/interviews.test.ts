import { vi, describe, it, expect, beforeEach, type Mock } from 'vitest';

vi.mock('./api', () => ({
  http: { get: vi.fn(), post: vi.fn() },
}));

import { http } from './api';
import {
  getCatalog,
  createInterview,
  sendMessage,
  finishInterview,
  getInterview,
  getHistory,
} from './interviews';
import type { InterviewConfig } from './types';

const get = http.get as unknown as Mock;
const post = http.post as unknown as Mock;

beforeEach(() => {
  get.mockReset();
  post.mockReset();
});

describe('getCatalog', () => {
  it('pide el catálogo con límite 100', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await getCatalog('roles');
    expect(get).toHaveBeenCalledWith('/catalogs/roles', { params: { limit: 100 } });
  });
});

describe('createInterview', () => {
  it('crea la entrevista con la configuración enviada', async () => {
    const config: InterviewConfig = {
      interview_type: 'technical',
      target_role: 'backend',
      seniority: 'junior',
      technologies: ['NestJS'],
    };
    post.mockResolvedValue({ data: { _id: 'abc', config } });
    const res = await createInterview(config);
    expect(post).toHaveBeenCalledWith('/interviews', config);
    expect(res._id).toBe('abc');
  });
});

describe('sendMessage', () => {
  it('envía solo el contenido cuando no hay código', async () => {
    post.mockResolvedValue({ data: {} });
    await sendMessage('id1', 'hola');
    expect(post).toHaveBeenCalledWith('/interviews/id1/messages', { content: 'hola' });
  });

  it('incluye code_snippet cuando se pasa código', async () => {
    post.mockResolvedValue({ data: {} });
    await sendMessage('id1', 'mira', 'const x = 1;');
    expect(post).toHaveBeenCalledWith('/interviews/id1/messages', {
      content: 'mira',
      code_snippet: 'const x = 1;',
    });
  });

  it('trata una cadena de código vacía como ausencia de código', async () => {
    post.mockResolvedValue({ data: {} });
    await sendMessage('id1', 'texto', '');
    expect(post).toHaveBeenCalledWith('/interviews/id1/messages', { content: 'texto' });
  });
});

describe('finishInterview', () => {
  it('llama al endpoint de finalización', async () => {
    post.mockResolvedValue({ data: { status: 'completed' } });
    const res = await finishInterview('id9');
    expect(post).toHaveBeenCalledWith('/interviews/id9/finish');
    expect(res.status).toBe('completed');
  });
});

describe('getInterview / getHistory', () => {
  it('obtiene una entrevista por id', async () => {
    get.mockResolvedValue({ data: { _id: 'x' } });
    await expect(getInterview('x')).resolves.toEqual({ _id: 'x' });
    expect(get).toHaveBeenCalledWith('/interviews/x');
  });

  it('obtiene el historial completo', async () => {
    get.mockResolvedValue({ data: [{ _id: 'a' }, { _id: 'b' }] });
    await expect(getHistory()).resolves.toHaveLength(2);
    expect(get).toHaveBeenCalledWith('/interviews');
  });

  it('propaga el error de la API', async () => {
    get.mockImplementationOnce(() => Promise.reject(new Error('404')));
    await expect(getInterview('nope')).rejects.toThrow('404');
  });
});
