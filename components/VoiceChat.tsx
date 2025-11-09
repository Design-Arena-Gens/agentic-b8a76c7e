"use client";

import { useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

function speak(text: string) {
  if (typeof window === "undefined") return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 1.05;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function useSpeechRecognition() {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SR: typeof window & { webkitSpeechRecognition?: any } = window as any;
    const Ctor = SR.SpeechRecognition || SR.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Speech recognition not supported in this browser.");
      return;
    }
    const recognition: SpeechRecognition = new Ctor();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
    };
  }, []);

  const start = (onText: (text: string, isFinal: boolean) => void) => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    setError(null);
    setListening(true);
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[event.results.length - 1];
      const transcript = result[0]?.transcript ?? "";
      onText(transcript, result.isFinal);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (e: any) => {
      setError(e?.error || "speech-error");
      setListening(false);
    };
    recognition.start();
  };

  const stop = () => recognitionRef.current?.stop();

  return { listening, start, stop, error };
}

export default function VoiceChat() {
  const [messages, setMessages] = useState<Message[]>([{
    role: "assistant",
    content: "Hello! I can help with your daily tasks and catalog listings for Amazon, Flipkart, Meesho, and Myntra. Ask me anything or upload your sheets on the Catalog Assistant page.",
  }]);
  const [input, setInput] = useState("");
  const [pendingText, setPendingText] = useState("");
  const [loading, setLoading] = useState(false);
  const { listening, start, stop, error } = useSpeechRecognition();

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nextMessages: Message[] = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();
      const reply: string = data.reply ?? "I couldn't process that.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      speak(reply);
    } catch (e) {
      const err = "Network error. Please try again.";
      setMessages((prev) => [...prev, { role: "assistant", content: err }]);
    } finally {
      setLoading(false);
    }
  };

  const onMic = () => {
    if (listening) { stop(); return; }
    setPendingText("");
    start((text, isFinal) => {
      setPendingText(text);
      if (isFinal) {
        send(text);
      }
    });
  };

  return (
    <section className="card" style={{ display: "grid", gap: 12 }}>
      <div className="row wrap">
        <button className="btn" onClick={onMic} aria-pressed={listening}>
          {listening ? "Stop" : "Speak"}
        </button>
        <button className="btn secondary" onClick={() => speak("Hello, how can I help you today?")}>Test Voice</button>
      </div>
      {error && <div className="badge">{error}</div>}
      {pendingText && <div><strong>Heard:</strong> {pendingText}</div>}
      <div style={{ maxHeight: 320, overflow: "auto", border: "1px solid #eee", borderRadius: 8, padding: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ margin: "8px 0" }}>
            <strong>{m.role === "user" ? "You" : "Assistant"}:</strong> {m.content}
          </div>
        ))}
      </div>
      <div className="row">
        <input className="input" value={input} placeholder="Type your message..." onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(input); }} />
        <button className="btn" disabled={loading} onClick={() => send(input)}>{loading ? "Thinking..." : "Send"}</button>
      </div>
    </section>
  );
}
