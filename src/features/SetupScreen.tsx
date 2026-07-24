import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { TextArea } from '../ui/TextArea';
import { Chip } from '../ui/Chip';
import { getCatalog, createInterview } from '../lib/interviews';
import { listTechnologies } from '../lib/catalogs';
import { ApiError } from '../lib/api';
import { etiqueta } from '../lib/etiquetas';
import { extraerTextoPdf } from '../lib/cv';
import { Sparkles, Upload, FileCheck2, X } from 'lucide-react';

const FALLBACK = {
  types: ['Técnica', 'Teórica'],
  roles: ['Frontend Developer', 'Backend Developer', 'Fullstack Developer'],
  seniorities: ['Junior', 'Mid', 'Senior'],
};

type ConfigRepetir = {
  interview_type?: string;
  target_role?: string;
  seniority?: string;
  technologies?: string[];
};

export function SetupScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const repetir = (location.state ?? null) as ConfigRepetir | null;

  const [interviewTypes, setInterviewTypes] = useState<string[]>(FALLBACK.types);
  const [jobRoles, setJobRoles] = useState<string[]>(FALLBACK.roles);
  const [seniorities, setSeniorities] = useState<string[]>(FALLBACK.seniorities);

  const [interviewType, setInterviewType] = useState(repetir?.interview_type ?? FALLBACK.types[0]);
  const [targetRole, setTargetRole] = useState(repetir?.target_role ?? FALLBACK.roles[0]);
  const [seniority, setSeniority] = useState(repetir?.seniority ?? FALLBACK.seniorities[0]);

  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>(repetir?.technologies ?? []);
  const [sugerencias, setSugerencias] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [catalogoCaido, setCatalogoCaido] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [cvTexto, setCvTexto] = useState('');
  const [cvNombre, setCvNombre] = useState('');
  const [cvCargando, setCvCargando] = useState(false);
  const [cvError, setCvError] = useState('');
  const cvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [types, roles, levels] = await Promise.all([
          getCatalog('interview-types'),
          getCatalog('job-roles'),
          getCatalog('seniority-levels'),
        ]);
        if (types.data.length) {
          const names = types.data.map((c) => c.name);
          setInterviewTypes(names);
          if (!repetir?.interview_type) setInterviewType(names[0]);
        }
        if (roles.data.length) {
          const names = roles.data.map((c) => c.name);
          setJobRoles(names);
          if (!repetir?.target_role) setTargetRole(names[0]);
        }
        if (levels.data.length) {
          const names = levels.data.map((c) => c.name);
          setSeniorities(names);
          if (!repetir?.seniority) setSeniority(names[0]);
        }
      } catch {
        setCatalogoCaido(true);
      }
    };
    load();
  }, []);

  useEffect(() => {
    listTechnologies()
      .then((res) => setSugerencias(res.data.map((t) => t.name)))
      .catch(() => setSugerencias([]));
  }, []);

  const handleAddTech = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const tech = techInput.trim();
      if (tech && !technologies.includes(tech)) {
        setTechnologies([...technologies, tech]);
        setTechInput('');
      }
    }
  };

  const removeTech = (techToRemove: string) => {
    setTechnologies(technologies.filter((t) => t !== techToRemove));
  };

  const onCvSeleccionado = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (archivo.type !== 'application/pdf') {
      setCvError('El CV debe ser un archivo PDF.');
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      setCvError('El PDF es muy grande (máximo 5 MB).');
      return;
    }
    setCvCargando(true);
    setCvError('');
    try {
      const texto = await extraerTextoPdf(archivo);
      if (!texto.trim()) {
        setCvError('No se pudo leer texto del PDF. ¿Es un PDF escaneado (imagen)?');
        return;
      }
      setCvTexto(texto);
      setCvNombre(archivo.name);
    } catch {
      setCvError('No se pudo leer el PDF. Intenta con otro archivo.');
    } finally {
      setCvCargando(false);
    }
  };

  const quitarCv = () => {
    setCvTexto('');
    setCvNombre('');
    setCvError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (technologies.length === 0) {
      setError('Agrega al menos una tecnología.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const interview = await createInterview({
        interview_type: interviewType,
        target_role: targetRole,
        seniority,
        technologies,
        ...(jobTitle.trim() ? { job_title: jobTitle.trim() } : {}),
        ...(jobDescription.trim() ? { job_description: jobDescription.trim() } : {}),
        ...(cvTexto ? { cv_text: cvTexto } : {}),
      });
      navigate(`/interview/${interview._id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de conexión con el backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex items-start justify-center p-6">
      <div className="w-full max-w-2xl">
        <Card className="w-full">
          <h1 className="font-mono font-bold text-2xl text-fg mb-6 uppercase border-b-2 border-trazo pb-2">
            Configuración de Simulación
          </h1>

          {catalogoCaido && (
            <div className="mb-4 p-3 border-2 border-trazo bg-amarillo text-ink font-mono text-sm font-bold">
              No se pudo cargar el catálogo del servidor. Estás viendo las opciones por defecto.
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 p-3 border-2 border-trazo bg-rojo text-ink font-mono font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Select label="Tipo de Entrevista" value={interviewType} onChange={(e) => setInterviewType(e.target.value)}>
                {interviewTypes.map((t) => <option key={t} value={t}>{etiqueta(t)}</option>)}
              </Select>

              <Select label="Rol Objetivo" value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
                {jobRoles.map((r) => <option key={r} value={r}>{etiqueta(r)}</option>)}
              </Select>

              <Select label="Seniority" value={seniority} onChange={(e) => setSeniority(e.target.value)}>
                {seniorities.map((s) => <option key={s} value={s}>{etiqueta(s)}</option>)}
              </Select>

            </div>

            <div className="flex flex-col gap-2">
              <Input
                label="Tecnologías (Presiona Enter para agregar)"
                placeholder="Ej: React, Node, Tailwind..."
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={handleAddTech}
                list="sugerencias-tecnologias"
                autoComplete="off"
              />
              <datalist id="sugerencias-tecnologias">
                {sugerencias.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-2 mt-2">
                {technologies.map((tech) => (
                  <button type="button" key={tech} onClick={() => removeTech(tech)}>
                    <Chip tono="lila" className="cursor-pointer hover:bg-rojo transition-colors">
                      {tech} ✕
                    </Chip>
                  </button>
                ))}
                {technologies.length === 0 && (
                  <span className="font-mono text-xs text-muted">No se han agregado tecnologías.</span>
                )}
              </div>
            </div>

            <details className="border-2 border-trazo bg-surface2">
              <summary className="cursor-pointer px-4 py-3 font-mono text-sm font-bold text-fg flex items-center gap-2">
                <Sparkles size={15} strokeWidth={3} className="text-acento" aria-hidden="true" />
                Personalizar con el puesto y tu CV (opcional)
              </summary>
              <div className="flex flex-col gap-4 border-t-2 border-trazo p-4">
                <p className="font-mono text-xs text-muted">
                  Si pegas la oferta real y subes tu CV, la IA hará preguntas alineadas a ese puesto y
                  a tu experiencia, como una entrevista de verdad.
                </p>

                <Input
                  label="Título del puesto"
                  placeholder="Ej: Backend Senior en Globant"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  maxLength={200}
                />

                <TextArea
                  label="Descripción de la oferta"
                  placeholder="Pega aquí la descripción del trabajo (responsabilidades, requisitos, stack...)."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  maxLength={6000}
                  className="min-h-[120px]"
                />

                <div className="flex flex-col gap-2">
                  <span className="font-mono font-bold text-sm text-fg">Tu CV (PDF)</span>
                  <input
                    ref={cvInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={onCvSeleccionado}
                  />
                  {cvNombre ? (
                    <div className="flex items-center justify-between gap-3 border-2 border-trazo bg-verde px-3 py-2">
                      <span className="flex items-center gap-2 font-mono text-xs font-bold text-ink min-w-0">
                        <FileCheck2 size={16} strokeWidth={3} aria-hidden="true" />
                        <span className="truncate">{cvNombre}</span>
                      </span>
                      <button
                        type="button"
                        onClick={quitarCv}
                        aria-label="Quitar CV"
                        className="shrink-0 grid h-8 w-8 place-items-center border-2 border-ink bg-surface text-fg"
                      >
                        <X size={14} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variante="secundario"
                      disabled={cvCargando}
                      onClick={() => cvInputRef.current?.click()}
                    >
                      <span className="flex items-center gap-2">
                        <Upload size={15} strokeWidth={3} aria-hidden="true" />
                        {cvCargando ? 'LEYENDO PDF...' : 'SUBIR CV'}
                      </span>
                    </Button>
                  )}
                  {cvError && (
                    <p role="alert" className="font-mono text-xs text-rojo">
                      {cvError}
                    </p>
                  )}
                </div>
              </div>
            </details>

            <div className="border-2 border-trazo bg-surface2 p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted mb-2">
                Lo que vas a practicar
              </p>
              <p className="font-mono text-sm text-fg">
                Entrevista <strong>{etiqueta(interviewType)}</strong> para{' '}
                <strong>{etiqueta(targetRole)}</strong> nivel <strong>{etiqueta(seniority)}</strong>
                {technologies.length > 0 && (
                  <> sobre <strong>{technologies.join(', ')}</strong></>
                )}
                .
              </p>
              {(jobTitle.trim() || cvNombre) && (
                <p className="font-mono text-xs text-verde font-bold mt-2 flex items-center gap-1.5">
                  <Sparkles size={13} strokeWidth={3} aria-hidden="true" />
                  Personalizada
                  {jobTitle.trim() && ` para ${jobTitle.trim()}`}
                  {cvNombre && ' · con tu CV'}
                </p>
              )}
              <p className="font-mono text-xs text-muted mt-2">
                Unas 10 preguntas, alrededor de 15 minutos. Puedes guardar y salir cuando quieras.
              </p>
            </div>

            <div className="mt-2">
              <Button type="submit" variante="primario" className="w-full" disabled={loading}>
                {loading ? 'INICIANDO...' : 'INICIAR SIMULACIÓN'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
