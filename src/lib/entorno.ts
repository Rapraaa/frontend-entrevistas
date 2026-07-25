export function leerPreferencia(clave: string): string | null {
  try {
    return window.localStorage?.getItem(clave) ?? null;
  } catch {
    return null;
  }
}

export function guardarPreferencia(clave: string, valor: string): void {
  try {
    window.localStorage?.setItem(clave, valor);
  } catch {
    return;
  }
}

export function prefiereMenosMovimiento(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

export function prefiereTemaOscuro(): boolean {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}
