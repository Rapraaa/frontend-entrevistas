import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Inbox, MessageSquareCode } from 'lucide-react';
import { Navbar } from '../ui/Navbar';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Chip } from '../ui/Chip';
import { ThemeToggle } from '../ui/ThemeToggle';
import { EmptyState } from '../ui/EmptyState';
import { useAuth } from '../auth/AuthContext';
import { etiqueta } from '../lib/etiquetas';
import { listarPreguntas, obtenerFacetas, type Pregunta, type Facetas } from '../lib/preguntas';
import { ApiError } from '../lib/api';

const LIMIT = 12;

const TONO_DIFICULTAD: Record<string, 'verde' | 'lila' | 'rojo' | 'neutro'> = {
  easy: 'verde',
  medium: 'lila',
  hard: 'rojo',
};

export function BancoPreguntas() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const [facetas, setFacetas] = useState<Facetas>({
    technologies: [],
    interview_types: [],
    difficulties: [],
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [tech, setTech] = useState('');
  const [tipo, setTipo] = useState('');
  const [dificultad, setDificultad] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerFacetas()
      .then(setFacetas)
      .catch(() => setFacetas({ technologies: [], interview_types: [], difficulties: [] }));
  }, []);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listarPreguntas({
        page,
        limit: LIMIT,
        search: search || undefined,
        technology: tech || undefined,
        interview_type: tipo || undefined,
        difficulty: dificultad || undefined,
      });
      setPreguntas(res.data);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cargar el banco de preguntas.');
    } finally {
      setLoading(false);
    }
  }, [page, search, tech, tipo, dificultad]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const alternarTech = (t: string) => {
    setPage(1);
    setTech((actual) => (actual === t ? '' : t));
  };

  const practicar = (p: Pregunta) => {
    if (isAuthenticated) {
      navigate('/setup', {
        state: {
          interview_type: p.interview_type,
          technologies: p.technology === 'General' ? [] : [p.technology],
        },
      });
    } else {
      navigate('/registro');
    }
  };

  return (
    <div className="min-h-screen bg-base">
      <Navbar>
        <ThemeToggle />
        {isAuthenticated ? (
          <Button variante="primario" onClick={() => navigate('/dashboard')}>
            IR AL DASHBOARD
          </Button>
        ) : (
          <>
            <Button variante="secundario" onClick={() => navigate('/login')}>
              INICIAR SESIÓN
            </Button>
            <Button variante="primario" onClick={() => navigate('/registro')}>
              EMPEZAR
            </Button>
          </>
        )}
      </Navbar>

      <header className="border-b-[3px] border-trazo bg-lila px-5 py-12 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-ink/80">
            Preparación
          </p>
          <h1 className="mt-2 font-mono text-3xl font-bold uppercase leading-tight text-ink sm:text-5xl">
            Banco de preguntas
          </h1>
          <p className="mt-3 max-w-2xl font-mono text-sm text-ink sm:text-base">
            Preguntas reales de entrevista técnica por tecnología. Repásalas, y cuando estés listo,
            deja que una IA te las haga y te evalúe.
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-5 sm:p-6 flex flex-col gap-6">
        <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <Input
              label="Buscar"
              placeholder="Buscar en las preguntas..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Button type="submit" variante="secundario">
            <span className="flex items-center gap-2">
              <Search size={15} strokeWidth={3} aria-hidden="true" /> BUSCAR
            </span>
          </Button>
        </form>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-muted mr-1">
              Tecnología:
            </span>
            <button type="button" onClick={() => alternarTech('')} className="inline-flex min-h-[40px] items-center">
              <Chip tono={tech === '' ? 'lila' : 'neutro'} className={`px-3 py-1.5 ${tech === '' ? 'shadow-brutal' : ''}`}>
                Todas
              </Chip>
            </button>
            {facetas.technologies.map((t) => (
              <button key={t} type="button" onClick={() => alternarTech(t)} className="inline-flex min-h-[40px] items-center">
                <Chip tono={tech === t ? 'lila' : 'neutro'} className={`px-3 py-1.5 ${tech === t ? 'shadow-brutal' : ''}`}>
                  {t}
                </Chip>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-muted">
              Tipo
              <select
                value={tipo}
                onChange={(e) => { setPage(1); setTipo(e.target.value); }}
                className="bg-base border-2 border-trazo px-2 py-2 font-mono text-xs text-fg cursor-pointer"
              >
                <option value="">Todos</option>
                {facetas.interview_types.map((t) => (
                  <option key={t} value={t}>{etiqueta(t)}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-muted">
              Dificultad
              <select
                value={dificultad}
                onChange={(e) => { setPage(1); setDificultad(e.target.value); }}
                className="bg-base border-2 border-trazo px-2 py-2 font-mono text-xs text-fg cursor-pointer"
              >
                <option value="">Todas</option>
                {facetas.difficulties.map((d) => (
                  <option key={d} value={d}>{etiqueta(d)}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div role="alert" className="p-3 border-2 border-trazo bg-rojo text-ink font-mono font-bold">
            {error}
          </div>
        )}

        {!loading && !error && (
          <p className="font-mono text-xs text-muted">
            {total} {total === 1 ? 'pregunta' : 'preguntas'}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-36 border-[3px] border-trazo bg-surface2 pulso" />
            ))}
          </div>
        ) : preguntas.length === 0 ? (
          <EmptyState
            icon={Inbox}
            titulo="Sin preguntas"
            detalle="No hay preguntas que coincidan con estos filtros. Prueba con otra combinación."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {preguntas.map((p) => (
              <article
                key={p._id}
                className="flex flex-col gap-3 border-[3px] border-trazo bg-surface shadow-brutal p-4 lift"
              >
                <div className="flex flex-wrap gap-2">
                  <Chip tono="neutro">{p.technology}</Chip>
                  <Chip tono="neutro">{etiqueta(p.interview_type)}</Chip>
                  <Chip tono={TONO_DIFICULTAD[p.difficulty] ?? 'neutro'}>
                    {etiqueta(p.difficulty)}
                  </Chip>
                </div>
                <p className="flex-1 font-mono text-sm text-fg leading-relaxed">{p.enunciado}</p>
                <button
                  type="button"
                  onClick={() => practicar(p)}
                  className="self-start inline-flex min-h-[44px] items-center gap-2 border-2 border-trazo bg-naranja text-ink font-mono text-xs font-bold uppercase px-3 shadow-brutal presiona"
                >
                  <MessageSquareCode size={15} strokeWidth={3} aria-hidden="true" />
                  Practicar esto
                  <ArrowRight size={14} strokeWidth={3} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 py-2">
            <Button
              variante="secundario"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← ANTERIOR
            </Button>
            <span className="font-mono text-sm text-muted">
              {page} / {totalPages}
            </span>
            <Button
              variante="secundario"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              SIGUIENTE →
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
