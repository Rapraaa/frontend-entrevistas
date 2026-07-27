import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSintesisVoz } from './useSintesisVoz';

type Voz = { lang: string; name: string };

const speak = vi.fn();
const cancel = vi.fn();
let voces: Voz[] = [];

function instalarSintesis(lista: Voz[]) {
  voces = lista;
  const synth = {
    getVoices: () => voces,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    speak,
    cancel,
  };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string;
      lang = '';
      voice: unknown = null;
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
}

beforeEach(() => {
  speak.mockReset();
  cancel.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useSintesisVoz', () => {
  it('elige una voz en español natural cuando está disponible', () => {
    instalarSintesis([
      { lang: 'en-US', name: 'Alex' },
      { lang: 'es-MX', name: 'Paulina' },
      { lang: 'es-ES', name: 'Google español' },
    ]);
    const { result } = renderHook(() => useSintesisVoz());
    expect(result.current.soportado).toBe(true);
    expect(result.current.voz?.name).toBe('Google español');
    expect(result.current.hayVoces).toBe(true);
  });

  it('marca que no hay voces cuando no existe ninguna en español', () => {
    instalarSintesis([{ lang: 'en-US', name: 'Alex' }]);
    const { result } = renderHook(() => useSintesisVoz());
    expect(result.current.hayVoces).toBe(false);
  });

  it('habla limpiando el markdown del texto', () => {
    instalarSintesis([{ lang: 'es-ES', name: 'Mónica' }]);
    const { result } = renderHook(() => useSintesisVoz());
    act(() => result.current.hablar('**Hola** `code` mundo'));
    expect(speak).toHaveBeenCalledTimes(1);
    const enunciado = speak.mock.calls[0][0];
    expect(enunciado.text).toBe('Hola code mundo');
  });

  it('no habla cuando el texto está vacío', () => {
    instalarSintesis([{ lang: 'es-ES', name: 'Mónica' }]);
    const { result } = renderHook(() => useSintesisVoz());
    act(() => result.current.hablar('   '));
    expect(speak).not.toHaveBeenCalled();
  });

  it('alternar desactiva la voz y entonces hablar no reproduce', () => {
    instalarSintesis([{ lang: 'es-ES', name: 'Mónica' }]);
    const { result } = renderHook(() => useSintesisVoz());
    act(() => result.current.alternar());
    expect(result.current.activa).toBe(false);
    act(() => result.current.hablar('hola'));
    expect(speak).not.toHaveBeenCalled();
  });

  it('callar cancela la reproducción en curso', () => {
    instalarSintesis([{ lang: 'es-ES', name: 'Mónica' }]);
    const { result } = renderHook(() => useSintesisVoz());
    act(() => result.current.callar());
    expect(cancel).toHaveBeenCalled();
  });
});
