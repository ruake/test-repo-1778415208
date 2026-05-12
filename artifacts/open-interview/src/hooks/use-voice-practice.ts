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

    const getVoice = () => {
      const voices = synth.getVoices();
      return (
        voices.find(v => v.lang.startsWith('en') && (
          v.name.includes('Neural') || v.name.includes('Enhanced') ||
          v.name.includes('Premium') || v.name.includes('Samantha') ||
          v.name.includes('Google US English') ||
          v.name.includes('Microsoft Aria') || v.name.includes('Microsoft Guy')
        )) ??
        voices.find(v => v.lang === 'en-US' && v.localService) ??
        voices.find(v => v.lang.startsWith('en'))
      );
    };

    // Split into natural chunks at sentence boundaries and commas
    // Each chunk gets a tiny rate variation to sound less robotic
    const chunks = text
      .replace(/([.!?])\s+/g, '$1|')
      .replace(/,\s+/g, ',|')
      .split('|')
      .map(s => s.trim())
      .filter(Boolean);

    const voice = getVoice();

    const speakChunks = () => {
      chunks.forEach((chunk, i) => {
        const u = new SpeechSynthesisUtterance(chunk);
        u.lang = 'en-US';
        // Slight rate variation per chunk — sounds more human
        u.rate = 0.85 + (i % 3) * 0.03;   // alternates 0.85 / 0.88 / 0.91
        u.pitch = i === 0 ? 1.05 : 1.0;    // slight rise on first chunk (like starting a sentence)
        u.volume = 1.0;
        if (voice) u.voice = voice;
        synth.speak(u);
      });
    };

    if (synth.getVoices().length > 0) {
      speakChunks();
    } else {
      synth.addEventListener('voiceschanged', speakChunks, { once: true });
    }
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
