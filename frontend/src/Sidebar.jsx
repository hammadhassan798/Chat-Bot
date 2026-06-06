import { useState, useEffect } from "react";
import axios from "axios";

export default function Sidebar({
  username,
  onLogout,
  onNewChat,
  onLoadConversation,
}) {
  const [conversations, setConversations] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      console.log("Token:", token);
      const res = await axios.get("http://localhost:8000/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConversations(res.data.conversations);
    } catch (err) {
      console.error("Failed to load conversations", err);
    }
  };

  const handleConversationClick = (conv) => {
    setActiveIndex(conv.index);
    onLoadConversation(conv.messages);
  };

  const initials = username.substring(0, 2).toUpperCase();

  return (
    <div style={s.sidebar}>
      <div style={s.logo}>🪼 Zahanat AI </div>

      <button
        style={s.newChatBtn}
        onClick={() => {
          setActiveIndex(null);
          onNewChat();
          loadConversations();
        }}
      >
        ＋ New Chat
      </button>

      <div style={s.section}>
        <p style={s.sectionLabel}>Recent Chats</p>
        {conversations.length === 0 && <p style={s.empty}>No chats yet</p>}
        {conversations
          .slice()
          .reverse()
          .map((conv, i) => (
            <div
              key={i}
              style={{
                ...s.chatItem,
                background:
                  activeIndex === conv.index ? "#1e1e35" : "transparent",
                color: activeIndex === conv.index ? "#fff" : "#888",
              }}
              onClick={() => handleConversationClick(conv)}
            >
              <span style={s.chatIcon}>💬</span>
              <span style={s.chatText}>{conv.preview}</span>
            </div>
          ))}
      </div>

      <div style={s.footer}>
        <div style={s.userInfo}>
          <div style={s.avatar}>{initials}</div>
          <span style={s.username}>{username}</span>
        </div>
        <button style={s.logoutBtn} onClick={onLogout}>
          Logout
        </button>
      </div>
    </div>
  );
}

const s = {
  sidebar: {
    width: "240px",
    minWidth: "240px",
    height: "100vh",
    background: "rgba(5,5,8,0.95)",
    borderRight: "0.5px solid rgba(124,58,237,0.2)",
    display: "flex",
    flexDirection: "column",
    padding: "16px",
    gap: "8px",
    backdropFilter: "blur(10px)",
    position: "relative",
    overflow: "hidden",
  },
  logo: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#a78bfa",
    padding: "8px 4px",
    marginBottom: "4px",
  },
  newChatBtn: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "0.5px solid rgba(124,58,237,0.3)",
    background: "rgba(124,58,237,0.08)",
    color: "#a78bfa",
    cursor: "pointer",
    fontSize: "13px",
    textAlign: "left",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  section: {
    flex: 1,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  sectionLabel: {
    color: "#334155",
    fontSize: "11px",
    padding: "8px 4px 4px",
    letterSpacing: "0.5px",
  },
  empty: { color: "#334155", fontSize: "12px", padding: "8px 4px" },
  chatItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "13px",
  },
  chatIcon: { fontSize: "13px", flexShrink: 0 },
  chatText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  footer: {
    borderTop: "0.5px solid rgba(124,58,237,0.2)",
    paddingTop: "12px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  userInfo: { display: "flex", alignItems: "center", gap: "8px" },
  avatar: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    background: "linear-gradient(135deg,#7c3aed,#059669)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    color: "#fff",
    fontWeight: "600",
    flexShrink: 0,
  },
  username: { color: "#64748b", fontSize: "13px" },
  logoutBtn: {
    background: "none",
    border: "none",
    color: "#64748b",
    cursor: "pointer",
    fontSize: "12px",
  },
};
