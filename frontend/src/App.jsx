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

  const MOCK_KB = {
    question: "Kan jag behålla mitt nummer om jag byter till Telenor?",
    reply: "Ja, det kan du. Det kallas nummerportering. Du anger att du vill porta ditt nuvarande nummer när du beställer ett abonnemang hos Telenor. Numret är aktivt hos Telenor senast en arbetsdag efter att det överlämnas från din nuvarande operatör. Kontrollera om du har bindningstid kvar hos din nuvarande operatör innan du byter.",
    source: "kb",
    latencyMs: 38,
    tokensIn: null,
    tokensOut: null,
  };

  const handleSimulate = useCallback(() => {
    handleMessageSent(MOCK_KB.question);
    setTimeout(() => handleApiResponse(MOCK_KB, MOCK_KB.question), 400);
  }, [handleMessageSent, handleApiResponse]);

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
        onSimulate={handleSimulate}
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
