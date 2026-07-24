import '@testing-library/jest-dom/vitest';

Element.prototype.scrollIntoView = () => {};

if (!('localStorage' in window)) {
  const almacen = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => almacen.get(k) ?? null,
      setItem: (k: string, v: string) => void almacen.set(k, String(v)),
      removeItem: (k: string) => void almacen.delete(k),
      clear: () => almacen.clear(),
      key: (i: number) => [...almacen.keys()][i] ?? null,
      get length() {
        return almacen.size;
      },
    },
  });
}

if (!('matchMedia' in window)) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
