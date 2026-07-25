import { useCallback, useEffect, useRef, useState } from 'react';
import { leerPreferencia, guardarPreferencia } from '../lib/entorno';

const CLAVE_ACTIVA = 'praxis_voz_activa';

function elegirVoz(voces: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voces.length === 0) return null;

  const espanolas = voces.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (espanolas.length === 0) return null;

  const naturales = espanolas.find((v) => /google|natural|neural|premium|enhanced/i.test(v.name));
  const latina = espanolas.find((v) => /es[-_](419|mx|us|ar|co|cl)/i.test(v.lang));

  return naturales ?? latina ?? espanolas[0];
}

export function useSintesisVoz() {
  const [soportado] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
  );
  const [activa, setActiva] = useState(() => leerPreferencia(CLAVE_ACTIVA) !== 'false');
  const [hablando, setHablando] = useState(false);
  const [voz, setVoz] = useState<SpeechSynthesisVoice | null>(null);
  const [hayVoces, setHayVoces] = useState(true);

  const vozRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!soportado) return;

    const cargar = () => {
      const voces = window.speechSynthesis.getVoices();
      if (voces.length === 0) return;
      const elegida = elegirVoz(voces);
      vozRef.current = elegida;
      setVoz(elegida);
      setHayVoces(elegida !== null);
    };

    cargar();
    window.speechSynthesis.addEventListener('voiceschanged', cargar);

    const reintento = setTimeout(() => {
      if (window.speechSynthesis.getVoices().length === 0) setHayVoces(false);
    }, 1800);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', cargar);
      clearTimeout(reintento);
      window.speechSynthesis.cancel();
    };
  }, [soportado]);

  useEffect(() => {
    guardarPreferencia(CLAVE_ACTIVA, String(activa));
    if (!activa && soportado) {
      window.speechSynthesis.cancel();
      setHablando(false);
    }
  }, [activa, soportado]);

  const callar = useCallback(() => {
    if (!soportado) return;
    window.speechSynthesis.cancel();
    setHablando(false);
  }, [soportado]);

  const hablar = useCallback(
    (texto: string) => {
      if (!soportado || !activa || !texto.trim()) return;

      window.speechSynthesis.cancel();

      const limpio = texto
        .replace(/```[\s\S]*?```/g, ' bloque de código ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/[*_#>]/g, '')
        .trim();

      if (!limpio) return;

      const enunciado = new SpeechSynthesisUtterance(limpio);
      if (vozRef.current) {
        enunciado.voice = vozRef.current;
        enunciado.lang = vozRef.current.lang;
      } else {
        enunciado.lang = 'es-ES';
      }
      enunciado.rate = 1.02;
      enunciado.pitch = 1;

      enunciado.onstart = () => setHablando(true);
      enunciado.onend = () => setHablando(false);
      enunciado.onerror = () => setHablando(false);

      window.speechSynthesis.speak(enunciado);
    },
    [soportado, activa],
  );

  const alternar = useCallback(() => {
    setActiva((prev) => {
      if (prev) {
        try {
          window.speechSynthesis?.cancel();
        } catch {
          setHablando(false);
        }
        setHablando(false);
      }
      return !prev;
    });
  }, []);

  return { soportado, activa, hablando, voz, hayVoces, hablar, callar, alternar };
}
