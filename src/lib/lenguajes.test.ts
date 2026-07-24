import { detectarLenguajes, detectarLenguaje } from './lenguajes';

describe('detectarLenguajes', () => {
  it('devuelve un lenguaje por cada tecnología distinta', () => {
    const ids = detectarLenguajes(['Python', 'JavaScript']).map((l) => l.id);
    expect(ids).toEqual(['python', 'javascript']);
  });

  it('no repite el lenguaje cuando dos tecnologías mapean al mismo', () => {
    const ids = detectarLenguajes(['React', 'Node.js', 'Express']).map((l) => l.id);
    expect(ids).toEqual(['javascript']);
  });

  it('mapea frameworks a su lenguaje base', () => {
    const ids = detectarLenguajes(['NestJS', 'Django', 'Spring']).map((l) => l.id);
    expect(ids).toEqual(['typescript', 'python', 'java']);
  });

  it('cae a JavaScript por defecto cuando no reconoce ninguna tecnología', () => {
    const ids = detectarLenguajes(['Cobol', 'Fortran']).map((l) => l.id);
    expect(ids).toEqual(['javascript']);
  });

  it('devuelve un lenguaje por defecto con lista vacía', () => {
    expect(detectarLenguajes([])).toHaveLength(1);
  });

  it('detectarLenguaje sigue devolviendo solo el primero (compatibilidad)', () => {
    expect(detectarLenguaje(['Python', 'JavaScript']).id).toBe('python');
  });
});
