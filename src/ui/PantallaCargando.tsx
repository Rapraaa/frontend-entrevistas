import { Logo } from './Logo';

export function PantallaCargando() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-base patron-puntos">
      <div className="border-[3px] border-trazo bg-surface shadow-brutal p-5 flota">
        <Logo conTexto={false} />
      </div>
      <p className="font-mono text-sm font-bold uppercase tracking-widest text-muted">
        Cargando<span className="cursor-parpadeo">_</span>
      </p>
    </div>
  );
}

export function ContenidoCargando() {
  return (
    <div className="max-w-5xl w-full mx-auto p-6 flex flex-col gap-6" aria-hidden="true">
      <div className="h-10 w-64 border-[3px] border-trazo bg-surface2 pulso" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 border-[3px] border-trazo bg-surface2 pulso" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-64 border-[3px] border-trazo bg-surface2 pulso" />
        <div className="h-64 border-[3px] border-trazo bg-surface2 pulso" />
      </div>
    </div>
  );
}
