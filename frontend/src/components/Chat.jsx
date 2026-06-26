import { useState, useRef, useEffect, useCallback } from "react";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const API_KEY = import.meta.env.VITE_API_KEY || "lmb_lumio_demo";

function msgClass(m) {
  if (m.role !== "assistant") return m.role;
  if (m.source === "blocked") return "assistant message--blocked";
  if (m.source === "ai_miss") return "assistant message--miss";
  return "assistant";
}

export default function Chat({ onMessageSent, onApiResponse, pendingAnswer, onAnswerConsumed }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const handleTranscript = useCallback((text) => {
    setInput((prev) => prev ? `${prev} ${text}` : text);
  }, []);

  const { isListening, isSupported, toggle } = useSpeechRecognition(handleTranscript);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!pendingAnswer) return;
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: pendingAnswer.reply,
        source: pendingAnswer.source,
        suggestions: pendingAnswer.suggestions ?? [],
      },
    ]);
    setLoading(false);
    onAnswerConsumed?.();
  }, [pendingAnswer, onAnswerConsumed]);

  const send = async (directText) => {
    const question = typeof directText === "string" ? directText : input;
    if (!question.trim() || loading) return;

    const userMsg = { role: "user", content: question };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    onMessageSent?.(question);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": API_KEY },
        body: JSON.stringify({ message: question, messages: updatedMessages }),
      });

      const data = await res.json();
      onApiResponse?.(data, question);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Något gick fel, försök igen." },
      ]);
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h1>Lumios kundtjänstbot</h1>
        <p>Fråga mig om nummerflyttning, roaming, avsluta abonnemang, spärra SIM eller kontaktuppgifter.</p>
        <p className="chat-header-disclaimer">OBS: Lumio är ett fiktivt telekomföretag skapat i utbildningssyfte. Boten kan ha fel — informationen kontrolleras och uppdateras regelbundet.</p>
      </div>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className="message-group">
            <div className={`message ${msgClass(m)}`}>
              {m.content}
            </div>
            {m.suggestions?.length > 0 && (
              <div className="suggestions">
                {m.suggestions.map((s, j) => (
                  <button key={j} className="suggestion-btn" onClick={() => send(s)} disabled={loading}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <span className="typing-indicator">
              <span /><span /><span />
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Skriv din fråga här..."
          disabled={loading}
        />
        {isSupported && (
          <button
            className={`mic-button${isListening ? " mic-button--active" : ""}`}
            onClick={toggle}
            disabled={loading}
            title={isListening ? "Stoppa inspelning" : "Tala din fråga"}
          >
            🎤
          </button>
        )}
        <button onClick={send} disabled={loading}>Skicka</button>
      </div>
    </div>
  );
}
