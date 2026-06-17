import { useState } from "react";
import Chat from "./components/Chat";
import AiPanel from "./components/AiPanel";
import KnowledgeBase from "./components/KnowledgeBase";

function App() {
  const [aiEvents, setAiEvents] = useState([]);

  const handleMetadata = (meta) => {
    setAiEvents((prev) => [meta, ...prev]);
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
        <KnowledgeBase />
      </div>
    </div>
  );
}

export default App;
