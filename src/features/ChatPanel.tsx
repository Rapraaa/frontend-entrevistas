import { useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Square } from 'lucide-react';
import { ChatBubble } from '../ui/ChatBubble';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { useReconocimientoVoz } from '../hooks/useReconocimientoVoz';
import { useSintesisVoz } from '../hooks/useSintesisVoz';
import type { ChatMessage, InterviewConfig } from '../lib/types';

const META_PREGUNTAS = 10;

type Props = {
  messages: ChatMessage[];
  config?: InterviewConfig;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  sending: boolean;
};

export function ChatPanel({ messages, config, value, onChange, onSend, sending }: Props) {
  const aiCount = messages.filter((m) => m.sender === 'ai').length;
  const total = Math.max(META_PREGUNTAS, aiCount);
  const progreso = Math.min(100, Math.round((aiCount / total) * 100));
  const cajaRef = useRef<HTMLDivElement>(null);

  const voz = useReconocimientoVoz('es-ES');
  const habla = useSintesisVoz();

  const baseRef = useRef('');
  const ultimoLeidoRef = useRef<number | null>(null);

  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return;
    caja.scrollTop = caja.scrollHeight;
  }, [messages.length, sending]);

  useEffect(() => {
    if (!voz.escuchando) return;
    const dictado = [voz.transcripcion, voz.parcial].filter(Boolean).join(' ');
    onChange(baseRef.current ? `${baseRef.current} ${dictado}`.trim() : dictado);
  }, [voz.transcripcion, voz.parcial, voz.escuchando, onChange]);

  useEffect(() => {
    const ultima = [...messages].reverse().find((m) => m.sender === 'ai');
    if (!ultima) return;
    if (ultimoLeidoRef.current === ultima.sequence) return;

    if (ultimoLeidoRef.current !== null) habla.hablar(ultima.content);
    ultimoLeidoRef.current = ultima.sequence;
  }, [messages, habla]);

  const alternarMicrofono = () => {
    if (voz.escuchando) {
      voz.detener();
      return;
    }
    habla.callar();
    baseRef.current = value.trim();
    voz.limpiar();
    voz.empezar();
  };

  const enviar = () => {
    if (voz.escuchando) voz.detener();
    voz.limpiar();
    baseRef.current = '';
    onSend();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || sending) return;
    enviar();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (value.trim() && !sending) enviar();
    }
  };

  return (
    <div className="flex flex-col h-full w-full lg:w-[480px] lg:shrink-0 bg-surface border-[3px] border-trazo shadow-brutal">
      <div className="bg-surface2 border-b-[3px] border-trazo p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-mono font-bold text-fg">ENTREVISTA TÉCNICA</h2>
          <div className="flex items-center gap-2">
            {habla.soportado && (
              <button
                type="button"
                onClick={habla.alternar}
                aria-pressed={habla.activa}
                aria-label={
                  habla.activa ? 'Silenciar la voz del entrevistador' : 'Activar la voz del entrevistador'
                }
                title={habla.activa ? 'Silenciar al entrevistador' : 'Que el entrevistador hable'}
                className={`grid h-11 w-11 place-items-center border-2 border-trazo ${
                  habla.activa ? 'bg-verde text-ink' : 'bg-surface text-muted'
                }`}
              >
                {habla.activa ? (
                  <Volume2 size={17} strokeWidth={2.5} className={habla.hablando ? 'latiendo' : ''} />
                ) : (
                  <VolumeX size={17} strokeWidth={2.5} />
                )}
              </button>
            )}
            <Chip tono="verde">
              PREGUNTA {aiCount} DE {total}
            </Chip>
          </div>
        </div>

        <div
          className="h-2 w-full border-2 border-trazo bg-base overflow-hidden"
          role="progressbar"
          aria-valuenow={aiCount}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label={`Pregunta ${aiCount} de ${total}`}
        >
          <div
            className="h-full bg-verde transition-[width] duration-500 ease-out"
            style={{ width: `${progreso}%` }}
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {config?.target_role && <Chip>ROL: {config.target_role.toUpperCase()}</Chip>}
          {config?.technologies.map((t) => (
            <Chip key={t}>{t.toUpperCase()}</Chip>
          ))}
        </div>
      </div>

      <div
        ref={cajaRef}
        className="flex-1 overflow-y-auto p-4 flex flex-col gap-3"
        aria-live="polite"
        aria-busy={sending}
      >
        {messages.map((m) => (
          <ChatBubble key={m.sequence} variante={m.sender === 'ai' ? 'ia' : 'user'}>
            {m.content}
            {m.code_snippet && (
              <pre className="mt-2 p-2 bg-base border-2 border-trazo text-xs overflow-x-auto">
                {m.code_snippet}
              </pre>
            )}
          </ChatBubble>
        ))}
        {sending && (
          <div className="flex items-center gap-2 font-mono text-xs text-muted">
            <span className="flex gap-1" aria-hidden="true">
              <span className="h-2 w-2 bg-acento flota" style={{ animationDelay: '0ms' }} />
              <span className="h-2 w-2 bg-acento flota" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-2 bg-acento flota" style={{ animationDelay: '300ms' }} />
            </span>
            La IA está pensando tu siguiente pregunta_
          </div>
        )}
      </div>

      {habla.hablando && (
        <div className="border-t-2 border-trazo bg-lila px-3 py-2 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-ink">
            <Volume2 size={14} strokeWidth={3} aria-hidden="true" />
            El entrevistador está hablando
          </span>
          <button
            type="button"
            onClick={habla.callar}
            className="flex items-center gap-1 border-2 border-ink bg-surface px-2 py-1 font-mono text-[11px] font-bold uppercase text-fg"
          >
            <Square size={11} strokeWidth={3} aria-hidden="true" />
            Detener
          </button>
        </div>
      )}

      {voz.error && (
        <p role="alert" className="border-t-2 border-trazo bg-rojo px-3 py-2 font-mono text-[11px] font-bold text-ink">
          {voz.error}
        </p>
      )}

      {habla.soportado && !habla.hayVoces && habla.activa && (
        <p className="border-t-2 border-trazo bg-amarillo px-3 py-2 font-mono text-[11px] font-bold text-ink">
          Tu sistema no tiene voces instaladas, así que el entrevistador no puede hablar.
        </p>
      )}

      <form onSubmit={handleSubmit} className="border-t-[3px] border-trazo p-3 flex flex-col gap-2">
        <label htmlFor="respuesta-entrevista" className="sr-only">
          Tu respuesta
        </label>
        <textarea
          id="respuesta-entrevista"
          rows={3}
          placeholder={voz.escuchando ? 'Escuchando_' : 'Escribe o dicta tu respuesta_'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          className={`w-full resize-y min-h-[76px] bg-base border-2 px-3 py-2.5 font-mono text-sm text-fg placeholder:text-muted disabled:opacity-60 ${
            voz.escuchando ? 'border-rojo' : 'border-trazo'
          }`}
        />
        <div className="flex items-center justify-between gap-3">
          {voz.soportado ? (
            <button
              type="button"
              onClick={alternarMicrofono}
              disabled={sending}
              aria-pressed={voz.escuchando}
              aria-label={voz.escuchando ? 'Dejar de dictar' : 'Dictar la respuesta por micrófono'}
              className={`flex min-h-[44px] items-center gap-2 border-2 border-trazo px-3 font-mono text-[11px] font-bold uppercase disabled:opacity-50 ${
                voz.escuchando ? 'bg-rojo text-ink' : 'bg-surface2 text-fg presiona'
              }`}
            >
              {voz.escuchando ? (
                <>
                  <span className="h-2.5 w-2.5 bg-ink latiendo" aria-hidden="true" />
                  <MicOff size={15} strokeWidth={3} aria-hidden="true" />
                  Detener
                </>
              ) : (
                <>
                  <Mic size={15} strokeWidth={3} aria-hidden="true" />
                  Hablar
                </>
              )}
            </button>
          ) : (
            <span className="font-mono text-[11px] text-muted">Ctrl + Enter para enviar</span>
          )}

          <Button type="submit" disabled={sending || !value.trim()}>
            ENVIAR &gt;
          </Button>
        </div>
      </form>
    </div>
  );
}
