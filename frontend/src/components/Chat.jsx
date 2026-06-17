import { useState, useRef, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Chat({ onMetadata }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", content: input };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    const question = input;
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, messages: updatedMessages }),
      });

      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      onMetadata?.({
        question,
        fromCache: data.fromCache,
        latencyMs: data.latencyMs,
        tokensIn: data.tokensIn,
        tokensOut: data.tokensOut,
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Något gick fel, försök igen." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h1>Hur kan jag stå till tjänst?</h1>
        <p>Fråga mig om nummerportering, roaming, avsluta abonnemang, spärra SIM eller kontaktuppgifter.</p>
      </div>

      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            {m.content}
          </div>
        ))}
        {loading && <div className="message assistant loading">...</div>}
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
        <button onClick={send} disabled={loading}>
          Skicka
        </button>
      </div>
    </div>
  );
}
