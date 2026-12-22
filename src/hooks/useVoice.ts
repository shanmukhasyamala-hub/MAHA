import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function useVoiceAssistant(defaultRate = 1.0) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState(defaultRate);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor }).webkitSpeechRecognition
    );

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const startListening = useCallback(
    (lang: 'te-IN' | 'en-IN' | 'en-US' = 'en-IN', onFinalTranscript?: (text: string) => void) => {
      setVoiceError(null);
      if (!speechRecognitionSupported) {
        setVoiceError('Voice recognition is not supported in this browser. Try Chrome or Edge.');
        return;
      }
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor;
        webkitSpeechRecognition?: SpeechRecognitionCtor;
      };
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Ctor) return;

      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors
      }

      const recognition = new Ctor();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;

      let latest = '';
      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          parts.push(event.results[i][0].transcript);
        }
        latest = parts.join(' ').trim();
        setTranscript(latest);
      };

      recognition.onerror = (ev) => {
        setVoiceError(`Microphone error: ${ev.error}`);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        if (latest && onFinalTranscript) {
          onFinalTranscript(latest);
        }
      };

      recognitionRef.current = recognition;
      setTranscript('');
      setIsListening(true);
      recognition.start();
    },
    [speechRecognitionSupported]
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const speak = useCallback(
    (text: string, lang = 'en-IN', rateOverride?: number) => {
      if (!ttsSupported || !text.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rateOverride ?? speechRate;
        utterance.onstart = () => {
          setIsSpeaking(true);
          setIsPaused(false);
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          setIsPaused(false);
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setIsPaused(false);
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [ttsSupported, speechRate]
  );

  const pauseSpeech = useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [ttsSupported]);

  const resumeSpeech = useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [ttsSupported]);

  const stopSpeech = useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [ttsSupported]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        if (ttsSupported) window.speechSynthesis.cancel();
      } catch {
        // cleanup
      }
    };
  }, [ttsSupported]);

  return {
    speechRecognitionSupported,
    ttsSupported,
    isListening,
    transcript,
    voiceError,
    isSpeaking,
    isPaused,
    speechRate,
    setSpeechRate,
    startListening,
    stopListening,
    speak,
    pauseSpeech,
    resumeSpeech,
    stopSpeech,
  };
}
