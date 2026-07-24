import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  anclaRef: RefObject<HTMLElement | null>;
  abierto: boolean;
  onCerrar: () => void;
  children: ReactNode;
  alineacion?: 'izquierda' | 'derecha';
  ancho?: number;
};

export function MenuFlotante({
  anclaRef,
  abierto,
  onCerrar,
  children,
  alineacion = 'izquierda',
  ancho = 224,
}: Props) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    if (!abierto || !anclaRef.current) return;

    const calcular = () => {
      const r = anclaRef.current?.getBoundingClientRect();
      if (!r) return;
      const margen = 10;
      const left =
        alineacion === 'derecha'
          ? Math.max(margen, r.right - ancho)
          : Math.max(margen, Math.min(r.left, window.innerWidth - ancho - margen));

      const espacioAbajo = window.innerHeight - r.bottom - margen;
      const espacioArriba = r.top - margen;
      const contenido = menuRef.current?.scrollHeight ?? 320;

      if (espacioAbajo >= espacioArriba) {
        setPos({ top: r.bottom + 6, left, maxHeight: Math.max(120, espacioAbajo - 6) });
      } else {
        const alto = Math.min(contenido, espacioArriba - 6);
        setPos({ top: r.top - alto - 6, left, maxHeight: Math.max(120, espacioArriba - 6) });
      }
    };

    calcular();
    window.addEventListener('resize', calcular);
    window.addEventListener('scroll', calcular, true);
    return () => {
      window.removeEventListener('resize', calcular);
      window.removeEventListener('scroll', calcular, true);
    };
  }, [abierto, anclaRef, alineacion, ancho]);

  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[60]" onMouseDown={onCerrar} aria-hidden="true" />
      <div
        ref={menuRef}
        role="menu"
        style={{
          position: 'fixed',
          top: pos?.top ?? -9999,
          left: pos?.left ?? -9999,
          width: ancho,
          maxHeight: pos?.maxHeight ?? 360,
          visibility: pos ? 'visible' : 'hidden',
        }}
        className="z-[61] overflow-y-auto border-[3px] border-trazo bg-surface shadow-brutal-lg aparece"
      >
        {children}
      </div>
    </>,
    document.body,
  );
}
