import { useState, useEffect, useRef, useCallback } from "react";
import Chat from "./components/Chat";
import AiPanel from "./components/AiPanel";
import KnowledgeBase from "./components/KnowledgeBase";
import DemoModeSelector from "./components/DemoModeSelector";
import { useDemoRunner, STEPS, STEG_KB_SOK, STEG_KB_TRAFF } from "./hooks/useDemoRunner";
import { MOCK_KB_ENTRIES, MOCK_MATCH_INDEX } from "./data/mockKb";

const MOCK_RESPONSE = {
  question: "Kan jag behålla mitt nummer om jag byter till Telenor?",
  reply: "Ja, det kallas nummerportering. Du anger att du vill porta ditt nuvarande nummer när du beställer ett abonnemang hos Telenor. Numret är aktivt hos Telenor senast en arbetsdag efter att det överlämnas från din nuvarande operatör.",
  source: "kb",
  latencyMs: 38,
  tokensIn: null,
  tokensOut: null,
};

const SWEEP_INTERVAL_MS = 120;

function App() {
  const [demoMode, setDemoMode] = useState("auto");
  const [slowDelay, setSlowDelay] = useState(3000);
  const [events, setEvents] = useState([]);
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [kbRefresh, setKbRefresh] = useState(0);

  // KB-sweeper state
  const [isSimulating, setIsSimulating] = useState(false);
  const [kbScanIndex, setKbScanIndex] = useState(null);
  const [kbMatchFound, setKbMatchFound] = useState(false);
  const sweepTimerRef = useRef(null);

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

  // Styr KB-sweeper baserat på avslöjat steg
  useEffect(() => {
    if (!isSimulating) return;
    const last = revealedSteps[revealedSteps.length - 1];

    if (last === STEG_KB_SOK) {
      // Starta sweep från rad 0 upp till matchande rad
      clearInterval(sweepTimerRef.current);
      setKbScanIndex(0);
      setKbMatchFound(false);
      let current = 0;
      sweepTimerRef.current = setInterval(() => {
        current += 1;
        if (current >= MOCK_MATCH_INDEX) {
          clearInterval(sweepTimerRef.current);
          setKbScanIndex(MOCK_MATCH_INDEX);
        } else {
          setKbScanIndex(current);
        }
      }, SWEEP_INTERVAL_MS);
    } else if (last === STEG_KB_TRAFF) {
      clearInterval(sweepTimerRef.current);
      setKbScanIndex(MOCK_MATCH_INDEX);
      setKbMatchFound(true);
    }
  }, [revealedSteps, isSimulating]);

  const handleMessageSent = useCallback((question) => {
    reset();
    setKbScanIndex(null);
    setKbMatchFound(false);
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

  const handleSimulate = useCallback(() => {
    setIsSimulating(true);
    handleMessageSent(MOCK_RESPONSE.question);
    setTimeout(() => handleApiResponse(MOCK_RESPONSE, MOCK_RESPONSE.question), 400);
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

  // Cleanup sweep vid avmontering
  useEffect(() => () => clearInterval(sweepTimerRef.current), []);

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
          <KnowledgeBase
            refreshTrigger={kbRefresh}
            mockData={isSimulating ? MOCK_KB_ENTRIES : null}
            scanIndex={kbScanIndex}
            matchFound={kbMatchFound}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
