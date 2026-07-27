import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  leerPreferencia,
  guardarPreferencia,
  prefiereMenosMovimiento,
  prefiereTemaOscuro,
} from './entorno';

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

describe('leerPreferencia / guardarPreferencia', () => {
  beforeEach(() => instalarLocalStorage());

  it('devuelve null cuando la clave no existe', () => {
    expect(leerPreferencia('inexistente')).toBeNull();
  });

  it('guarda y luego lee el mismo valor', () => {
    guardarPreferencia('tema', 'oscuro');
    expect(leerPreferencia('tema')).toBe('oscuro');
  });

  it('devuelve null si localStorage.getItem lanza una excepción', () => {
    const spy = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(leerPreferencia('tema')).toBeNull();
    spy.mockRestore();
  });

  it('no lanza si localStorage.setItem falla (modo privado)', () => {
    const spy = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('cuota excedida');
    });
    expect(() => guardarPreferencia('tema', 'x')).not.toThrow();
    spy.mockRestore();
  });
});

describe('preferencias de sistema (matchMedia)', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it('detecta cuando el usuario prefiere menos movimiento', () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') })) as unknown as typeof window.matchMedia;
    expect(prefiereMenosMovimiento()).toBe(true);
  });

  it('detecta el tema oscuro del sistema', () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('dark') })) as unknown as typeof window.matchMedia;
    expect(prefiereTemaOscuro()).toBe(true);
  });

  it('devuelve false cuando matchMedia lanza una excepción', () => {
    window.matchMedia = (() => {
      throw new Error('no soportado');
    }) as unknown as typeof window.matchMedia;
    expect(prefiereMenosMovimiento()).toBe(false);
    expect(prefiereTemaOscuro()).toBe(false);
  });
});
