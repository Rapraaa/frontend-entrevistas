import { vi, describe, it, expect, beforeEach, type Mock } from 'vitest';

vi.mock('./api', () => ({
  http: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { http } from './api';
import {
  CATALOGS,
  listTechnologies,
  listCatalog,
  getCatalogItem,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
} from './catalogs';

const get = http.get as unknown as Mock;
const post = http.post as unknown as Mock;
const patch = http.patch as unknown as Mock;
const del = http.delete as unknown as Mock;

beforeEach(() => {
  [get, post, patch, del].forEach((m) => m.mockReset());
});

describe('CATALOGS', () => {
  it('define seis catálogos con slug y label', () => {
    expect(CATALOGS).toHaveLength(6);
    expect(CATALOGS.every((c) => c.slug && c.label)).toBe(true);
  });
});

describe('listTechnologies', () => {
  it('pide las tecnologías con límite 100', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listTechnologies();
    expect(get).toHaveBeenCalledWith('/technologies', { params: { limit: 100 } });
  });
});

describe('listCatalog', () => {
  it('usa un query vacío por defecto', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listCatalog('roles');
    expect(get).toHaveBeenCalledWith('/catalogs/roles', { params: {} });
  });

  it('reenvía el query recibido', async () => {
    get.mockResolvedValue({ data: { data: [], meta: {} } });
    await listCatalog('roles', { page: 2, search: 'admin', order: 'DESC' });
    expect(get).toHaveBeenCalledWith('/catalogs/roles', {
      params: { page: 2, search: 'admin', order: 'DESC' },
    });
  });
});

describe('CRUD de un ítem de catálogo', () => {
  it('obtiene un ítem por id', async () => {
    get.mockResolvedValue({ data: { id: '1', name: 'Backend' } });
    await expect(getCatalogItem('roles', '1')).resolves.toEqual({ id: '1', name: 'Backend' });
    expect(get).toHaveBeenCalledWith('/catalogs/roles/1');
  });

  it('crea un ítem', async () => {
    post.mockResolvedValue({ data: { id: '2', name: 'QA' } });
    await createCatalogItem('roles', { name: 'QA' });
    expect(post).toHaveBeenCalledWith('/catalogs/roles', { name: 'QA' });
  });

  it('actualiza un ítem', async () => {
    patch.mockResolvedValue({ data: { id: '2', name: 'QA Sr' } });
    await updateCatalogItem('roles', '2', { name: 'QA Sr', isActive: false });
    expect(patch).toHaveBeenCalledWith('/catalogs/roles/2', { name: 'QA Sr', isActive: false });
  });

  it('elimina un ítem sin devolver cuerpo', async () => {
    del.mockResolvedValue({ data: undefined });
    await expect(deleteCatalogItem('roles', '2')).resolves.toBeUndefined();
    expect(del).toHaveBeenCalledWith('/catalogs/roles/2');
  });

  it('propaga el error al eliminar', async () => {
    del.mockImplementationOnce(() => Promise.reject(new Error('403')));
    await expect(deleteCatalogItem('roles', '2')).rejects.toThrow('403');
  });
});
