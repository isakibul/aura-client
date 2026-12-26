"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircleIcon,
  MicIcon,
  SendIcon,
  SparklesIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
} from "@/components/icons";
import { Badge, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useVoiceSpeech } from "@/hooks/use-voice-speech";
import { useAssistantStore } from "@/store/assistant-store";

const QUICK_COMMANDS = [
  "What's on sale?",
  "Keyboards under $150",
  "Open my bag",
  "Checkout my bag",
];

export function VoiceAssistant() {
  const router = useRouter();
  const {
    open,
    thinking,
    language,
    muted,
    handsFree,
    messages,
    pendingCheckout,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    setLanguage,
    toggleMuted,
    toggleHandsFree,
    cancelPendingCheckout,
    sendMessage,
  } = useAssistantStore();

  const [input, setInput] = useState("");
  const [showBubble, setShowBubble] = useState(true);
  const startListeningRef = useRef<() => void>(() => {});
  const speakRef = useRef<(t: string) => void>(() => {});
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleDispatch = useCallback(
    async (text: string, opts?: { confirmOrder?: boolean }) => {
      setShowBubble(true);
      const res = await sendMessage(text, opts);
      if (!res) return;
      if (res.navigateTo) {
        router.push(res.navigateTo);
      }
      if (res.speechText) {
        speakRef.current(res.speechText);
      }
    },
    [sendMessage, router],
  );

  const {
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
  } = useVoiceSpeech({
    language,
    muted,
    continuous: open && handsFree,
    onFinalTranscript: (transcript) => {
      if (/^(stop listening|pause mic|bye|goodbye|close voice)\b/i.test(transcript.trim())) {
        stopListening();
        stopSpeaking();
        return;
      }
      void handleDispatch(transcript);
    },
    onSpeakEnd: () => {
      if (
        useAssistantStore.getState().handsFree &&
        useAssistantStore.getState().open
      ) {
        startListeningRef.current();
      }
    },
  });

  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Global keyboard shortcut (Ctrl/Cmd + Shift + V) and Escape to minimize
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        toggleDrawer();
      } else if (e.key === "Escape" && open) {
        stopListening();
        stopSpeaking();
        closeDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, toggleDrawer, closeDrawer, stopListening, stopSpeaking]);

  // Auto-hide reply bubble 5s after agent finishes speaking so the screen stays clear
  useEffect(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    const lastMsg = [...messages].reverse().find((m) => m.role === "assistant");
    const shouldStayOpen =
      !showBubble ||
      listening ||
      transcribing ||
      thinking ||
      speaking ||
      Boolean(voiceError) ||
      Boolean(pendingCheckout) ||
      Boolean(lastMsg?.requiresAuth) ||
      messages.length <= 1;

    if (shouldStayOpen) return;

    hideTimerRef.current = setTimeout(() => {
      setShowBubble(false);
    }, 5000);

    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [
    showBubble,
    listening,
    transcribing,
    thinking,
    speaking,
    voiceError,
    pendingCheckout,
    messages,
  ]);

  const handleMinimize = () => {
    stopListening();
    stopSpeaking();
    closeDrawer();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || thinking) return;
    setInput("");
    stopSpeaking();
    void handleDispatch(trimmed);
  };

  const lastAssistantMsg = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const lastUserMsg = [...messages]
    .reverse()
    .find((m) => m.role === "user");
  const isInitialState = messages.length <= 1;

  // Compact Floating Launcher (when minimized) — 1 click opens & starts live listening
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          openDrawer();
          setShowBubble(true);
          if (supported) {
            startListening();
          }
        }}
        aria-label="Open Velocity Voice Navigator"
        className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 rounded-full bg-accent px-4 py-3 text-sm font-semibold capitalize text-accent-fg shadow-xl shadow-accent/30 ring-1 ring-white/15 hover:bg-accent-hover hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer print:hidden"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
          <MicIcon className="h-3.5 w-3.5" />
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-sky-300 animate-ping opacity-75" />
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-sky-300" />
        </span>
        <span className="hidden sm:inline">Voice Shop</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col items-end w-[calc(100vw-2.5rem)] max-w-[340px] print:hidden">
      <div className="pointer-events-auto w-full space-y-2">
        {/* Floating Checkout Confirmation Card (only when awaiting confirmation) */}
        {pendingCheckout && (
          <div className="rounded-2xl border border-brand/35 bg-surface-solid/95 backdrop-blur-xl p-4 shadow-2xl space-y-3 animate-fade-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SparklesIcon className="h-4 w-4 text-accent-text" />
                <span className="text-xs font-semibold text-text">
                  Confirm Voice Order
                </span>
              </div>
              <Badge tone="accent">Cash on Delivery</Badge>
            </div>
            <div className="space-y-1 text-xs text-text-muted border-y border-border py-2 max-h-28 overflow-y-auto">
              {pendingCheckout.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex justify-between gap-2"
                >
                  <span className="truncate">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-mono text-text shrink-0">
                    ${item.total.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-text-muted truncate max-w-[65%]">
                <strong className="text-text">To:</strong>{" "}
                {pendingCheckout.shippingAddress}
              </div>
              <div className="font-mono text-sm font-bold text-text">
                ${pendingCheckout.grandTotal.toFixed(2)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={thinking}
                onClick={() =>
                  void handleDispatch("Confirm order", { confirmOrder: true })
                }
                className={`${btnPrimaryCls} flex-1 text-xs py-2`}
              >
                Confirm & Place Order
              </button>
              <button
                type="button"
                disabled={thinking}
                onClick={cancelPendingCheckout}
                className={`${btnSecondaryCls} text-xs py-2`}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Compact Floating Status / AI Reply Pill */}
        {showBubble && (lastAssistantMsg || listening || transcribing || thinking || voiceError) && (
          <div className="rounded-2xl border border-border bg-surface-solid/95 backdrop-blur-xl px-4 py-3 shadow-xl space-y-2 animate-fade-up">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                {lastUserMsg && !listening && !isInitialState && (
                  <div className="text-[11px] text-text-subtle truncate">
                    You: “{lastUserMsg.content}”
                  </div>
                )}

                {listening ? (
                  <div className="flex items-center gap-2 text-xs font-medium text-accent-text">
                    <span className="inline-flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                      {[0.6, 1, 0.75].map((mult, idx) => (
                        <span
                          key={idx}
                          className="w-0.5 rounded-full bg-rose-500 transition-all duration-75"
                          style={{
                            height: `${Math.max(3, Math.round(micLevel * 14 * mult))}px`,
                          }}
                        />
                      ))}
                    </span>
                    <span className="truncate">
                      {interimTranscript ||
                        (recorderMode
                          ? handsFree
                            ? "Live listening... pause or tap mic"
                            : "Listening... tap red mic to send"
                          : "Listening... speak your command.")}
                    </span>
                  </div>
                ) : transcribing ? (
                  <div className="text-xs text-text-muted">
                    Transcribing your voice...
                  </div>
                ) : thinking ? (
                  <div className="flex items-center gap-1.5 text-xs text-text-muted">
                    <span>Navigating & checking catalog</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce"
                      style={{ animationDelay: "120ms" }}
                    />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce"
                      style={{ animationDelay: "240ms" }}
                    />
                  </div>
                ) : lastAssistantMsg ? (
                  <p className="text-xs leading-relaxed text-text">
                    {lastAssistantMsg.content}
                  </p>
                ) : null}

                {voiceError && (
                  <p className="text-[11px] text-rose-500">{voiceError}</p>
                )}

                {lastAssistantMsg?.requiresAuth && (
                  <div className="pt-1">
                    <Link
                      href="/login"
                      className={`${btnPrimaryCls} text-xs py-1 px-3`}
                    >
                      Sign In To Continue
                    </Link>
                  </div>
                )}

                {lastAssistantMsg?.orderCreated && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Order #
                      {lastAssistantMsg.orderCreated.id.slice(0, 8).toUpperCase()}{" "}
                      confirmed!
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {speaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="rounded-md px-2 py-0.5 text-[11px] font-medium text-accent-text hover:bg-surface-hover cursor-pointer"
                  >
                    Stop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowBubble(false)}
                  aria-label="Hide reply"
                  className="rounded-md p-1 text-text-subtle hover:bg-surface-hover hover:text-text cursor-pointer"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {isInitialState && !listening && !thinking && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => void handleDispatch(cmd)}
                    className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Main Floating Bottom-Right Compact Voice Pill */}
        <form
          onSubmit={handleFormSubmit}
          className="flex items-center gap-1.5 rounded-full border border-border-strong bg-surface-solid/95 backdrop-blur-xl px-2 py-1.5 shadow-2xl ring-1 ring-brand/15"
        >
          <button
            type="button"
            disabled={!supported || thinking || transcribing}
            onClick={() => {
              setShowBubble(true);
              if (listening) stopListening(true);
              else startListening();
            }}
            aria-label={listening ? "Stop listening" : "Start speaking"}
            title={
              !supported
                ? "Voice dictation not supported in this browser"
                : listening
                  ? recorderMode
                    ? "Tap to send recording"
                    : "Stop listening"
                  : "Tap to speak"
            }
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer disabled:opacity-40 ${
              listening
                ? "bg-rose-600 text-white ring-4 ring-rose-500/25 animate-pulse"
                : speaking
                  ? "bg-accent text-accent-fg ring-4 ring-brand/25"
                  : "bg-accent text-accent-fg hover:bg-accent-hover shadow-sm"
            }`}
          >
            <MicIcon className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={input}
            onFocus={() => setShowBubble(true)}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? recorderMode
                  ? "Listening..."
                  : "Listening..."
                : transcribing
                  ? "Transcribing..."
                  : "Speak or type..."
            }
            className="flex-1 min-w-0 bg-transparent px-1 py-1 text-xs text-text placeholder:text-text-subtle focus:outline-none"
          />

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={toggleHandsFree}
              title="Toggle continuous always-listening voice mode"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                handsFree
                  ? "bg-accent text-accent-fg"
                  : "border border-border text-text-muted hover:bg-surface-hover hover:text-text"
              }`}
            >
              {handsFree && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
              Live
            </button>
            <button
              type="button"
              onClick={() =>
                setLanguage(language === "en-US" ? "bn-BD" : "en-US")
              }
              title="Switch voice language (EN / BN)"
              className="rounded-full border border-border px-1.5 py-1 font-mono text-[10px] font-semibold text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
            >
              {language === "en-US" ? "EN" : "BN"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!muted) stopSpeaking();
                toggleMuted();
              }}
              aria-label={muted ? "Unmute voice replies" : "Mute voice replies"}
              title={muted ? "Unmute voice" : "Mute voice"}
              className="rounded-full p-1 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeXIcon className="h-3.5 w-3.5" />
              ) : (
                <Volume2Icon className="h-3.5 w-3.5" />
              )}
            </button>
            {input.trim() && (
              <button
                type="submit"
                disabled={thinking}
                aria-label="Send command"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-fg hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <SendIcon className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleMinimize}
              aria-label="Minimize voice dock"
              title="Minimize (Esc)"
              className="rounded-full p-1 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
