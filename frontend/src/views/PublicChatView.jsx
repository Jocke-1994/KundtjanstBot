import { useState, useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import Chat from "../components/Chat";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function PublicChatView() {
  const { companyId } = useParams();
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [company, setCompany] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/public/${companyId}/config`)
      .then((res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then(setCompany)
      .catch(() => setNotFound(true));
  }, [companyId]);

  const handleApiResponse = useCallback((data) => {
    setPendingAnswer({
      reply: data.reply,
      source: data.source ?? "blocked",
      suggestions: data.suggestions,
      conversationLogId: data.conversationLogId,
      lowConfidence: data.lowConfidence,
    });
  }, []);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  if (notFound) {
    return (
      <div className="chat-view">
        <p style={{ padding: "2rem", textAlign: "center" }}>
          Den här chatten finns inte eller är inte längre aktiv.
        </p>
      </div>
    );
  }

  if (!company) return null;

  return (
    <div className="chat-view">
      <Chat
        companyId={companyId}
        companyName={company.name}
        hasEscalation={company.hasEscalation}
        onApiResponse={handleApiResponse}
        pendingAnswer={pendingAnswer}
        onAnswerConsumed={handleAnswerConsumed}
      />
    </div>
  );
}
