import { BrowserRouter, Routes, Route } from "react-router-dom";
import ChatView from "./views/ChatView";
import AdminView from "./views/AdminView";
import PublicChatView from "./views/PublicChatView";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ChatView />} />
        <Route path="/admin" element={<AdminView />} />
        <Route path="/chat/:companyId" element={<PublicChatView />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
