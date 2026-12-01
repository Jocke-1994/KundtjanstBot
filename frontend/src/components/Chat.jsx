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

export default function Chat({ onMessageSent, onApiResponse, pendingAnswer, onAnswerConsumed, companyId, companyName, hasEscalation }) {
  // Hostad chattsida (publikt läge): identifieras via companyId i URL:en istället för X-Api-Key
  const chatUrl = companyId ? `${API_URL}/api/public/${companyId}/chat` : `${API_URL}/api/chat`;
  const feedbackUrl = companyId ? `${API_URL}/api/public/${companyId}/feedback` : `${API_URL}/api/feedback`;
  const escalationUrl = companyId ? `${API_URL}/api/public/${companyId}/escalation` : `${API_URL}/api/escalation`;
  const authHeaders = companyId ? {} : { "X-Api-Key": API_KEY };
  const displayName = companyName || "Lumio";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedbackStates, setFeedbackStates] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [escalationState, setEscalationState] = useState(null); // null | "form" | "sending" | { ticketNumber } | { error }
  const [escalationEmail, setEscalationEmail] = useState("");
  const bottomRef = useRef(null);
  const headerRef = useRef(null);

  const handleTranscript = useCallback((text) => {
    setInput((prev) => prev ? `${prev} ${text}` : text);
  }, [setInput]);

  const { isListening, isSupported, toggle } = useSpeechRecognition(handleTranscript);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Nytt svar från föräldern läggs till direkt under rendering (Reacts
  // mönster för state som ska följa en prop), inte i en effekt.
  const [handledAnswer, setHandledAnswer] = useState(null);
  if (pendingAnswer && pendingAnswer !== handledAnswer) {
    setHandledAnswer(pendingAnswer);
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: pendingAnswer.reply,
        source: pendingAnswer.source,
        suggestions: pendingAnswer.suggestions ?? [],
        logId: pendingAnswer.conversationLogId,
        lowConfidence: pendingAnswer.lowConfidence,
      },
    ]);
    setLoading(false);
  }

  useEffect(() => {
    if (pendingAnswer) onAnswerConsumed?.();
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
      const res = await fetch(chatUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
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

  async function sendFeedback(logId, isPositive, comment, msgIndex) {
    try {
      await fetch(feedbackUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ conversationLogId: logId, isPositive, comment: comment ?? null }),
      });
    } catch {
      // Feedback är frivillig. Ett fel ska inte störa användaren.
    }
    setFeedbackStates((prev) => ({ ...prev, [msgIndex]: "done" }));
  }

  function handleLike(logId, msgIndex) {
    setFeedbackStates((prev) => ({ ...prev, [msgIndex]: "liked" }));
    sendFeedback(logId, true, null, msgIndex);
  }

  function handleDislike(msgIndex) {
    setFeedbackStates((prev) => ({ ...prev, [msgIndex]: "commenting" }));
  }

  function handleCommentSubmit(logId, msgIndex) {
    const comment = commentDrafts[msgIndex] ?? "";
    sendFeedback(logId, false, comment, msgIndex);
  }

  function handleCommentCancel(msgIndex) {
    setFeedbackStates((prev) => ({ ...prev, [msgIndex]: null }));
    setCommentDrafts((prev) => ({ ...prev, [msgIndex]: "" }));
  }

  function openEscalationForm() {
    setEscalationState("form");
    headerRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  async function sendEscalation() {
    if (!escalationEmail.trim() || messages.length === 0) return;
    setEscalationState("sending");
    try {
      const res = await fetch(escalationUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ contactEmail: escalationEmail.trim(), messages }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEscalationState({ ticketNumber: data.ticketNumber });
      } else {
        setEscalationState({ error: data.error || "Något gick fel, försök igen." });
      }
    } catch {
      setEscalationState({ error: "Något gick fel, försök igen." });
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-header" ref={headerRef}>
        <h1>{displayName}s kundtjänstbot</h1>
        {companyId ? (
          <p>Ställ din fråga så hjälper jag dig.</p>
        ) : (
          <>
            <p>Fråga mig om nummerflyttning, roaming, avsluta abonnemang, spärra SIM eller kontaktuppgifter.</p>
            <p className="chat-header-disclaimer">OBS: Lumio är ett fiktivt telekomföretag skapat i utbildningssyfte. Boten kan ha fel — informationen kontrolleras och uppdateras regelbundet.</p>
          </>
        )}
        {hasEscalation && !escalationState && messages.length > 0 && (
          <button className="escalation-trigger" onClick={openEscalationForm}>
            Prata med support
          </button>
        )}
        {escalationState === "form" && (
          <div className="escalation-form">
            <p className="escalation-form-hint">
              Vi skickar den här konversationen till vår support. Vi kan bara svara dig om du lämnar en e-postadress.
            </p>
            <input
              className="escalation-email-input"
              type="email"
              placeholder="Din e-postadress"
              value={escalationEmail}
              onChange={(e) => setEscalationEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendEscalation()}
              autoFocus
            />
            <div className="escalation-form-actions">
              <button className="feedback-btn feedback-btn--submit" onClick={sendEscalation} disabled={!escalationEmail.trim()}>
                Skicka till support
              </button>
              <button className="feedback-btn feedback-btn--cancel" onClick={() => setEscalationState(null)}>
                Avbryt
              </button>
            </div>
          </div>
        )}
        {escalationState === "sending" && <p className="escalation-status">Skickar...</p>}
        {escalationState?.ticketNumber !== undefined && (
          <p className="escalation-status escalation-status--ok">
            ✓ Skickat till support{escalationState.ticketNumber ? ` (ärende #${escalationState.ticketNumber})` : ""}.
          </p>
        )}
        {escalationState?.error && (
          <p className="escalation-status escalation-status--error">{escalationState.error}</p>
        )}
      </div>
      <div className="chat-messages">
        <div className="message-group">
          <div className="message assistant">
            Hej! Jag är {displayName}s virtuella assistent. Vad kan jag hjälpa dig med?
          </div>
        </div>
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
            {m.role === "assistant" && m.logId && (
              <div className="feedback-row">
                {!feedbackStates[i] && (
                  <>
                    <button className="feedback-btn feedback-btn--like" onClick={() => handleLike(m.logId, i)} title="Bra svar">👍</button>
                    <button className="feedback-btn feedback-btn--dislike" onClick={() => handleDislike(i)} title="Dåligt svar">👎</button>
                  </>
                )}
                {feedbackStates[i] === "liked" && (
                  <span className="feedback-thanks">✓ Tack!</span>
                )}
                {feedbackStates[i] === "commenting" && (
                  <div className="feedback-comment">
                    <input
                      className="feedback-comment-input"
                      placeholder="Vad var problemet?"
                      value={commentDrafts[i] ?? ""}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [i]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && handleCommentSubmit(m.logId, i)}
                      autoFocus
                    />
                    <div className="feedback-comment-actions">
                      <button className="feedback-btn feedback-btn--submit" onClick={() => handleCommentSubmit(m.logId, i)}>Skicka</button>
                      <button className="feedback-btn feedback-btn--cancel" onClick={() => handleCommentCancel(i)}>Avbryt</button>
                    </div>
                  </div>
                )}
                {feedbackStates[i] === "done" && (
                  <span className="feedback-thanks">✓ Tack för din feedback!</span>
                )}
              </div>
            )}
            {m.role === "assistant" && m.lowConfidence && hasEscalation && !escalationState && (
              <div className="escalation-nudge">
                <span>Verkar jag inte kunna hjälpa dig fullt ut?</span>
                <button className="escalation-nudge-btn" onClick={openEscalationForm}>
                  Prata med support →
                </button>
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
      <p className="chat-disclaimer">Svar kan innehålla fel — dubbelkolla viktig information.</p>
    </div>
  );
}
