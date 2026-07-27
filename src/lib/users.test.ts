import { vi, describe, it, expect, beforeEach, type Mock } from 'vitest';

vi.mock('./api', () => ({
  http: { get: vi.fn(), patch: vi.fn() },
}));

import { http } from './api';
import { getUser, updateUser } from './users';

const get = http.get as unknown as Mock;
const patch = http.patch as unknown as Mock;

beforeEach(() => {
  get.mockReset();
  patch.mockReset();
});

describe('getUser', () => {
  it('obtiene el perfil por id', async () => {
    get.mockResolvedValue({ data: { id: '1', email: 'a@b.com' } });
    const perfil = await getUser('1');
    expect(get).toHaveBeenCalledWith('/users/1');
    expect(perfil.email).toBe('a@b.com');
  });

  it('propaga el error cuando el usuario no existe', async () => {
    get.mockImplementationOnce(() => Promise.reject(new Error('not found')));
    await expect(getUser('999')).rejects.toThrow('not found');
  });
});

describe('updateUser', () => {
  it('envía solo los campos indicados', async () => {
    patch.mockResolvedValue({ data: { id: '1', email: 'a@b.com', firstName: 'Ana' } });
    const res = await updateUser('1', { firstName: 'Ana' });
    expect(patch).toHaveBeenCalledWith('/users/1', { firstName: 'Ana' });
    expect(res.firstName).toBe('Ana');
  });

  it('permite un objeto de cambios vacío', async () => {
    patch.mockResolvedValue({ data: { id: '1', email: 'a@b.com' } });
    await updateUser('1', {});
    expect(patch).toHaveBeenCalledWith('/users/1', {});
  });
});
