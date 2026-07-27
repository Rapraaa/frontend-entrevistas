import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { http, getToken, setToken, clearToken, ApiError } from './api';

function instalarLocalStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
  });
}

const assign = vi.fn();
function ubicar(pathname: string) {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname, assign },
  });
}

const adapterOriginal = http.defaults.adapter;

function responder(opciones: { status?: number; data?: unknown; axios?: boolean }) {
  http.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
    if (opciones.axios === false) throw new Error('network down');
    const response = {
      status: opciones.status ?? 500,
      data: opciones.data,
      statusText: '',
      headers: {},
      config,
    };
    throw new AxiosError('fallo', 'ERR', config, {}, response as never);
  }) as typeof http.defaults.adapter;
}

beforeEach(() => {
  instalarLocalStorage();
  ubicar('/');
  assign.mockReset();
});

afterEach(() => {
  http.defaults.adapter = adapterOriginal;
});

describe('token en localStorage', () => {
  it('guarda, lee y limpia el token', () => {
    expect(getToken()).toBeNull();
    setToken('abc.123');
    expect(getToken()).toBe('abc.123');
    clearToken();
    expect(getToken()).toBeNull();
  });
});

describe('ApiError', () => {
  it('conserva estado y mensaje', () => {
    const e = new ApiError(404, 'no encontrado');
    expect(e.status).toBe(404);
    expect(e.message).toBe('no encontrado');
    expect(e.name).toBe('ApiError');
    expect(e).toBeInstanceOf(Error);
  });
});

describe('interceptor de respuesta', () => {
  it('convierte cualquier error de axios en ApiError con su estado', async () => {
    responder({ status: 400, data: { message: 'datos inválidos' } });
    await expect(http.get('/algo')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'datos inválidos',
    });
  });

  it('une los mensajes cuando llegan como arreglo', async () => {
    responder({ status: 400, data: { message: ['campo A', 'campo B'] } });
    await expect(http.get('/algo')).rejects.toMatchObject({ message: 'campo A, campo B' });
  });

  it('en 401 fuera del login y en ruta privada limpia el token y redirige', async () => {
    setToken('viejo');
    ubicar('/dashboard');
    responder({ status: 401, data: { message: 'no autorizado' } });
    await expect(http.get('/interviews')).rejects.toBeInstanceOf(ApiError);
    expect(getToken()).toBeNull();
    expect(assign).toHaveBeenCalledWith('/login');
  });

  it('en 401 sobre el propio login NO limpia el token ni redirige', async () => {
    setToken('vigente');
    ubicar('/login');
    responder({ status: 401, data: { message: 'credenciales inválidas' } });
    await expect(http.post('/auth/login')).rejects.toMatchObject({ status: 401 });
    expect(getToken()).toBe('vigente');
    expect(assign).not.toHaveBeenCalled();
  });

  it('en 401 sobre una ruta pública limpia el token pero no redirige', async () => {
    setToken('viejo');
    ubicar('/');
    responder({ status: 401, data: { message: 'expiró' } });
    await expect(http.get('/interviews')).rejects.toBeInstanceOf(ApiError);
    expect(getToken()).toBeNull();
    expect(assign).not.toHaveBeenCalled();
  });

  it('cuando no es un error de axios devuelve un error de conexión', async () => {
    responder({ axios: false });
    await expect(http.get('/algo')).rejects.toMatchObject({
      status: 0,
      message: 'Error de conexión',
    });
  });
});
