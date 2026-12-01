import { useState, useEffect, useRef, useCallback } from "react";
import Chat from "../components/Chat";
import AiPanel from "../components/AiPanel";
import KnowledgeBase from "../components/KnowledgeBase";
import LogPanel from "../components/LogPanel";
import AdminPinModal from "../components/AdminPinModal";
import Sidebar from "../components/Sidebar";
import CompaniesPanel from "../components/CompaniesPanel";
import ReportsPanel from "../components/ReportsPanel";
import KnowledgeBasePanel from "../components/KnowledgeBasePanel";
import { useDemoRunner, STEPS } from "../hooks/useDemoRunner";

const MIN_LOG_HEIGHT = 40;
const DEFAULT_LOG_HEIGHT = 210;
const KEY_STATUS_POLL_MS = 3 * 60 * 1000;
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function AdminView() {
  const [token, setToken] = useState(() => localStorage.getItem("admin_token") ?? "");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState("chatt");
  const [kbFocusCompany, setKbFocusCompany] = useState(null);
  const [events, setEvents] = useState([]);
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [kbRefresh, setKbRefresh] = useState(0);
  const [logRefresh, setLogRefresh] = useState(0);
  const [logHeight, setLogHeight] = useState(() => {
    const saved = localStorage.getItem("admin_log_height");
    return saved ? parseInt(saved, 10) : DEFAULT_LOG_HEIGHT;
  });
  const [keyStatus, setKeyStatus] = useState(null);

  const wrapperRef = useRef(null);
  const isDragging = useRef(false);
  const dragStartY = useRef(0);
  const dragStartHeight = useRef(0);
  const logHeightRef = useRef(logHeight);
  useEffect(() => {
    logHeightRef.current = logHeight;
  }, [logHeight]);

  useEffect(() => {
    const getY = (e) => e.touches ? e.touches[0].clientY : e.clientY;

    const onMove = (e) => {
      if (!isDragging.current) return;
      if (e.cancelable) e.preventDefault();
      const delta = dragStartY.current - getY(e);
      const wrapperH = wrapperRef.current?.clientHeight ?? window.innerHeight;
      const maxH = wrapperH - 36 - 6;
      const newH = Math.max(MIN_LOG_HEIGHT, Math.min(maxH, dragStartHeight.current + delta));
      setLogHeight(newH);
    };

    const onEnd = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      localStorage.setItem("admin_log_height", String(logHeightRef.current));
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, []);

  const startDrag = (e) => {
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    isDragging.current = true;
    dragStartY.current = clientY;
    dragStartHeight.current = logHeightRef.current;
    if (!e.touches) {
      document.body.style.cursor = "ns-resize";
      document.body.style.userSelect = "none";
    }
  };

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const fetchKeyStatus = () => {
      fetch(`${API_URL}/api/admin/claude-key-status`, {
        headers: { "X-Admin-Token": token },
      })
        .then(res => (res.ok ? res.json() : null))
        .then(d => { if (d && !cancelled) setKeyStatus(d); })
        .catch(() => {});
    };

    fetchKeyStatus();
    const interval = setInterval(fetchKeyStatus, KEY_STATUS_POLL_MS);
    return () => { cancelled = true; clearInterval(interval); };
  }, [token]);

  const { revealedSteps, startQueue, reset } = useDemoRunner({ mode: "auto" });

  // Nya steg från demo-köraren förs in i senaste händelsen direkt under
  // rendering (Reacts mönster för state som ska följa ett annat värde).
  const [prevRevealedSteps, setPrevRevealedSteps] = useState(revealedSteps);
  if (revealedSteps !== prevRevealedSteps) {
    setPrevRevealedSteps(revealedSteps);
    if (revealedSteps.length > 0) {
      setEvents((prev) => {
        if (prev.length === 0) return prev;
        const updated = [...prev];
        updated[0] = { ...updated[0], revealedSteps };
        return updated;
      });
    }
  }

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
      setPendingAnswer({ reply: data.reply, source, conversationLogId: data.conversationLogId });
    });
  }, [startQueue]);

  const handleAnswerConsumed = useCallback(() => {
    setPendingAnswer(null);
  }, []);

  const handleSessionExpired = useCallback(() => {
    localStorage.removeItem("admin_token");
    setToken("");
  }, []);

  const handleNavigate = useCallback((view) => {
    setKbFocusCompany(null);
    setActiveView(view);
  }, []);

  const openKbForCompany = useCallback((id, name) => {
    setKbFocusCompany({ id, name });
    setActiveView("kunskapsbas");
  }, []);

  if (!token) {
    return <AdminPinModal onSuccess={setToken} />;
  }

  return (
    <div className="app-wrapper" ref={wrapperRef}>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeView={activeView}
        onNavigate={handleNavigate}
      />

      <div className="admin-bar">
        <button className="hamburger" onClick={() => setSidebarOpen(true)} aria-label="Öppna meny">
          <span /><span /><span />
        </button>
        <span className="admin-bar-label">Admin</span>
        {keyStatus && !keyStatus.healthy && (
          <span
            className="admin-bar-key-warning"
            title={`${keyStatus.consecutiveFailures} misslyckade Claude-anrop i rad. Senast: ${keyStatus.lastFailureReason ?? "okänt"}`}
          >
            ⚠ Claude API-nyckel svarar inte — kolla betalning/giltighet
          </span>
        )}
        <a href="/" className="admin-bar-link">Gå till chattvy</a>
      </div>

      {activeView === "chatt" && (
        <>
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
          <div className="log-resize-handle" onMouseDown={startDrag} onTouchStart={startDrag} />
          <div style={{ height: logHeight, flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <LogPanel refreshTrigger={logRefresh} token={token} onSessionExpired={handleSessionExpired} />
          </div>
        </>
      )}

      {activeView === "företag" && (
        <CompaniesPanel token={token} onSessionExpired={handleSessionExpired} onOpenKb={openKbForCompany} />
      )}

      {activeView === "kunskapsbas" && (
        <KnowledgeBasePanel token={token} onSessionExpired={handleSessionExpired} initialTenant={kbFocusCompany} />
      )}

      {activeView === "rapporter" && (
        <ReportsPanel token={token} onSessionExpired={handleSessionExpired} />
      )}
    </div>
  );
}
