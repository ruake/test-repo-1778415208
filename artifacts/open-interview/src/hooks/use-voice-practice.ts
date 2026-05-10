import { useState, useEffect, useRef, useCallback } from 'react';

function getSpeechRecognition() {
  if (typeof window === 'undefined') return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

export function useVoicePractice() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const isSupported = Boolean(getSpeechRecognition());

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    synthRef.current = typeof window !== 'undefined' ? window.speechSynthesis : null;
    return () => {
      isMountedRef.current = false;
      recognitionRef.current?.stop();
      synthRef.current?.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    synth.speak(utterance);
  }, []);

  const startListening = useCallback(() => {
    const API = getSpeechRecognition();
    if (!API || recognitionRef.current) return;

    const recognition = new API();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript;
      }
      if (final && isMountedRef.current) setTranscript(prev => prev + final);
    };

    recognition.onerror = () => {
      if (isMountedRef.current) setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      if (isMountedRef.current) setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.start();
    recognitionRef.current = recognition;
    if (isMountedRef.current) setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (isMountedRef.current) setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => setTranscript(''), []);

  return { isListening, transcript, isSupported, speak, startListening, stopListening, resetTranscript };
}
