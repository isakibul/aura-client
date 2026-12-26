"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircleIcon,
  SendIcon,
  SparklesIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons";
import { Badge, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useAssistantStore } from "@/store/assistant-store";

const QUICK_COMMANDS = [
  "What's on sale?",
  "Keyboards under $150",
  "Open my bag",
  "Checkout my bag",
];

export function AiAssistant() {
  const router = useRouter();
  const {
    open,
    thinking,
    messages,
    pendingCheckout,
    openDock,
    closeDock,
    toggleDock,
    cancelPendingCheckout,
    clearChat,
    sendMessage,
  } = useAssistantStore();

  const [input, setInput] = useState("");
  const [showBubble, setShowBubble] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDispatch = useCallback(
    async (text: string, opts?: { confirmOrder?: boolean }) => {
      setShowBubble(true);
      const res = await sendMessage(text, opts);
      if (!res) return;
      if (res.navigateTo) {
        router.push(res.navigateTo);
      }
    },
    [sendMessage, router],
  );

  // Global shortcut (Ctrl/Cmd + Shift + K) and Escape to minimize
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleDock();
      } else if (e.key === "Escape" && open) {
        closeDock();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, toggleDock, closeDock]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || thinking) return;
    setInput("");
    void handleDispatch(trimmed);
  };

  const lastAssistantMsg = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const lastUserMsg = [...messages]
    .reverse()
    .find((m) => m.role === "user");
  const isInitialState = messages.length <= 1;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          openDock();
          setShowBubble(true);
        }}
        aria-label="Open Velocity AI Assistant"
        className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold capitalize text-accent-fg shadow-xl shadow-accent/30 ring-1 ring-white/15 hover:bg-accent-hover hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer print:hidden"
      >
        <SparklesIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Velocity AI</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col items-end w-[calc(100vw-2.5rem)] max-w-[360px] print:hidden">
      <div className="pointer-events-auto w-full space-y-2">
        {/* Floating Checkout Confirmation Card */}
        {pendingCheckout && (
          <div className="rounded-2xl border border-brand/35 bg-surface-solid/95 backdrop-blur-xl p-4 shadow-2xl space-y-3 animate-fade-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SparklesIcon className="h-4 w-4 text-accent-text" />
                <span className="text-xs font-semibold text-text">
                  Confirm Order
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

        {/* Compact Floating Reply Bubble */}
        {showBubble && (lastAssistantMsg || thinking) && (
          <div className="rounded-2xl border border-border bg-surface-solid/95 backdrop-blur-xl px-4 py-3 shadow-xl space-y-2 animate-fade-up">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                {lastUserMsg && !isInitialState && (
                  <div className="text-[11px] text-text-subtle truncate">
                    You: “{lastUserMsg.content}”
                  </div>
                )}

                {thinking ? (
                  <div className="flex items-center gap-1.5 text-xs text-text-muted">
                    <span>Checking catalog</span>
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

              <div className="flex items-center gap-0.5 shrink-0">
                {!isInitialState && (
                  <button
                    type="button"
                    onClick={clearChat}
                    aria-label="Clear chat"
                    title="Clear chat"
                    className="rounded-md p-1 text-text-subtle hover:bg-surface-hover hover:text-text cursor-pointer"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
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

            {isInitialState && !thinking && (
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

        {/* Main Floating Bottom-Right Text Input Pill */}
        <form
          onSubmit={handleFormSubmit}
          className="flex items-center gap-2 rounded-full border border-border-strong bg-surface-solid/95 backdrop-blur-xl px-2.5 py-1.5 shadow-2xl ring-1 ring-brand/15"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg">
            <SparklesIcon className="h-4 w-4" />
          </span>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onFocus={() => setShowBubble(true)}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Velocity AI to search, add, or order..."
            className="flex-1 min-w-0 bg-transparent px-1 py-1 text-xs text-text placeholder:text-text-subtle focus:outline-none"
          />

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-fg hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer"
            >
              <SendIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={closeDock}
              aria-label="Close Velocity AI"
              title="Close (Esc)"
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
