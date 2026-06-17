import { useState } from "react";
import Chat from "./components/Chat";
import AiPanel from "./components/AiPanel";
import KnowledgeBase from "./components/KnowledgeBase";

function App() {
  const [aiEvents, setAiEvents] = useState([]);
  const [kbRefresh, setKbRefresh] = useState(0);

  const handleMetadata = (meta) => {
    setAiEvents((prev) => [meta, ...prev]);
    if (meta.source === "ai") setKbRefresh((r) => r + 1);
  };

  return (
    <div className="app-layout">
      <div className="panel panel-chat">
        <Chat onMetadata={handleMetadata} />
      </div>
      <div className="panel panel-ai">
        <AiPanel events={aiEvents} />
      </div>
      <div className="panel panel-kb">
        <KnowledgeBase refreshTrigger={kbRefresh} />
      </div>
    </div>
  );
}

export default App;
