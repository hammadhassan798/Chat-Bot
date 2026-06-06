import { useState, useEffect } from "react";
import Chat from "./Chat";
import Login from "./Login";
import Register from "./Register";
import Sidebar from "./Sidebar";
import "./index.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [chatKey, setChatKey] = useState(0);
  const [loadedMessages, setLoadedMessages] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    if (token && username) {
      setUser(username);
    }
  }, []);

  const handleLogin = (username, redirect) => {
    if (redirect === "register") {
      setPage("register");
      return;
    }
    setUser(username);
    setPage("chat");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setUser(null);
    setPage("login");
  };

  const handleNewChat = () => {
    setLoadedMessages([]);
    setChatKey((prev) => prev + 1);
  };

  const handleLoadConversation = (messages) => {
    setLoadedMessages(messages);
    setChatKey((prev) => prev + 1);
  };

  if (user)
    return (
      <div style={{ display: "flex", height: "100vh" }}>
        <Sidebar
          username={user}
          onLogout={handleLogout}
          onNewChat={handleNewChat}
          onLoadConversation={handleLoadConversation}
        />
        <div style={{ flex: 1, overflow: "hidden" }}>
          <Chat
            key={chatKey}
            username={user}
            onLogout={handleLogout}
            initialMessages={loadedMessages}
          />
        </div>
      </div>
    );

  if (page === "register") return <Register onRegister={(p) => setPage(p)} />;
  return <Login onLogin={handleLogin} />;
}
