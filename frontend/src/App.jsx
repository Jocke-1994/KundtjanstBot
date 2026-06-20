import { useState, useEffect, useCallback } from "react";
import Chat from "./components/Chat";
import AiPanel from "./components/AiPanel";
import KnowledgeBase from "./components/KnowledgeBase";
import DemoModeSelector from "./components/DemoModeSelector";
import { useDemoRunner, STEPS } from "./hooks/useDemoRunner";

function App() {
  const [demoMode, setDemoMode] = useState("auto");
  const [slowDelay, setSlowDelay] = useState(3000);
  const [events, setEvents] = useState([]);
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [kbRefresh, setKbRefresh] = useState(0);

  const { revealedSteps, isWaiting, startQueue, advance, reset } = useDemoRunner({
    mode: demoMode,
    delayMs: slowDelay,
  });

  // Synka avslöjade steg tillbaka till senaste event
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

  const handleApiResponse = useCallback((data, question) => {
    const source = data.source ?? "blocked";
    const allSteps = STEPS[source] ?? [];

    setEvents((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      updated[0] = { ...updated[0], source, allSteps, revealedSteps: [] };
      return updated;
    });

    if (source === "ai") setKbRefresh((r) => r + 1);

    startQueue(allSteps, () => {
      setPendingAnswer({ reply: data.reply });
    });
  }, [startQueue]);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  // Keyboard-lyssnare för manual-läge
  useEffect(() => {
    if (demoMode !== "manual") return;
    const handler = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [demoMode, advance]);

  return (
    <div className="app-wrapper">
      <DemoModeSelector
        mode={demoMode}
        onModeChange={setDemoMode}
        delay={slowDelay}
        onDelayChange={setSlowDelay}
      />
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
          <AiPanel events={events} demoMode={demoMode} isWaiting={isWaiting} />
        </div>
        <div className="panel panel-kb">
          <KnowledgeBase refreshTrigger={kbRefresh} />
        </div>
      </div>
    </div>
  );
}

export default App;
