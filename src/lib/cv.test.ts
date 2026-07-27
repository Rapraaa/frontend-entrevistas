import { vi, describe, it, expect, beforeEach, type Mock } from 'vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));
vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({ default: 'worker.js' }));

import * as pdfjs from 'pdfjs-dist';
import { extraerTextoPdf } from './cv';

const getDocument = pdfjs.getDocument as unknown as Mock;

function documentoFalso(paginas: Array<Array<{ str?: string }>>) {
  return {
    promise: Promise.resolve({
      numPages: paginas.length,
      getPage: (i: number) =>
        Promise.resolve({
          getTextContent: () => Promise.resolve({ items: paginas[i - 1] }),
        }),
    }),
  };
}

const archivoFalso = { arrayBuffer: async () => new ArrayBuffer(8) } as unknown as File;

beforeEach(() => getDocument.mockReset());

describe('extraerTextoPdf', () => {
  it('une el texto de todas las páginas', async () => {
    getDocument.mockReturnValue(
      documentoFalso([[{ str: 'Hola' }, { str: 'mundo' }], [{ str: 'segunda' }]]),
    );
    const texto = await extraerTextoPdf(archivoFalso);
    expect(texto).toContain('Hola mundo');
    expect(texto).toContain('segunda');
  });

  it('ignora los items que no tienen texto', async () => {
    getDocument.mockReturnValue(documentoFalso([[{ str: 'ok' }, {}, { str: 'fin' }]]));
    const texto = await extraerTextoPdf(archivoFalso);
    expect(texto).toBe('ok fin');
  });

  it('devuelve cadena vacía cuando el PDF no tiene páginas', async () => {
    getDocument.mockReturnValue(documentoFalso([]));
    await expect(extraerTextoPdf(archivoFalso)).resolves.toBe('');
  });

  it('trunca el resultado a un máximo de caracteres', async () => {
    const largo = Array.from({ length: 5000 }, (_, i) => ({ str: `palabra${i}` }));
    getDocument.mockReturnValue(documentoFalso([largo, largo, largo]));
    const texto = await extraerTextoPdf(archivoFalso);
    expect(texto.length).toBeLessThanOrEqual(8000);
  });
});
