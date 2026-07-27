import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ejecutar, ejecutarLocal } from './runner';
import type { Lenguaje } from './lenguajes';

const JS: Lenguaje = { id: 'javascript', nombre: 'JavaScript', extension: 'js', comentario: '//', judge0Id: 102 };
const PY: Lenguaje = { id: 'python', nombre: 'Python', extension: 'py', comentario: '#', judge0Id: 109 };

class FakeWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  static mode: 'message' | 'error' | 'silent' = 'message';
  static payload: unknown = { logs: [{ tipo: 'log', texto: 'local' }] };
  postMessage() {
    queueMicrotask(() => {
      if (FakeWorker.mode === 'message') this.onmessage?.({ data: FakeWorker.payload });
      else if (FakeWorker.mode === 'error') this.onerror?.({ message: 'boom' });
    });
  }
  terminate() {}
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.stubGlobal('Worker', FakeWorker as unknown as typeof Worker);
  vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });
  FakeWorker.mode = 'message';
  FakeWorker.payload = { logs: [{ tipo: 'log', texto: 'local' }] };
});

afterEach(() => vi.unstubAllGlobals());

const okJson = (body: unknown) =>
  (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true, json: async () => body });

describe('ejecutar (remoto Judge0)', () => {
  it('convierte stdout en logs cuando la ejecución es aceptada', async () => {
    okJson({ stdout: '42\n', stderr: null, compile_output: null, time: '0.01', memory: 256, status: { id: 3, description: 'Accepted' } });
    const r = await ejecutar('print(42)', PY);
    expect(r.logs).toEqual([{ tipo: 'log', texto: '42' }]);
    expect(r.estado).toBe('Accepted');
    expect(r.error).toBeUndefined();
  });

  it('reporta el estado como error cuando no hay salida y no fue aceptado', async () => {
    okJson({ stdout: null, stderr: null, compile_output: null, time: null, memory: null, status: { id: 11, description: 'Runtime Error (NZEC)' } });
    const r = await ejecutar('boom', PY);
    expect(r.logs).toHaveLength(0);
    expect(r.error).toBe('Runtime Error (NZEC)');
  });

  it('incluye el error de compilación como línea de log', async () => {
    okJson({ stdout: null, stderr: null, compile_output: 'SyntaxError: línea 1', time: null, memory: null, status: { description: 'Compilation Error' } });
    const r = await ejecutar('bad', PY);
    expect(r.logs).toEqual([{ tipo: 'error', texto: 'SyntaxError: línea 1' }]);
    expect(r.error).toBeUndefined();
  });

  it('devuelve un mensaje de servicio no disponible si el remoto falla (lenguaje no JS)', async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, status: 502 });
    const r = await ejecutar('print(1)', PY);
    expect(r.error).toMatch(/no está disponible/);
    expect(r.logs).toHaveLength(0);
  });

  it('cae a ejecución local cuando el remoto falla y el lenguaje es JavaScript', async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(() => Promise.reject(new Error('sin red')));
    const r = await ejecutar('console.log(1)', JS);
    expect(r.aviso).toMatch(/localmente/);
    expect(r.logs).toEqual([{ tipo: 'log', texto: 'local' }]);
  });
});

describe('ejecutarLocal (worker)', () => {
  it('resuelve con los logs que emite el worker', async () => {
    FakeWorker.payload = { logs: [{ tipo: 'log', texto: 'hola' }] };
    const r = await ejecutarLocal('console.log("hola")');
    expect(r.logs).toEqual([{ tipo: 'log', texto: 'hola' }]);
  });

  it('marca timeout cuando el worker no responde a tiempo', async () => {
    FakeWorker.mode = 'silent';
    const r = await ejecutarLocal('while(true){}', 20);
    expect(r.timeout).toBe(true);
  });

  it('captura el error cuando el worker falla', async () => {
    FakeWorker.mode = 'error';
    const r = await ejecutarLocal('throw new Error()');
    expect(r.error).toBe('boom');
  });
});
