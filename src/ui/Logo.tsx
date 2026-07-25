import { Target } from 'lucide-react';
import { Link } from 'react-router-dom';

type Props = {
  size?: 'sm' | 'md';
  conTexto?: boolean;
  to?: string;
};

export function Logo({ size = 'md', conTexto = true, to }: Props) {
  const caja = size === 'sm' ? 'w-6 h-6' : 'w-9 h-9';
  const icono = size === 'sm' ? 14 : 20;
  const texto = size === 'sm' ? 'text-sm' : 'text-xl';

  const contenido = (
    <>
      <div
        className={`${caja} shrink-0 flex items-center justify-center bg-naranja border-2 border-trazo`}
      >
        <Target size={icono} strokeWidth={3} className="text-ink" aria-hidden="true" />
      </div>
      {conTexto && (
        <span className={`font-mono font-bold ${texto} text-fg tracking-tight`}>
          PRAXIS
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        aria-label="Praxis, ir al inicio"
        className="flex items-center gap-2.5 -m-1 p-1 hover:opacity-80 transition-opacity"
      >
        {contenido}
      </Link>
    );
  }

  return <div className="flex items-center gap-2.5">{contenido}</div>;
}
