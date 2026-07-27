import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { useRevelar } from './useRevelar';

let callback: ((entradas: Array<{ isIntersecting: boolean; target: Element }>) => void) | null = null;
const unobserve = vi.fn();

class IOFake {
  constructor(cb: typeof callback) {
    callback = cb;
  }
  observe() {}
  unobserve = unobserve;
  disconnect() {}
}

function Comp() {
  const { ref, visible } = useRevelar<HTMLDivElement>();
  return <div ref={ref} data-testid="caja" data-visible={visible} />;
}

beforeEach(() => {
  callback = null;
  unobserve.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe('useRevelar', () => {
  it('arranca oculto y se revela al entrar en viewport', () => {
    vi.stubGlobal('IntersectionObserver', IOFake as unknown as typeof IntersectionObserver);
    const { getByTestId } = render(<Comp />);
    const caja = getByTestId('caja');
    expect(caja.getAttribute('data-visible')).toBe('false');

    act(() => {
      callback?.([{ isIntersecting: true, target: caja }]);
    });
    expect(caja.getAttribute('data-visible')).toBe('true');
    expect(unobserve).toHaveBeenCalled();
  });

  it('no se revela mientras no intersecta', () => {
    vi.stubGlobal('IntersectionObserver', IOFake as unknown as typeof IntersectionObserver);
    const { getByTestId } = render(<Comp />);
    act(() => {
      callback?.([{ isIntersecting: false, target: getByTestId('caja') }]);
    });
    expect(getByTestId('caja').getAttribute('data-visible')).toBe('false');
  });

  it('se revela de inmediato cuando el navegador no soporta IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { getByTestId } = render(<Comp />);
    expect(getByTestId('caja').getAttribute('data-visible')).toBe('true');
  });
});
