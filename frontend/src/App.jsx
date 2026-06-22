import { BrowserRouter, Routes, Route } from "react-router-dom";
import ChatView from "./views/ChatView";
import AdminView from "./views/AdminView";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ChatView />} />
        <Route path="/admin" element={<AdminView />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
