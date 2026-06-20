import { useState, useRef, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function Chat({ onMessageSent, onApiResponse, pendingAnswer, onAnswerConsumed }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Visa chattsvaret när demo-runnern är klar
  useEffect(() => {
    if (!pendingAnswer) return;
    setMessages((prev) => [...prev, { role: "assistant", content: pendingAnswer.reply }]);
    setLoading(false);
    onAnswerConsumed?.();
  }, [pendingAnswer, onAnswerConsumed]);

  const send = async () => {
    if (!input.trim() || loading) return;

    const question = input;
    const userMsg = { role: "user", content: question };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    onMessageSent?.(question);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        <button onClick={send} disabled={loading}>Skicka</button>
      </div>
    </div>
  );
}
