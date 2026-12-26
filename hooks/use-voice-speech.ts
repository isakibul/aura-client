"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import type { VoiceLanguage } from "@/store/assistant-store";

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionErrorEventLike = {
  error: string;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const getRecognitionCtor = (): SpeechRecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

const supportsMediaRecorder = () =>
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read audio recording"));
    reader.readAsDataURL(blob);
  });

const encodeWav16k = (buffer: AudioBuffer): { blob: Blob; peak: number } => {
  const targetRate = 16000;
  const numChannels = Math.max(1, buffer.numberOfChannels);
  const channels = Array.from({ length: numChannels }, (_, c) =>
    buffer.getChannelData(c),
  );
  const ratio = buffer.sampleRate / targetRate;
  const length = Math.max(1, Math.floor(channels[0].length / ratio));
  const mixed = new Float32Array(length);

  let peak = 0;
  for (let i = 0; i < length; i += 1) {
    const srcIdx = Math.min(channels[0].length - 1, Math.floor(i * ratio));
    let sum = 0;
    for (let c = 0; c < numChannels; c += 1) {
      sum += channels[c][srcIdx] || 0;
    }
    const sample = sum / numChannels;
    mixed[i] = sample;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  // Normalize quiet laptop mics (e.g. 33% OS gain) up to crisp level, capped at 12x
  const gain = peak > 0.005 && peak < 0.7 ? Math.min(12, 0.8 / peak) : 1;
  const pcm = new Int16Array(length);
  for (let i = 0; i < length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, mixed[i] * gain));
    pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const wavBuffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(wavBuffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, pcm.length * 2, true);

  let offset = 44;
  for (let i = 0; i < pcm.length; i += 1) {
    view.setInt16(offset, pcm[i], true);
    offset += 2;
  }

  return { blob: new Blob([wavBuffer], { type: "audio/wav" }), peak };
};

const prepareAudioForTranscribe = async (
  rawBlob: Blob,
  fallbackMime: string,
): Promise<{ audioBase64: string; mimeType: string; peak: number | null }> => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(await rawBlob.arrayBuffer());
        const { blob: wavBlob, peak } = encodeWav16k(decoded);
        const audioBase64 = await blobToBase64(wavBlob);
        return { audioBase64, mimeType: "audio/wav", peak };
      } finally {
        void ctx.close().catch(() => {});
      }
    }
  } catch {
    // Fall back to original WebM blob if decodeAudioData fails
  }
  const audioBase64 = await blobToBase64(rawBlob);
  return { audioBase64, mimeType: fallbackMime, peak: null };
};

export function useVoiceSpeech({
  language,
  muted,
  continuous = false,
  onFinalTranscript,
  onSpeakEnd,
}: {
  language: VoiceLanguage;
  muted: boolean;
  continuous?: boolean;
  onFinalTranscript: (transcript: string) => void;
  onSpeakEnd?: () => void;
}) {
  const [supported] = useState(
    () => Boolean(getRecognitionCtor()) || supportsMediaRecorder(),
  );
  const [recorderMode, setRecorderMode] = useState(
    () => !getRecognitionCtor() && supportsMediaRecorder(),
  );
  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const ttsWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  const onSpeakEndRef = useRef(onSpeakEnd);
  const continuousRef = useRef(continuous);
  const manualStopRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    onSpeakEndRef.current = onSpeakEnd;
  }, [onSpeakEnd]);

  useEffect(() => {
    continuousRef.current = continuous;
  }, [continuous]);

  const stopVad = useCallback(() => {
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const stopMediaTracks = useCallback(() => {
    stopVad();
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }, [stopVad]);

  const stopSpeaking = useCallback(() => {
    if (ttsWatchdogRef.current) {
      clearTimeout(ttsWatchdogRef.current);
      ttsWatchdogRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioElRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setSpeaking(false);
  }, []);

  const startRecorderListening = useCallback(async () => {
    if (!supportsMediaRecorder()) {
      setVoiceError(
        "Voice recording is not supported in this browser. You can type below instead.",
      );
      return;
    }

    stopSpeaking();
    manualStopRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    setVoiceError(null);
    setInterimTranscript("");

    try {
      let stream = mediaStreamRef.current;
      const hasLiveTrack = stream
        ?.getAudioTracks()
        .some((t) => t.readyState === "live");
      if (!stream || !hasLiveTrack) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;
      }
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      let speechDetected = false;
      let stoppedBySilenceTimeout = false;

      recorder.onstop = async () => {
        setListening(false);
        stopVad();
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];

        if (manualStopRef.current) {
          stopMediaTracks();
          return;
        }

        if (chunks.length === 0 || (stoppedBySilenceTimeout && !speechDetected)) {
          if (continuousRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (continuousRef.current && !manualStopRef.current) {
                void startRecorderListening();
              }
            }, 200);
          } else {
            stopMediaTracks();
          }
          return;
        }

        const actualMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: actualMime });
        if (blob.size < 400) {
          if (continuousRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (continuousRef.current && !manualStopRef.current) {
                void startRecorderListening();
              }
            }, 200);
          } else {
            stopMediaTracks();
          }
          return;
        }

        if (!continuousRef.current) {
          stopMediaTracks();
        }

        setTranscribing(true);
        try {
          const prepared = await prepareAudioForTranscribe(blob, actualMime);
          if (prepared.peak !== null && prepared.peak < 0.002) {
            setVoiceError(
              "Mic recorded complete silence — check your Ubuntu/Brave microphone input device or mute switch.",
            );
            return;
          }
          const res = await apiRequest<{ transcript: string }>(
            "/assistant/transcribe",
            {
              method: "POST",
              body: {
                audioBase64: prepared.audioBase64,
                mimeType: prepared.mimeType,
                language,
              },
            },
          );
          const text = res.transcript?.trim();
          if (text) {
            onFinalRef.current(text);
          } else if (continuousRef.current && !manualStopRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (continuousRef.current && !manualStopRef.current) {
                void startRecorderListening();
              }
            }, 300);
          } else {
            setVoiceError("Didn't catch that — tap the mic and try speaking again.");
          }
        } catch (err) {
          setVoiceError(
            err instanceof ApiError
              ? err.message
              : "Could not transcribe audio. Please try again or type below.",
          );
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setListening(true);

      // Web Audio API Voice Activity Detection (auto-stop after ~1.3s of silence)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          if (audioCtx.state === "suspended") {
            await audioCtx.resume().catch(() => {});
          }
          audioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 1024;
          source.connect(analyser);

          const data = new Float32Array(analyser.fftSize);
          const startedAt = Date.now();
          let silenceStart: number | null = null;
          let baselineSum = 0;
          let baselineCount = 0;
          let ambientFloor = 0.008;
          let loudFrames = 0;

          const CALIBRATION_MS = 350;
          const MIN_SPEECH_FRAMES = 3;
          const SILENCE_DURATION_MS = 1300;
          const NO_SPEECH_TIMEOUT_MS = 8000;
          const MAX_RECORDING_MS = 20000;

          vadIntervalRef.current = setInterval(() => {
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== "recording") {
              stopVad();
              return;
            }

            if (audioCtx.state === "suspended") {
              void audioCtx.resume().catch(() => {});
            }

            analyser.getFloatTimeDomainData(data);
            let sumSq = 0;
            for (let i = 0; i < data.length; i += 1) {
              sumSq += data[i] * data[i];
            }
            const rms = Math.sqrt(sumSq / data.length);
            setMicLevel(Math.min(1, rms * 18));
            const now = Date.now();

            // Only auto-stop on silence in Live (hands-free) mode; in normal mode user taps mic to send
            if (!continuousRef.current) {
              if (now - startedAt >= MAX_RECORDING_MS) {
                stopVad();
                try {
                  mediaRecorderRef.current.stop();
                } catch {
                  // ignore
                }
              }
              return;
            }

            if (now - startedAt <= CALIBRATION_MS) {
              baselineSum += rms;
              baselineCount += 1;
              ambientFloor = baselineSum / baselineCount;
              return;
            }

            const speechThreshold = Math.max(0.018, ambientFloor * 2.2);
            const silenceThreshold = Math.max(0.012, ambientFloor * 1.45);

            if (rms >= speechThreshold) {
              loudFrames += 1;
              if (loudFrames >= MIN_SPEECH_FRAMES) {
                speechDetected = true;
              }
              silenceStart = null;
            } else {
              loudFrames = 0;
              if (speechDetected && rms < silenceThreshold) {
                if (silenceStart === null) {
                  silenceStart = now;
                } else if (now - silenceStart >= SILENCE_DURATION_MS) {
                  stopVad();
                  try {
                    mediaRecorderRef.current.stop();
                  } catch {
                    // ignore
                  }
                  return;
                }
              }
            }

            if (
              (!speechDetected && now - startedAt >= NO_SPEECH_TIMEOUT_MS) ||
              now - startedAt >= MAX_RECORDING_MS
            ) {
              if (!speechDetected) {
                stoppedBySilenceTimeout = true;
              }
              stopVad();
              try {
                mediaRecorderRef.current.stop();
              } catch {
                // ignore
              }
            }
          }, 80);
        }
      } catch {
        // If Web Audio API is unavailable, manual stop still works
      }
    } catch {
      stopMediaTracks();
      setListening(false);
      setVoiceError(
        "Microphone permission was denied. Please allow mic access in your browser.",
      );
    }
  }, [language, stopMediaTracks, stopSpeaking]);

  const stopListening = useCallback(
    (sendRecording = false) => {
      manualStopRef.current = !sendRecording;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        stopVad();
        try {
          mediaRecorderRef.current.stop();
        } catch {
          stopMediaTracks();
          setListening(false);
        }
        return;
      }

      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      setInterimTranscript("");
    },
    [stopMediaTracks, stopVad],
  );

  const startListening = useCallback(() => {
    manualStopRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recorderMode) {
      void startRecorderListening();
      return;
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      if (supportsMediaRecorder()) {
        setRecorderMode(true);
        void startRecorderListening();
      } else {
        setVoiceError(
          "Voice dictation is not supported in this browser. You can type below instead.",
        );
      }
      return;
    }

    stopSpeaking();
    manualStopRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    setVoiceError(null);
    setInterimTranscript("");

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }

    const recognition = new Ctor();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalBuffer = "";
    let fellBackToRecorder = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res[0]?.transcript || "";
        if (res.isFinal) {
          finalBuffer += `${piece} `;
        } else {
          interim += piece;
        }
      }
      setInterimTranscript((finalBuffer + interim).trim());
    };

    recognition.onerror = (event) => {
      if (event.error === "network" && supportsMediaRecorder()) {
        // Brave / privacy browsers block Google's Web Speech endpoint -> auto-switch to MediaRecorder!
        fellBackToRecorder = true;
        setRecorderMode(true);
        setListening(false);
        void startRecorderListening();
        return;
      }
      if (event.error === "not-allowed") {
        setVoiceError(
          "Microphone permission was denied. Please allow mic access in your browser.",
        );
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setVoiceError(`Voice error: ${event.error}`);
      }
      setListening(false);
    };

    recognition.onend = () => {
      if (fellBackToRecorder) return;
      setListening(false);
      const text = finalBuffer.trim();
      setInterimTranscript("");
      if (text) {
        onFinalRef.current(text);
      } else if (continuousRef.current && !manualStopRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (continuousRef.current && !manualStopRef.current) {
            try {
              recognition.start();
            } catch {
              // ignore
            }
          }
        }, 200);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  }, [language, recorderMode, startRecorderListening, stopSpeaking]);

  const speakWithServerAudio = useCallback(
    async (cleanText: string) => {
      try {
        const apiBase =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081/api";
        const res = await fetch(`${apiBase}/assistant/tts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleanText.slice(0, 580), language }),
        });
        if (!res.ok) return;

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;

        const audio = new Audio(url);
        audioElRef.current = audio;

        audio.onplay = () => setSpeaking(true);
        audio.onended = () => {
          setSpeaking(false);
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
          }
          audioElRef.current = null;
          onSpeakEndRef.current?.();
        };
        audio.onerror = () => {
          setSpeaking(false);
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
          }
          audioElRef.current = null;
        };

        await audio.play();
      } catch {
        setSpeaking(false);
      }
    },
    [language],
  );

  const speak = useCallback(
    (text: string) => {
      if (typeof window === "undefined") {
        return;
      }
      const clean = text.trim();
      if (muted || !clean) {
        onSpeakEndRef.current?.();
        return;
      }

      stopSpeaking();

      const hasBrowserSynth = "speechSynthesis" in window;
      const voices = hasBrowserSynth ? window.speechSynthesis.getVoices() : [];

      // On Linux Brave/Chromium where no OS voices are installed, use server MP3 TTS directly!
      if (!hasBrowserSynth || voices.length === 0) {
        void speakWithServerAudio(clean);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = language;
      utterance.rate = 1.03;

      const langPrefix = language.split("-")[0].toLowerCase();
      const preferred =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(langPrefix) &&
            /google|natural|samantha|aria|jenny/i.test(v.name),
        ) || voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (preferred) {
        utterance.voice = preferred;
      }

      let started = false;
      utterance.onstart = () => {
        started = true;
        if (ttsWatchdogRef.current) {
          clearTimeout(ttsWatchdogRef.current);
          ttsWatchdogRef.current = null;
        }
        setSpeaking(true);
      };
      utterance.onend = () => {
        utteranceRef.current = null;
        setSpeaking(false);
        onSpeakEndRef.current?.();
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setSpeaking(false);
        if (!started) {
          void speakWithServerAudio(clean);
        }
      };

      utteranceRef.current = utterance;
      // Small delay after cancel() avoids Chromium silently dropping the next speak()
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 50);

      // Watchdog: if browser TTS silently stalls (common on Linux), fall back to server MP3 TTS
      ttsWatchdogRef.current = setTimeout(() => {
        if (!started) {
          window.speechSynthesis.cancel();
          utteranceRef.current = null;
          void speakWithServerAudio(clean);
        }
      }, 700);
    },
    [language, muted, stopSpeaking, speakWithServerAudio],
  );

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopMediaTracks();
      stopSpeaking();
    };
  }, [stopMediaTracks, stopSpeaking]);

  return {
    supported,
    recorderMode,
    listening,
    micLevel,
    transcribing,
    speaking,
    interimTranscript,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
