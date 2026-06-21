import { useState, useEffect, useRef, useCallback } from "react";
import Chat from "./components/Chat";
import AiPanel from "./components/AiPanel";
import KnowledgeBase from "./components/KnowledgeBase";
import DemoModeSelector from "./components/DemoModeSelector";
import { useDemoRunner, STEPS, STEG_KB_SOK, STEG_KB_TRAFF, STEG_AI_SVAR } from "./hooks/useDemoRunner";
import {
  MOCK_KB_ENTRIES, MOCK_MATCH_INDEX,
  MOCK_AI_QUESTION, MOCK_AI_REPLY, MOCK_AI_NEW_ENTRY,
  MOCK_AI_MISS_QUESTION, MOCK_AI_MISS_REPLY,
  MOCK_BLOCKED_QUESTION, MOCK_BLOCKED_REPLY,
} from "./data/mockKb";

const SWEEP_INTERVAL_MS = 120;

const MOCK_RESPONSES = {
  kb: {
    question: "Kan jag behålla mitt nummer om jag byter till Telenor?",
    reply:    "Ja, det kallas nummerportering. Du anger att du vill porta ditt nuvarande nummer när du beställer ett abonnemang hos Telenor. Numret är aktivt hos Telenor senast en arbetsdag efter att det överlämnas från din nuvarande operatör.",
    source:   "kb",
  },
  ai: {
    question:  MOCK_AI_QUESTION,
    reply:     MOCK_AI_REPLY,
    source:    "ai",
    latencyMs: 2840,
    tokensIn:  312,
    tokensOut: 75,
  },
  ai_miss: {
    question: MOCK_AI_MISS_QUESTION,
    reply:    MOCK_AI_MISS_REPLY,
    source:   "ai_miss",
  },
  blocked: {
    question: MOCK_BLOCKED_QUESTION,
    reply:    MOCK_BLOCKED_REPLY,
    source:   "blocked",
  },
};

function App() {
  const [demoMode, setDemoMode] = useState("auto");
  const [slowDelay, setSlowDelay] = useState(3000);
  const [events, setEvents] = useState([]);
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [kbRefresh, setKbRefresh] = useState(0);

  // KB-sweeper state
  const [simulationScenario, setSimulationScenario] = useState(null);
  const [simulatedUserMessage, setSimulatedUserMessage] = useState(null);
  const [mockKbEntries, setMockKbEntries] = useState(null);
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

  // Styr KB-sweeper baserat på avslöjat steg och aktivt scenario
  useEffect(() => {
    if (!simulationScenario || simulationScenario === "blocked") return;
    const last = revealedSteps[revealedSteps.length - 1];

    if (last === STEG_KB_SOK) {
      clearInterval(sweepTimerRef.current);
      setKbScanIndex(0);
      setKbMatchFound(false);

      const isKb      = simulationScenario === "kb";
      const stopAt    = isKb ? MOCK_MATCH_INDEX : null;
      const totalRows = MOCK_KB_ENTRIES.length;
      let current = 0;

      sweepTimerRef.current = setInterval(() => {
        current += 1;
        if (stopAt !== null && current >= stopAt) {
          // KB-träff: stanna på matchande rad
          clearInterval(sweepTimerRef.current);
          setKbScanIndex(stopAt);
        } else if (stopAt === null && current >= totalRows) {
          // AI-scenario: sweepern når slutet utan träff
          clearInterval(sweepTimerRef.current);
          setKbScanIndex(null);
        } else {
          setKbScanIndex(current);
        }
      }, SWEEP_INTERVAL_MS);

    } else if (last === STEG_KB_TRAFF) {
      clearInterval(sweepTimerRef.current);
      setKbScanIndex(MOCK_MATCH_INDEX);
      setKbMatchFound(true);

    } else if (last === STEG_AI_SVAR) {
      // AI besvarade frågan — lägg till ny post i KB-panelen
      setMockKbEntries((prev) => {
        if (!prev) return prev;
        if (prev.some((e) => e.question === MOCK_AI_NEW_ENTRY.question)) return prev;
        return [...prev, MOCK_AI_NEW_ENTRY];
      });
    }
  }, [revealedSteps, simulationScenario]);

  const handleMessageSent = useCallback((question) => {
    reset();
    clearInterval(sweepTimerRef.current);
    setKbScanIndex(null);
    setKbMatchFound(false);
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

    startQueue(allSteps, () => {
      setPendingAnswer({ reply: data.reply, source });
    });
  }, [startQueue]);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  const handleSimulate = useCallback((scenario) => {
    setSimulationScenario(scenario);
    setMockKbEntries([...MOCK_KB_ENTRIES]);
    const mock = MOCK_RESPONSES[scenario];
    handleMessageSent(mock.question);
    setSimulatedUserMessage(mock.question);
    setTimeout(() => {
      setSimulatedUserMessage(null);
      handleApiResponse(mock);
    }, 400);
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
            simulatedUserMessage={simulatedUserMessage}
          />
        </div>
        <div className="panel panel-ai">
          <AiPanel events={events} demoMode={demoMode} isWaiting={isWaiting} />
        </div>
        <div className="panel panel-kb">
          <KnowledgeBase
            refreshTrigger={kbRefresh}
            mockData={mockKbEntries}
            scanIndex={kbScanIndex}
            matchFound={kbMatchFound}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
