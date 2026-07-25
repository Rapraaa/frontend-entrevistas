import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Sparkles, ThumbsUp, Check, AlertTriangle, Lightbulb,
  Printer, LayoutDashboard, RotateCcw, Trophy,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { getInterview } from '../lib/interviews';
import { ApiError } from '../lib/api';
import { etiqueta } from '../lib/etiquetas';
import type { Interview } from '../lib/types';

type Veredicto = {
  palabra: string;
  fondo: string;
  mensaje: string;
};

function veredictoDe(score: number): Veredicto {
  if (score >= 80)
    return {
      palabra: 'Excelente',
      fondo: 'bg-verde',
      mensaje: 'Gran nivel. Estás listo para una entrevista real.',
    };
  if (score >= 60)
    return {
      palabra: 'Bien',
      fondo: 'bg-cian',
      mensaje: 'Buena base. Repasa los puntos a mejorar y vuelve a intentarlo.',
    };
  if (score >= 40)
    return {
      palabra: 'Vas bien',
      fondo: 'bg-amarillo',
      mensaje: 'Esto es práctica: aquí es exactamente donde conviene fallar. Revisa lo que sigue.',
    };
  return {
    palabra: 'A seguir',
    fondo: 'bg-naranja',
    mensaje: 'La primera siempre es la más dura. Cada intento suma; sigue practicando.',
  };
}

export function ResultScreen() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [error, setError] = useState('');
  const [anchoBarra, setAnchoBarra] = useState(0);

  useEffect(() => {
    if (!id) return;
    getInterview(id)
      .then(setInterview)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Error al cargar el reporte'),
      );
  }, [id]);

  const evaluation = interview?.evaluation;
  const score = evaluation?.score ?? 0;
  const veredicto = veredictoDe(score);

  useEffect(() => {
    if (!interview) return;
    const t = setTimeout(() => setAnchoBarra(score), 250);
    return () => clearTimeout(t);
  }, [interview, score]);

  const handlePrint = () => window.print();

  const repetir = () => {
    navigate('/setup', {
      state: interview
        ? {
            interview_type: interview.config.interview_type,
            target_role: interview.config.target_role,
            seniority: interview.config.seniority,
            technologies: interview.config.technologies,
          }
        : undefined,
    });
  };

  return (
    <div className="reporte max-w-5xl w-full mx-auto p-6 flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4 border-b-[3px] border-trazo pb-4">
        <div>
          <h1 className="font-mono font-bold text-4xl text-fg uppercase leading-none">
            Reporte de simulación
          </h1>
          <div className="h-1.5 w-24 bg-naranja border-2 border-trazo mt-2" />
          {interview && (
            <p className="font-mono text-sm text-muted mt-3">
              {etiqueta(interview.config.target_role)} · {etiqueta(interview.config.seniority)} ·{' '}
              {interview.created_at?.slice(0, 10)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden font-mono text-xl font-bold uppercase tracking-tight text-fg sm:inline">
            Praxis
          </span>
          <div className="border-[3px] border-trazo bg-surface p-1.5 shadow-brutal">
            <img src="/praxis.svg" alt="Praxis" className="h-12 w-12 object-contain" />
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 border-2 border-trazo bg-rojo text-ink font-mono font-bold">
          {error}
        </div>
      )}

      {!interview && !error && <ResultadoCargando />}

      {interview && (
        <>
          <div className={`evitar-corte border-[3px] border-trazo shadow-brutal-lg ${veredicto.fondo} aparece`}>
            <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-center gap-5 sm:flex-col sm:items-start sm:gap-3">
                <div className="grid h-16 w-16 shrink-0 place-items-center border-[3px] border-ink bg-surface shadow-brutal">
                  <Trophy size={30} strokeWidth={2.5} className="text-fg" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink/80">
                    Veredicto
                  </p>
                  <p className="font-mono text-3xl font-bold uppercase leading-none text-ink sm:text-4xl">
                    {veredicto.palabra}
                  </p>
                </div>
              </div>

              <div className="flex-1">
                <div className="flex items-end justify-between gap-3">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink/80">
                    Puntaje
                  </span>
                  <span className="font-mono text-5xl font-bold leading-none text-ink tabular-nums sm:text-6xl">
                    {score}
                    <span className="text-2xl text-ink/70">/100</span>
                  </span>
                </div>
                <div
                  className="mt-3 h-5 w-full border-[3px] border-ink bg-papel overflow-hidden"
                  role="progressbar"
                  aria-valuenow={score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Puntaje ${score} de 100`}
                >
                  <div
                    className="h-full bg-ink transition-[width] duration-[900ms] ease-out"
                    style={{ width: `${anchoBarra}%` }}
                  />
                </div>
                <p className="mt-4 border-t-2 border-ink/30 pt-3 font-mono text-sm text-ink">
                  {veredicto.mensaje}
                </p>
              </div>
            </div>
          </div>

          <Card className="lift evitar-corte">
            <div className="flex items-center gap-2 mb-3 border-b-2 border-trazo pb-2">
              <Sparkles size={18} strokeWidth={2.5} className="text-fg" aria-hidden="true" />
              <h2 className="font-mono text-sm text-fg font-bold uppercase">
                Feedback general de la IA
              </h2>
            </div>
            <p className="font-mono text-sm text-fg leading-relaxed">
              {evaluation?.general_feedback ?? 'No hay feedback disponible.'}
            </p>
          </Card>

          <div className="reporte-grid grid grid-cols-1 md:grid-cols-3 gap-6">
            <ColumnaFeedback
              titulo="Fortalezas"
              fondo="bg-verde"
              icono={ThumbsUp}
              iconoItem={Check}
              items={evaluation?.strengths}
              vacio="La IA no destacó fortalezas esta vez."
            />
            <ColumnaFeedback
              titulo="A mejorar"
              fondo="bg-amarillo"
              icono={AlertTriangle}
              iconoItem={AlertTriangle}
              items={evaluation?.weaknesses}
              vacio="Sin puntos débiles señalados."
            />
            <ColumnaFeedback
              titulo="Tips de mejora"
              fondo="bg-lila"
              icono={Lightbulb}
              iconoItem={Lightbulb}
              items={evaluation?.improvement_tips}
              vacio="Sin consejos adicionales."
            />
          </div>

          <div className="no-print flex flex-wrap justify-end gap-4 mt-2 mb-8">
            <Button variante="secundario" onClick={handlePrint}>
              <span className="flex items-center gap-2">
                <Printer size={16} strokeWidth={3} aria-hidden="true" /> IMPRIMIR O GUARDAR PDF
              </span>
            </Button>
            <Button variante="secundario" onClick={() => navigate('/dashboard')}>
              <span className="flex items-center gap-2">
                <LayoutDashboard size={16} strokeWidth={3} aria-hidden="true" /> VOLVER AL DASHBOARD
              </span>
            </Button>
            <Button variante="primario" onClick={repetir}>
              <span className="flex items-center gap-2">
                <RotateCcw size={16} strokeWidth={3} aria-hidden="true" /> REPETIR ESTA SIMULACIÓN
              </span>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

type ColumnaProps = {
  titulo: string;
  fondo: string;
  icono: typeof Check;
  iconoItem: typeof Check;
  items?: string[];
  vacio: string;
};

function ColumnaFeedback({ titulo, fondo, icono: Icono, iconoItem: IconoItem, items, vacio }: ColumnaProps) {
  return (
    <Card className="p-0 overflow-hidden lift">
      <div className={`flex items-center gap-2 ${fondo} border-b-[3px] border-trazo px-4 py-3`}>
        <Icono size={18} strokeWidth={2.5} className="text-ink" aria-hidden="true" />
        <h2 className="font-mono text-sm text-ink font-bold uppercase">{titulo}</h2>
      </div>
      <ul className="flex flex-col gap-3 p-4">
        {(items ?? []).map((item, i) => (
          <li key={i} className="flex items-start gap-2 font-mono text-sm text-fg">
            <IconoItem size={16} strokeWidth={3} className="text-fg shrink-0 mt-0.5" aria-hidden="true" />
            {item}
          </li>
        ))}
        {!items?.length && <li className="font-mono text-xs text-muted">{vacio}</li>}
      </ul>
    </Card>
  );
}

function ResultadoCargando() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="h-40 border-[3px] border-trazo bg-surface2 pulso" />
      <div className="h-24 border-[3px] border-trazo bg-surface2 pulso" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-48 border-[3px] border-trazo bg-surface2 pulso" />
        <div className="h-48 border-[3px] border-trazo bg-surface2 pulso" />
        <div className="h-48 border-[3px] border-trazo bg-surface2 pulso" />
      </div>
    </div>
  );
}
