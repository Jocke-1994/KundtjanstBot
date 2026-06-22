import { useState, useCallback } from "react";
import Chat from "../components/Chat";

export default function ChatView() {
  const [pendingAnswer, setPendingAnswer] = useState(null);

  const handleApiResponse = useCallback((data) => {
    setPendingAnswer({ reply: data.reply, source: data.source ?? "blocked" });
  }, []);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  return (
    <div className="chat-view">
      <Chat
        onApiResponse={handleApiResponse}
        pendingAnswer={pendingAnswer}
        onAnswerConsumed={handleAnswerConsumed}
      />
    </div>
  );
}
