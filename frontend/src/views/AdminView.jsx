import { useState, useEffect, useCallback } from "react";
import Chat from "../components/Chat";
import AiPanel from "../components/AiPanel";
import KnowledgeBase from "../components/KnowledgeBase";
import LogPanel from "../components/LogPanel";
import AdminPinModal from "../components/AdminPinModal";
import { useDemoRunner, STEPS } from "../hooks/useDemoRunner";

export default function AdminView() {
  const [token, setToken] = useState(() => sessionStorage.getItem("admin_token") ?? "");
  const [events, setEvents] = useState([]);
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [kbRefresh, setKbRefresh] = useState(0);
  const [logRefresh, setLogRefresh] = useState(0);

  const { revealedSteps, startQueue, reset } = useDemoRunner({ mode: "auto" });

  useEffect(() => {
    if (revealedSteps.length === 0) return;
    setEvents((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      updated[0] = { ...updated[0], revealedSteps };
      return updated;
    });
  }, [revealedSteps]);

  const handleMessageSent = useCallback((question) => {
    reset();
    setEvents((prev) => [
      { question, source: "pending", revealedSteps: [], allSteps: [] },
      ...prev,
    ]);
  }, [reset]);

  const handleApiResponse = useCallback((data) => {
    const source   = data.source ?? "blocked";
    const allSteps = STEPS[source] ?? [];
    const { latencyMs, tokensIn, tokensOut } = data;

    setEvents((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      updated[0] = { ...updated[0], source, allSteps, revealedSteps: [], latencyMs, tokensIn, tokensOut };
      return updated;
    });

    if (source === "ai") setKbRefresh((r) => r + 1);
    setLogRefresh((r) => r + 1);

    startQueue(allSteps, () => {
      setPendingAnswer({ reply: data.reply, source });
    });
  }, [startQueue]);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  if (!token) {
    return <AdminPinModal onSuccess={setToken} />;
  }

  return (
    <div className="app-wrapper">
      <div className="admin-bar">
        <span className="admin-bar-label">Admin</span>
        <a href="/" className="admin-bar-link">Gå till chattvy</a>
      </div>
      <div className="app-layout">
        <div className="panel panel-chat">
          <Chat
            onMessageSent={handleMessageSent}
            onApiResponse={handleApiResponse}
            pendingAnswer={pendingAnswer}
            onAnswerConsumed={handleAnswerConsumed}
          />
        </div>
        <div className="panel panel-ai">
          <AiPanel events={events} />
        </div>
        <div className="panel panel-kb">
          <KnowledgeBase refreshTrigger={kbRefresh} />
        </div>
      </div>
      <LogPanel refreshTrigger={logRefresh} token={token} />
    </div>
  );
}
