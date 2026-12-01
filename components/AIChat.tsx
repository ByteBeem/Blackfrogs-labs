
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  MessageCircle,
  X,
  Send,
  
  Bot,
  LoaderCircle,
  ArrowUpRight,
  Minus,
} from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

const suggestions = [
  "What does Black Frog Labs offer?",
  "Can you help me find a product?",
  "How can I track my order?",
];

export default function AiChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hey there! I'm Knox, your Black Frog Labs assistant. 👋 How can I help you today?",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  const sendMessage = async (text?: string) => {
    const message = (text ?? input).trim();

    if (!message || isLoading) return;

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: message },
    ];

    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/v1/assistant/chat`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message,
            history: updatedMessages.slice(-12),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Assistant request failed");
      }

      const data = await response.json();

      if (!data.reply || typeof data.reply !== "string") {
        throw new Error("Invalid assistant response");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.reply },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating launcher */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open Knox AI assistant"
          className="fixed bottom-6 right-6 z-[100] group flex items-center gap-3 bg-black text-white pl-4 pr-5 py-3.5 rounded-full shadow-2xl hover:bg-gray-800 hover:-translate-y-1 transition-all duration-300"
        >
          <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/10">
            <MessageCircle size={19} />
            </span>

          
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Knox AI assistant"
          aria-modal="false"
          className="fixed z-[100] bottom-6 right-6 w-[420px] max-w-[calc(100vw-32px)] h-[min(650px,calc(100dvh-48px))] bg-white border border-gray-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300 max-sm:bottom-0 max-sm:right-0 max-sm:w-full max-sm:max-w-full max-sm:h-[100dvh] max-sm:rounded-none"
        >
          {/* Header */}
          <div className="bg-black text-white px-5 py-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                <MessageCircle size={21} />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-base">Knox</h2>
                </div>

              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Minimize chat"
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <Minus size={19} />
              </button>

              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <X size={19} />
              </button>
            </div>
          </div>

          {/* Intro strip */}
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 shrink-0">
            <p className="text-[11px] text-gray-500 text-center">
              Welcome to Black Frog Labs. Ask Knox anything.
            </p>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5 bg-white">
            <div className="flex justify-center">
              <span className="text-[10px] text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
                Today
              </span>
            </div>

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-end gap-2 ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="w-7 h-7 shrink-0 rounded-full bg-black flex items-center justify-center text-white">
                    <Bot size={15} />
                  </div>
                )}

                <div
                  className={`max-w-[82%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    message.role === "user"
                      ? "bg-black text-white rounded-2xl rounded-br-sm"
                      : "bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 shrink-0 rounded-full bg-black flex items-center justify-center text-white">
                  <Bot size={15} />
                </div>

                <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                  <span className="text-xs text-gray-500">
                    Knox is thinking
                  </span>
                  <LoaderCircle
                    size={14}
                    className="animate-spin text-gray-500"
                  />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length === 1 && (
            <div className="px-4 pb-3 bg-white shrink-0">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                Suggested questions
              </p>

              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => sendMessage(suggestion)}
                    disabled={isLoading}
                    className="text-xs text-gray-600 border border-gray-200 rounded-full px-3 py-2 hover:border-black hover:text-black transition-colors disabled:opacity-50"
                  >
                    {suggestion}
                    <ArrowUpRight size={11} className="inline ml-1" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-gray-100 bg-white shrink-0"
          >
            <div className="flex items-end gap-2 border border-gray-200 rounded-2xl p-2 focus-within:border-black transition-colors">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask knox anything..."
                rows={1}
                disabled={isLoading}
                aria-label="Message Knox"
                className="flex-1 resize-none outline-none text-sm px-2 py-2 max-h-24 bg-transparent text-gray-900 placeholder:text-gray-400 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="w-10 h-10 shrink-0 rounded-xl bg-black text-white flex items-center justify-center hover:bg-gray-800 transition-colors disabled:bg-gray-200 disabled:text-gray-400"
              >
                <Send size={17} />
              </button>
            </div>

          </form>
        </section>
      )}
    </>
  );
}
