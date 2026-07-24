import { useCallback, useEffect, useRef, useState } from 'react';

type Reconocedor = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

type Constructor = new () => Reconocedor;

function obtenerConstructor(): Constructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, Constructor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const MENSAJES: Record<string, string> = {
  'not-allowed': 'No diste permiso al micrófono. Habilítalo en el candado de la barra de direcciones.',
  'service-not-allowed': 'El navegador bloqueó el micrófono. Revisa los permisos del sitio.',
  'no-speech': 'No se escuchó nada. Acércate al micrófono e inténtalo de nuevo.',
  'audio-capture': 'No se encontró ningún micrófono conectado.',
  network: 'El reconocimiento de voz necesita conexión a internet.',
  aborted: '',
};

export function useReconocimientoVoz(idioma = 'es-ES') {
  const [soportado] = useState(() => obtenerConstructor() !== null);
  const [escuchando, setEscuchando] = useState(false);
  const [transcripcion, setTranscripcion] = useState('');
  const [parcial, setParcial] = useState('');
  const [error, setError] = useState('');

  const reconocedorRef = useRef<Reconocedor | null>(null);
  const detenidoManualRef = useRef(false);

  useEffect(() => {
    const Constructor = obtenerConstructor();
    if (!Constructor) return;

    const reconocedor = new Constructor();
    reconocedor.lang = idioma;
    reconocedor.continuous = true;
    reconocedor.interimResults = true;
    reconocedor.maxAlternatives = 1;

    reconocedor.onstart = () => {
      setEscuchando(true);
      setError('');
    };

    reconocedor.onresult = (evento: any) => {
      let confirmado = '';
      let enCurso = '';

      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const resultado = evento.results[i];
        const texto = resultado[0]?.transcript ?? '';
        if (resultado.isFinal) confirmado += texto;
        else enCurso += texto;
      }

      if (confirmado) {
        setTranscripcion((prev) => (prev ? `${prev} ${confirmado.trim()}` : confirmado.trim()));
        setParcial('');
      } else {
        setParcial(enCurso);
      }
    };

    reconocedor.onerror = (evento: any) => {
      const codigo = evento?.error ?? '';
      const mensaje = MENSAJES[codigo] ?? 'No se pudo usar el micrófono.';
      if (mensaje) setError(mensaje);
      setEscuchando(false);
    };

    reconocedor.onend = () => {
      if (detenidoManualRef.current) {
        setEscuchando(false);
        setParcial('');
        return;
      }
      try {
        reconocedor.start();
      } catch {
        setEscuchando(false);
      }
    };

    reconocedorRef.current = reconocedor;

    return () => {
      detenidoManualRef.current = true;
      reconocedor.onresult = null;
      reconocedor.onerror = null;
      reconocedor.onend = null;
      reconocedor.onstart = null;
      try {
        reconocedor.abort();
      } catch {
        setError('');
      }
    };
  }, [idioma]);

  const empezar = useCallback(() => {
    const reconocedor = reconocedorRef.current;
    if (!reconocedor || escuchando) return;
    detenidoManualRef.current = false;
    setError('');
    try {
      reconocedor.start();
    } catch {
      setError('');
    }
  }, [escuchando]);

  const detener = useCallback(() => {
    const reconocedor = reconocedorRef.current;
    if (!reconocedor) return;
    detenidoManualRef.current = true;
    try {
      reconocedor.stop();
    } catch {
      setEscuchando(false);
    }
  }, []);

  const alternar = useCallback(() => {
    if (escuchando) detener();
    else empezar();
  }, [escuchando, empezar, detener]);

  const limpiar = useCallback(() => {
    setTranscripcion('');
    setParcial('');
  }, []);

  return {
    soportado,
    escuchando,
    transcripcion,
    parcial,
    error,
    empezar,
    detener,
    alternar,
    limpiar,
  };
}
