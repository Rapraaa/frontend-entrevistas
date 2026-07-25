import { useState, useRef, useEffect, useMemo, type KeyboardEvent, type UIEvent } from 'react';
import { FileCode2, NotebookPen, Send, Play, Terminal, X, Loader2, Plus } from 'lucide-react';
import { Chip } from '../ui/Chip';
import { Button } from '../ui/Button';
import { MenuFlotante } from '../ui/MenuFlotante';
import { ejecutar, type Resultado } from '../lib/runner';
import { LENGUAJES, buscarLenguaje, detectarLenguajes } from '../lib/lenguajes';

type Archivo = {
  id: string;
  lenguajeId: string;
  contenido: string;
};

type Props = {
  tecnologias: string[];
  onCodeChange: (snippet: string) => void;
  limpiarSenal: number;
  onSubmit: () => void;
  sending: boolean;
};

const COLOR_LOG: Record<string, string> = {
  log: 'text-papel',
  info: 'text-lila',
  warn: 'text-acento',
  error: 'text-rojo',
};

let contador = 0;
const nuevoId = () => `a${++contador}`;

function nombreArchivo(archivos: Archivo[], lenguajeId: string): string {
  const lang = buscarLenguaje(lenguajeId);
  const mismos = archivos.filter((a) => a.lenguajeId === lenguajeId).length;
  const sufijo = mismos === 0 ? '' : `_${mismos + 1}`;
  return `solucion${sufijo}.${lang.extension}`;
}

function consolidar(archivos: Archivo[], mapa: Map<string, string>): string {
  const conCodigo = archivos.filter((a) => a.contenido.trim());
  if (conCodigo.length === 0) return '';
  if (conCodigo.length === 1) return conCodigo[0].contenido.trim();
  return conCodigo
    .map((a) => {
      const lang = buscarLenguaje(a.lenguajeId);
      return `${lang.comentario} ${mapa.get(a.id) ?? `solucion.${lang.extension}`}\n${a.contenido.trim()}`;
    })
    .join('\n\n');
}

export function EditorPanel({ tecnologias, onCodeChange, limpiarSenal, onSubmit, sending }: Props) {
  const [archivos, setArchivos] = useState<Archivo[]>(() =>
    detectarLenguajes(tecnologias).map((l) => ({ id: nuevoId(), lenguajeId: l.id, contenido: '' })),
  );
  const [activoId, setActivoId] = useState<string>(() => archivos[0]?.id ?? '');
  const [enNotas, setEnNotas] = useState(false);
  const [notas, setNotas] = useState('');
  const [salida, setSalida] = useState<Resultado | null>(null);
  const [corriendo, setCorriendo] = useState(false);
  const [consola, setConsola] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const gutterRef = useRef<HTMLDivElement>(null);
  const masRef = useRef<HTMLButtonElement>(null);

  const nombres = useMemo(() => {
    const mapa = new Map<string, string>();
    const previos: Archivo[] = [];
    for (const a of archivos) {
      mapa.set(a.id, nombreArchivo(previos, a.lenguajeId));
      previos.push(a);
    }
    return mapa;
  }, [archivos]);

  const activo = archivos.find((a) => a.id === activoId) ?? archivos[0];
  const lenguajeActivo = activo ? buscarLenguaje(activo.lenguajeId) : LENGUAJES[0];

  useEffect(() => {
    onCodeChange(consolidar(archivos, nombres));
  }, [archivos, nombres, onCodeChange]);

  useEffect(() => {
    if (limpiarSenal === 0) return;
    setArchivos((prev) => prev.map((a) => ({ ...a, contenido: '' })));
    setSalida(null);
    setConsola(false);
  }, [limpiarSenal]);

  const contenido = enNotas ? notas : (activo?.contenido ?? '');
  const lineas = contenido.split('\n').length;

  const setContenido = (texto: string) => {
    if (enNotas) {
      setNotas(texto);
      return;
    }
    setArchivos((prev) => prev.map((a) => (a.id === activo?.id ? { ...a, contenido: texto } : a)));
  };

  const sincronizarScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
  };

  const manejarTab = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const area = e.currentTarget;
    const inicio = area.selectionStart;
    const fin = area.selectionEnd;
    setContenido(contenido.slice(0, inicio) + '  ' + contenido.slice(fin));
    requestAnimationFrame(() => {
      area.selectionStart = area.selectionEnd = inicio + 2;
    });
  };

  const agregarArchivo = (lenguajeId: string) => {
    const id = nuevoId();
    setArchivos((prev) => [...prev, { id, lenguajeId, contenido: '' }]);
    setActivoId(id);
    setEnNotas(false);
    setMenuAbierto(false);
  };

  const cerrarArchivo = (id: string) => {
    setArchivos((prev) => {
      if (prev.length <= 1) return prev;
      const resto = prev.filter((a) => a.id !== id);
      if (id === activoId) setActivoId(resto[0].id);
      return resto;
    });
  };

  const correr = async () => {
    if (!activo) return;
    setCorriendo(true);
    setConsola(true);
    setSalida(null);
    setSalida(await ejecutar(activo.contenido, lenguajeActivo));
    setCorriendo(false);
  };

  const tabCls = (activa: boolean) =>
    `group flex items-center gap-2 pl-4 pr-2 py-3 border-r-2 border-trazo font-mono text-sm transition-colors shrink-0 ${
      activa ? 'bg-surface text-fg font-bold' : 'bg-surface2 text-muted hover:text-fg'
    }`;

  return (
    <div className="flex flex-col flex-1 h-full bg-surface border-[3px] border-trazo shadow-brutal overflow-hidden">
      <div className="flex items-center bg-surface2 border-b-[3px] border-trazo overflow-x-auto">
        {archivos.map((a) => {
          const activa = !enNotas && a.id === activo?.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setActivoId(a.id);
                setEnNotas(false);
              }}
              className={tabCls(activa)}
            >
              <FileCode2 size={15} strokeWidth={2.5} aria-hidden="true" />
              {nombres.get(a.id)}
              {archivos.length > 1 && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Cerrar ${nombres.get(a.id)}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    cerrarArchivo(a.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      cerrarArchivo(a.id);
                    }
                  }}
                  className="grid h-5 w-5 place-items-center opacity-50 hover:opacity-100 hover:text-rojo cursor-pointer"
                >
                  <X size={13} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}

        <div className="shrink-0">
          <button
            ref={masRef}
            type="button"
            onClick={() => setMenuAbierto((v) => !v)}
            aria-label="Agregar archivo de otro lenguaje"
            aria-expanded={menuAbierto}
            title="Nuevo archivo"
            className="grid h-full w-11 place-items-center border-r-2 border-trazo bg-surface2 text-muted hover:text-fg hover:bg-surface transition-colors"
          >
            <Plus size={16} strokeWidth={3} />
          </button>
          <MenuFlotante anclaRef={masRef} abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)}>
            <p className="border-b-2 border-trazo bg-surface2 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
              Nuevo archivo
            </p>
            {LENGUAJES.map((l) => (
              <button
                key={l.id}
                type="button"
                role="menuitem"
                onClick={() => agregarArchivo(l.id)}
                className="flex w-full items-center gap-3 border-b-2 border-trazo/40 px-3 py-2.5 text-left hover:bg-surface2 last:border-b-0"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center border-2 border-trazo bg-lila font-mono text-[9px] font-bold text-ink">
                  {l.extension}
                </span>
                <span className="flex flex-col">
                  <span className="font-mono text-xs font-bold text-fg">solucion.{l.extension}</span>
                  <span className="font-mono text-[10px] text-muted">{l.nombre}</span>
                </span>
              </button>
            ))}
          </MenuFlotante>
        </div>

        <button
          type="button"
          onClick={() => setEnNotas(true)}
          className={tabCls(enNotas)}
        >
          <NotebookPen size={15} strokeWidth={2.5} aria-hidden="true" /> notas.md
        </button>

        <div className="flex-1 min-w-4" />
        <span className="px-3 font-mono text-[11px] text-muted hidden lg:inline shrink-0">
          {lineas} {lineas === 1 ? 'línea' : 'líneas'}
        </span>
      </div>

      <div className="flex-1 flex bg-base overflow-hidden min-h-0">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="shrink-0 overflow-hidden select-none border-r-2 border-trazo/30 bg-surface2 px-2 py-4 font-mono text-sm leading-6 text-muted text-right"
        >
          {Array.from({ length: lineas }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          value={contenido}
          onChange={(e) => setContenido(e.target.value)}
          onScroll={sincronizarScroll}
          onKeyDown={manejarTab}
          spellCheck={false}
          aria-label={enNotas ? 'Bloc de notas' : `Editor ${lenguajeActivo.nombre}`}
          placeholder={
            enNotas
              ? '# Notas personales (no se envían a la IA)'
              : `${lenguajeActivo.comentario} Escribe tu solución en ${lenguajeActivo.nombre} y pulsa EJECUTAR para probarla.`
          }
          className="flex-1 resize-none bg-base p-4 font-mono text-sm leading-6 text-fg placeholder:text-muted"
        />
      </div>

      {consola && (
        <div className="shrink-0 border-t-[3px] border-trazo bg-ink text-papel h-44 flex flex-col">
          <div className="flex items-center gap-2 px-3 py-2 border-b-2 border-papel/20">
            <Terminal size={14} strokeWidth={3} aria-hidden="true" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Consola</span>
            <span className="font-mono text-[11px] text-papel/50">{lenguajeActivo.nombre}</span>
            <div className="flex-1" />
            {!corriendo && salida?.estado && (
              <span
                className={`font-mono text-[11px] font-bold ${
                  salida.estado === 'Accepted' ? 'text-verde' : 'text-acento'
                }`}
              >
                {salida.estado}
              </span>
            )}
            {!corriendo && salida?.tiempo && (
              <span className="font-mono text-[11px] text-papel/50 hidden md:inline">
                {salida.tiempo}s · {salida.memoria ?? 0} KB
              </span>
            )}
            <button
              type="button"
              onClick={() => setConsola(false)}
              aria-label="Cerrar consola"
              className="hover:text-acento"
            >
              <X size={15} strokeWidth={3} />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-3 font-mono text-xs leading-5 space-y-1">
            {corriendo && <p className="text-papel/60">Ejecutando en {lenguajeActivo.nombre}_</p>}
            {!corriendo && salida?.aviso && <p className="text-acento">⚠ {salida.aviso}</p>}
            {!corriendo && salida?.timeout && (
              <p className="text-rojo">
                ⏱ Tiempo excedido (3s). ¿Un bucle infinito? La ejecución fue detenida.
              </p>
            )}
            {!corriendo &&
              salida?.logs.map((l, i) => (
                <p key={i} className={COLOR_LOG[l.tipo] ?? 'text-papel'}>
                  <span className="text-papel/40 select-none">&gt; </span>
                  {l.texto}
                </p>
              ))}
            {!corriendo && salida?.error && <p className="text-rojo">✕ {salida.error}</p>}
            {!corriendo &&
              salida &&
              !salida.error &&
              !salida.timeout &&
              salida.logs.length === 0 && (
                <p className="text-papel/50">Sin salida. (Usa console.log para imprimir)</p>
              )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-trazo p-3">
        {enNotas ? <Chip tono="lila">SOLO PARA TI</Chip> : <Chip tono="verde">SE ENVÍA</Chip>}
        <div className="flex-1" />
        <Button variante="secundario" onClick={correr} disabled={corriendo || enNotas}>
          <span className="flex items-center gap-2">
            {corriendo ? (
              <Loader2 size={15} strokeWidth={3} className="animate-spin" />
            ) : (
              <Play size={15} strokeWidth={3} />
            )}
            EJECUTAR
          </span>
        </Button>
        <Button onClick={onSubmit} disabled={sending}>
          <span className="flex items-center gap-2">
            <Send size={15} strokeWidth={3} /> ENVIAR
          </span>
        </Button>
      </div>
    </div>
  );
}
