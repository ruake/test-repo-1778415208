import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, AlertCircle, Loader2 } from "lucide-react";

interface VoiceRecorderProps {
  onRecordingComplete?: (audioBlob: Blob, transcript?: string) => void;
  isActive?: boolean;
  className?: string;
}

type RecorderState = "idle" | "requesting" | "recording" | "paused" | "stopped" | "error";

export function VoiceRecorder({ onRecordingComplete, isActive = false, className = "" }: VoiceRecorderProps) {
  const [recorderState, setRecorderState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number[]>(new Array(20).fill(0));
  const [timer, setTimer] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const transcriptRef = useRef(transcript);
  const isMountedRef = useRef(true);
  const onRecordingCompleteRef = useRef(onRecordingComplete);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    onRecordingCompleteRef.current = onRecordingComplete;
  }, [onRecordingComplete]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setIsSpeechSupported(
      "webkitSpeechRecognition" in window || "SpeechRecognition" in window
    );
  }, []);

  const getSupportedMimeType = useCallback((): string => {
    const types = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/wav",
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return "";
  }, []);

  const startAudioVisualization = useCallback((stream: MediaStream) => {
    try {
      const AudioContextClass =
        window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevel = () => {
        if (!isMountedRef.current || !analyserRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((a, b) => a + b, 0);
        const avg = sum / bufferLength;
        const normalizedLevel = Math.min(avg / 128, 1);

        if (isMountedRef.current) {
          setAudioLevel((prev) => {
            const newLevels = [...prev.slice(1), normalizedLevel];
            return newLevels;
          });
        }

        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      if (audioContext.state === "suspended") {
        audioContext.resume().then(updateLevel).catch(() => audioContext.close());
      } else {
        updateLevel();
      }
    } catch (err) {
      console.warn("Audio visualization not supported:", err);
    }
  }, []);

  const stopAudioVisualization = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevel(new Array(20).fill(0));
  }, []);

  const startTimer = useCallback(() => {
    setTimer(0);
    timerIntervalRef.current = window.setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const startSpeechRecognition = useCallback(() => {
    if (!isSpeechSupported) return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let _interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPart;
        } else {
          _interimTranscript += transcriptPart;
        }
      }

      setTranscript((prev) => prev + finalTranscript);
    };

    recognition.onerror = (event: any) => {
      console.warn("Speech recognition error:", event.error);
    };

    recognition.start();
    speechRecognitionRef.current = recognition;
  }, [isSpeechSupported]);

  const stopSpeechRecognition = useCallback(() => {
    if (speechRecognitionRef.current) {
      speechRecognitionRef.current.stop();
      speechRecognitionRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setRecorderState("requesting");
    setTranscript("");
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });
        const finalTranscript = transcriptRef.current;
        onRecordingCompleteRef.current?.(audioBlob, finalTranscript || undefined);

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (isMountedRef.current) {
          setRecorderState("stopped");
        }
      };

      mediaRecorder.onerror = () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        analyserRef.current = null;
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        if (speechRecognitionRef.current) {
          speechRecognitionRef.current.stop();
          speechRecognitionRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (isMountedRef.current) {
          setError("Recording error occurred. Please try again.");
          setRecorderState("error");
        }
      };

      mediaRecorder.start(100);
      mediaRecorderRef.current = mediaRecorder;
      if (isMountedRef.current) {
        setRecorderState("recording");
      }

      startAudioVisualization(stream);
      startTimer();
      startSpeechRecognition();
    } catch (err: any) {
      console.error("Microphone access error:", err);

      if (isMountedRef.current) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setError(
            "Microphone access denied. Please allow microphone permissions and try again."
          );
        } else if (err.name === "NotFoundError") {
          setError(
            "No microphone found. Please connect a microphone and try again."
          );
        } else if (err.name === "NotReadableError") {
          setError(
            "Microphone is already in use by another application."
          );
        } else {
          setError(
            "Unable to access microphone. Please check your device settings."
          );
        }

        setRecorderState("error");
      }
    }
  }, [
    getSupportedMimeType,
    startAudioVisualization,
    startTimer,
    startSpeechRecognition,
  ]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      (mediaRecorderRef.current.state === "recording" ||
        mediaRecorderRef.current.state === "paused")
    ) {
      mediaRecorderRef.current.stop();
      stopAudioVisualization();
      stopTimer();
      stopSpeechRecognition();
    }
  }, [stopAudioVisualization, stopTimer, stopSpeechRecognition]);

  const resetRecording = useCallback(() => {
    setRecorderState("idle");
    setError(null);
    setTranscript("");
    setTimer(0);
    audioChunksRef.current = [];
  }, []);

  useEffect(() => {
    if (isActive && recorderState === "idle") {
      startRecording();
    } else if (!isActive && recorderState === "recording") {
      stopRecording();
    }
  }, [isActive, recorderState, startRecording, stopRecording]);

  useEffect(() => {
    return () => {
      stopRecording();
      stopAudioVisualization();
      stopTimer();
      stopSpeechRecognition();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stopRecording, stopAudioVisualization, stopTimer, stopSpeechRecognition]);

  if (recorderState === "error" && error) {
    return (
      <div className={`flex flex-col items-center gap-4 p-6 ${className}`}>
        <div className="flex items-center gap-2 text-[var(--color-error-text)] bg-[var(--color-error-bg)] px-4 py-3 rounded-lg w-full max-w-md">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
        <Button
          onClick={resetRecording}
          variant="outline"
          className="border-[var(--color-border-strong)]"
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      {recorderState === "requesting" && (
        <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Requesting microphone access...</span>
        </div>
      )}

      {recorderState === "recording" && (
        <>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Button
                onClick={stopRecording}
                size="lg"
                className="rounded-full w-16 h-16 bg-[var(--color-error-text)] hover:bg-[var(--color-error-text)]/90 text-white shadow-lg"
              >
                <Square className="w-6 h-6" />
              </Button>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--color-error-text)] rounded-full animate-pulse" />
            </div>
          </div>

          <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">
            {formatTime(timer)}
          </div>

          <div className="flex items-end gap-[3px] h-12 w-64 justify-center">
            {audioLevel.map((level, i) => (
              <div
                key={i}
                className="w-[3px] rounded-full bg-[var(--color-brand)] transition-all duration-75"
                style={{
                  height: `${Math.max(4, level * 48)}px`,
                  opacity: 0.5 + level * 0.5,
                }}
              />
            ))}
          </div>

          {isSpeechSupported && (
            <div className="w-full max-w-lg">
              <div className="text-xs text-[var(--color-text-tertiary)] mb-1">
                Live Transcript
              </div>
              <div className="bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] rounded-lg p-3 min-h-[60px] max-h-[120px] overflow-y-auto">
                <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap">
                  {transcript || (
                    <span className="text-[var(--color-text-tertiary)] italic">
                      Start speaking...
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {recorderState === "stopped" && (
        <div className="flex flex-col items-center gap-3">
          <div className="text-sm text-[var(--color-success-text)] bg-[var(--color-success-bg)] px-4 py-2 rounded-lg">
            Recording complete ({formatTime(timer)})
          </div>
          {transcript && (
            <div className="w-full max-w-lg">
              <div className="text-xs text-[var(--color-text-tertiary)] mb-1">
                Transcript
              </div>
              <div className="bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] rounded-lg p-3 max-h-[120px] overflow-y-auto">
                <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap">
                  {transcript}
                </p>
              </div>
            </div>
          )}
          <Button
            onClick={resetRecording}
            variant="outline"
            className="border-[var(--color-border-strong)]"
          >
            Record Again
          </Button>
        </div>
      )}

      {recorderState === "idle" && (
        <Button
          onClick={startRecording}
          size="lg"
          className="rounded-full w-16 h-16 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white shadow-lg"
        >
          <Mic className="w-6 h-6" />
        </Button>
      )}
    </div>
  );
}
