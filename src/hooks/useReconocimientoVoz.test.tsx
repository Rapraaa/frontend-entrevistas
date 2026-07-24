import { renderHook, act } from '@testing-library/react';
import { vi, beforeEach, afterEach } from 'vitest';
import { useReconocimientoVoz } from './useReconocimientoVoz';

class ReconocedorFalso {
  static ultima: ReconocedorFalso | null = null;

  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  activo = false;

  constructor() {
    ReconocedorFalso.ultima = this;
  }

  start() {
    this.activo = true;
    this.onstart?.();
  }

  stop() {
    this.activo = false;
    this.onend?.();
  }

  abort() {
    this.activo = false;
  }

  emitir(tramos: Array<{ texto: string; final: boolean }>) {
    this.onresult?.({
      resultIndex: 0,
      results: tramos.map((t) => {
        const r: Record<number | string, unknown> = { 0: { transcript: t.texto }, isFinal: t.final };
        return r;
      }),
    });
  }

  fallar(codigo: string) {
    this.onerror?.({ error: codigo });
  }
}

beforeEach(() => {
  (window as unknown as Record<string, unknown>).SpeechRecognition = ReconocedorFalso;
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  ReconocedorFalso.ultima = null;
  vi.clearAllMocks();
});

describe('useReconocimientoVoz', () => {
  it('detecta que el navegador soporta el reconocimiento', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    expect(result.current.soportado).toBe(true);
  });

  it('reporta que no hay soporte cuando la API no existe', () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    const { result } = renderHook(() => useReconocimientoVoz());
    expect(result.current.soportado).toBe(false);
  });

  it('configura el idioma español y el modo continuo', () => {
    renderHook(() => useReconocimientoVoz('es-MX'));
    expect(ReconocedorFalso.ultima?.lang).toBe('es-MX');
    expect(ReconocedorFalso.ultima?.continuous).toBe(true);
    expect(ReconocedorFalso.ultima?.interimResults).toBe(true);
  });

  it('marca que está escuchando al empezar', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    expect(result.current.escuchando).toBe(true);
  });

  it('expone el texto en curso como parcial sin confirmarlo', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    act(() => ReconocedorFalso.ultima?.emitir([{ texto: 'la inyección de', final: false }]));

    expect(result.current.parcial).toBe('la inyección de');
    expect(result.current.transcripcion).toBe('');
  });

  it('acumula los tramos finales en una sola transcripción', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    act(() => ReconocedorFalso.ultima?.emitir([{ texto: 'Un provider', final: true }]));
    act(() => ReconocedorFalso.ultima?.emitir([{ texto: 'es una dependencia', final: true }]));

    expect(result.current.transcripcion).toBe('Un provider es una dependencia');
    expect(result.current.parcial).toBe('');
  });

  it('traduce el permiso denegado a un mensaje entendible', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    act(() => ReconocedorFalso.ultima?.fallar('not-allowed'));

    expect(result.current.error).toMatch(/permiso al micrófono/i);
    expect(result.current.escuchando).toBe(false);
  });

  it('no muestra error cuando el corte fue intencional', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    act(() => ReconocedorFalso.ultima?.fallar('aborted'));

    expect(result.current.error).toBe('');
  });

  it('limpia la transcripción al enviar', () => {
    const { result } = renderHook(() => useReconocimientoVoz());
    act(() => result.current.empezar());
    act(() => ReconocedorFalso.ultima?.emitir([{ texto: 'respuesta', final: true }]));
    act(() => result.current.limpiar());

    expect(result.current.transcripcion).toBe('');
  });
});
