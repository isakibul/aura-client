"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircleIcon,
  MicIcon,
  SendIcon,
  ShoppingBagIcon,
  SparklesIcon,
  TrashIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
} from "@/components/icons";
import { Badge, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useVoiceSpeech } from "@/hooks/use-voice-speech";
import { ApiError } from "@/lib/api";
import { showToast } from "@/lib/toast";
import {
  type AssistantProductCard,
  useAssistantStore,
} from "@/store/assistant-store";
import { useCartStore } from "@/store/cart-store";

const STARTER_PROMPTS = [
  "What's on sale?",
  "Show keyboards under $150",
  "Show desk lamps",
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
    mode,
    messages,
    pendingCheckout,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    setLanguage,
    toggleMuted,
    toggleHandsFree,
    cancelPendingCheckout,
    clearChat,
    sendMessage,
  } = useAssistantStore();

  const { addToCart, isInCart } = useCartStore();
  const [input, setInput] = useState("");
  const [addingId, setAddingId] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const startListeningRef = useRef<() => void>(() => {});

  const handleDispatch = useCallback(
    async (text: string, opts?: { confirmOrder?: boolean }) => {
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
    onFinalTranscript: (transcript) => {
      void handleDispatch(transcript);
    },
    onSpeakEnd: () => {
      if (useAssistantStore.getState().handsFree && useAssistantStore.getState().open) {
        startListeningRef.current();
      }
    },
  });

  const speakRef = useRef(speak);
  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Global keyboard shortcut (Ctrl/Cmd + Shift + V) and Escape to close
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

  // Lock background scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Auto-scroll conversation feed
  useEffect(() => {
    if (!open || !feedRef.current) return;
    feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [open, messages, thinking, interimTranscript]);

  const handleClose = () => {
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

  const handleQuickAdd = async (product: AssistantProductCard) => {
    if (!product.inventoryId || isInCart(product.id)) return;
    setAddingId(product.id);
    try {
      await addToCart(product.id, product.inventoryId, 1);
      showToast(`Added ${product.name} to bag`, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not add to bag",
        "error",
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <>
      {/* Floating Voice AI Launcher */}
      {!open && (
        <button
          type="button"
          onClick={openDrawer}
          aria-label="Open Velocity AI Voice Shopper"
          className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 rounded-full bg-accent px-4 py-3 text-sm font-semibold capitalize text-accent-fg shadow-xl shadow-accent/30 ring-1 ring-white/15 hover:bg-accent-hover hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer print:hidden"
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
            <MicIcon className="h-3.5 w-3.5" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-sky-300 animate-ping opacity-75" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-sky-300" />
          </span>
          <span className="hidden sm:inline">Velocity AI</span>
        </button>
      )}

      {/* Slide-Over Voice Agent Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={handleClose}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Velocity AI Voice Shopper"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-border bg-surface-solid shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg shadow-sm ${
                    listening || speaking ? "ring-4 ring-brand/25 animate-pulse" : ""
                  }`}
                >
                  <SparklesIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-semibold text-text truncate">
                      Velocity AI
                    </h2>
                    {mode && (
                      <Badge tone={mode === "ai" ? "accent" : "neutral"}>
                        {mode === "ai" ? "Gemini" : "Smart"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-text-subtle">
                    {listening
                      ? recorderMode
                        ? "Recording... tap mic to send"
                        : "Listening... speak now"
                      : transcribing
                        ? "Transcribing voice..."
                        : thinking
                          ? "Checking catalog..."
                          : speaking
                            ? "Speaking..."
                            : "Voice & personal shopper"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLanguage(language === "en-US" ? "bn-BD" : "en-US")
                  }
                  title="Switch speech language"
                  className="rounded-lg border border-border px-2 py-1 font-mono text-[11px] font-semibold text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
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
                  className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeXIcon className="h-4 w-4" />
                  ) : (
                    <Volume2Icon className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopListening();
                    stopSpeaking();
                    clearChat();
                  }}
                  aria-label="Clear conversation"
                  title="Clear chat"
                  className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close Velocity AI"
                  className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Hands-free bar */}
            <div className="flex items-center justify-between border-b border-border bg-surface-muted/40 px-4 py-2 text-[11px]">
              <label className="flex items-center gap-2 text-text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={handsFree}
                  onChange={toggleHandsFree}
                  className="h-3.5 w-3.5 rounded accent-accent cursor-pointer"
                />
                <span>Hands-free conversation (auto-listen after reply)</span>
              </label>
              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="font-medium text-accent-text hover:underline cursor-pointer"
                >
                  Stop
                </button>
              )}
            </div>

            {/* Conversation Feed */}
            <div
              ref={feedRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2.5 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-accent text-accent-fg rounded-br-sm"
                        : "border border-border bg-surface text-text rounded-bl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Sign In Prompt if Guest Tries Checkout */}
                  {msg.requiresAuth && (
                    <Link
                      href="/login"
                      onClick={handleClose}
                      className={`${btnPrimaryCls} text-xs py-1.5 px-3.5`}
                    >
                      Sign In To Continue
                    </Link>
                  )}

                  {/* Interactive Product Cards */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="w-full space-y-2">
                      {msg.products.slice(0, 4).map((p) => {
                        const inBag = isInCart(p.id);
                        const outOfStock = p.stock <= 0 || !p.inventoryId;
                        const href = `/products/${p.slug || p.id}`;
                        return (
                          <div
                            key={p.id}
                            className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5 shadow-2xs"
                          >
                            <Link
                              href={href}
                              onClick={handleClose}
                              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted"
                            >
                              {p.imageUrl ? (
                                <Image
                                  src={p.imageUrl}
                                  alt={p.name}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center font-mono text-[10px] text-text-subtle">
                                  {p.sku}
                                </div>
                              )}
                            </Link>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={href}
                                onClick={handleClose}
                                className="block truncate text-xs font-semibold text-text hover:text-accent-text"
                              >
                                {p.name}
                              </Link>
                              <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
                                <span className="font-bold text-text">
                                  ${p.price.toFixed(2)}
                                </span>
                                {p.compareAtPrice && p.compareAtPrice > p.price && (
                                  <span className="text-[10px] text-text-subtle line-through">
                                    ${p.compareAtPrice.toFixed(2)}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-text-subtle">
                                {outOfStock ? "Out of stock" : `${p.stock} in stock`}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={inBag || outOfStock || addingId === p.id}
                              onClick={() => void handleQuickAdd(p)}
                              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                                inBag
                                  ? "border-brand/30 bg-accent-soft text-accent-text cursor-default"
                                  : "border-border bg-surface-muted text-text hover:bg-accent hover:text-accent-fg hover:border-accent disabled:opacity-45 cursor-pointer"
                              }`}
                            >
                              <ShoppingBagIcon className="h-3 w-3" />
                              {inBag ? "In Bag" : addingId === p.id ? "..." : "Add"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Checkout Confirmation Card */}
                  {msg.checkoutPreview && (
                    <div className="w-full rounded-2xl border border-brand/30 bg-surface p-4 space-y-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-text">
                          Confirm Order
                        </span>
                        <Badge tone="accent">Cash on Delivery</Badge>
                      </div>
                      <div className="space-y-1 text-xs text-text-muted border-y border-border py-2.5">
                        {msg.checkoutPreview.items.map((item) => (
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
                      <div className="space-y-1 text-[11px] text-text-muted">
                        <div>
                          <strong className="text-text">Deliver to:</strong>{" "}
                          {msg.checkoutPreview.shippingName} ·{" "}
                          {msg.checkoutPreview.shippingAddress}
                        </div>
                        {msg.checkoutPreview.discount > 0 && (
                          <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                            <span>Promo ({msg.checkoutPreview.couponCode})</span>
                            <span className="font-mono">
                              -${msg.checkoutPreview.discount.toFixed(2)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>Shipping</span>
                          <span className="font-mono">
                            {msg.checkoutPreview.shippingFee === 0
                              ? "FREE"
                              : `$${msg.checkoutPreview.shippingFee.toFixed(2)}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-text pt-1">
                          <span>Total</span>
                          <span className="font-mono">
                            ${msg.checkoutPreview.grandTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {pendingCheckout && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={thinking}
                            onClick={() =>
                              void handleDispatch("Confirm order", {
                                confirmOrder: true,
                              })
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
                      )}
                    </div>
                  )}

                  {/* Order Placed Success Card */}
                  {msg.orderCreated && (
                    <div className="w-full rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2.5">
                      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                        <CheckCircleIcon className="h-4 w-4 shrink-0" />
                        <span className="text-xs font-semibold">
                          Order Confirmed (#
                          {msg.orderCreated.id.slice(0, 8).toUpperCase()})
                        </span>
                      </div>
                      <div className="text-xs text-text-muted">
                        {msg.orderCreated.itemCount} item
                        {msg.orderCreated.itemCount === 1 ? "" : "s"} · Total{" "}
                        <span className="font-mono font-semibold text-text">
                          ${msg.orderCreated.grandTotal.toFixed(2)}
                        </span>
                      </div>
                      <Link
                        href={`/orders/${msg.orderCreated.id}?confirmed=1`}
                        onClick={handleClose}
                        className={`${btnPrimaryCls} w-full text-xs py-2`}
                      >
                        View Order Details
                      </Link>
                    </div>
                  )}
                </div>
              ))}

              {/* Starter Suggestions */}
              {messages.length <= 1 && !thinking && (
                <div className="pt-2 space-y-2">
                  <div className="text-[11px] font-medium text-text-subtle">
                    Try saying or tapping:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void handleDispatch(prompt)}
                        className="rounded-full border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-text-muted hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Interim Transcript */}
              {listening && (
                <div className="flex justify-end">
                  <div className="max-w-[88%] rounded-2xl rounded-br-sm border border-brand/30 bg-accent-soft px-3.5 py-2 text-xs text-accent-text">
                    {interimTranscript ||
                      (recorderMode
                        ? "Recording audio... tap the red mic button to send."
                        : "Listening...")}
                  </div>
                </div>
              )}

              {/* Thinking / Transcribing Indicator */}
              {(thinking || transcribing) && (
                <div className="flex items-center gap-1.5 px-2 py-1 text-xs text-text-subtle">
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
              )}
            </div>

            {/* Footer Composer + Mic Button */}
            <div className="border-t border-border bg-surface-solid p-3.5 space-y-2.5">
              {voiceError && (
                <p className="text-[11px] text-rose-500">{voiceError}</p>
              )}
              <form
                onSubmit={handleFormSubmit}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  disabled={!supported || thinking || transcribing}
                  onClick={() => {
                    if (listening) stopListening();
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
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer disabled:opacity-40 ${
                    listening
                      ? "bg-rose-600 text-white ring-4 ring-rose-500/25 animate-pulse"
                      : "bg-accent text-accent-fg hover:bg-accent-hover shadow-sm"
                  }`}
                >
                  <MicIcon className="h-4 w-4" />
                </button>

                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    listening
                      ? recorderMode
                        ? "Recording... tap red mic to send"
                        : "Listening to your voice..."
                      : transcribing
                        ? "Transcribing your voice..."
                        : "Speak or type what you need..."
                  }
                  className="flex-1 rounded-none border-0 border-b border-border-strong bg-transparent px-1 py-2 text-xs text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || thinking}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text hover:bg-accent hover:text-accent-fg hover:border-accent disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <SendIcon className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
