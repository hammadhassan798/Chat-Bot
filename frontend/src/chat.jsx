import { useState, useRef } from "react";
import axios from "axios";
import Quiz from "./Quiz";
import VoiceChat from "./VoiceChat";

export default function Chat({ username, onLogout, initialMessages = [] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pdfUploaded, setPdfUploaded] = useState(false);
  const lastBotMessageRef = useRef(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showVoice, setShowVoice] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const isPDFRequest = (text) => {
    const t = text.toLowerCase();
    const result =
      t.includes("pdf") ||
      t.includes("download this") ||
      t.includes("save this") ||
      t.includes("export this");
    console.log("isPDFRequest:", result, "for text:", text);
    return result;
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
  };

  const sendMessage = async () => {
    if (!input.trim() && !selectedFile) return;
    const userMsg = {
      role: "user",
      content: input || "",
      fileName: selectedFile ? selectedFile.name : null,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        await axios.post(
          "http://localhost:8000/upload-pdf",
          formData,
          getAuthHeaders(),
        );
        setPdfUploaded(true);
        setSelectedFile(null);
      }

      if (input.trim()) {
        if (isPDFRequest(input)) {
          const pdfContent = lastBotMessageRef.current;
          console.log("PDF content length:", pdfContent?.length);

          const res = await axios.post(
            "http://localhost:8000/generate-pdf",
            {
              message: input,
              history: messages,
              existing_content: pdfContent,
            },
            { ...getAuthHeaders(), responseType: "blob" },
          );

          const url = window.URL.createObjectURL(new Blob([res.data]));
          const link = document.createElement("a");
          link.href = url;
          const topic =
            input
              .toLowerCase()
              .replace("make a pdf", "")
              .replace("generate a pdf", "")
              .replace("create a pdf", "")
              .replace("pdf for", "")
              .replace("pdf about", "")
              .replace("pdf that covers", "")
              .replace("all these concepts", "")
              .replace("pdf of", "")
              .replace(/\s+/g, "_")
              .trim()
              .substring(0, 40) || "document";
          link.setAttribute("download", `${topic}.pdf`);
          document.body.appendChild(link);
          link.click();
          link.remove();
          setMessages((prev) => [
            ...prev,
            { role: "bot", content: "✅ PDF generated and downloaded!" },
          ]);
        } else {
          const res = await axios.post(
            "http://localhost:8000/chat",
            {
              message: input,
              history: messages,
            },
            getAuthHeaders(),
          );
          const botResponse = res.data.response;
          lastBotMessageRef.current = botResponse;
          setMessages((prev) => [
            ...prev,
            { role: "bot", content: botResponse },
          ]);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            content: `✅ PDF "${userMsg.fileName}" uploaded! Ask me anything about it.`,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: "Error. Please try again." },
      ]);
    }
    setLoading(false);
  };

  return (
    <div style={s.container}>
      
  {/* Glow blobs */}
  <div style={{
    position: "absolute", width: "300px", height: "300px",
    background: "#7c3aed", borderRadius: "50%",
    filter: "blur(80px)", opacity: 0.12,
    top: "-100px", left: "-50px", pointerEvents: "none"
  }}/>
  <div style={{
    position: "absolute", width: "250px", height: "250px",
    background: "#059669", borderRadius: "50%",
    filter: "blur(80px)", opacity: 0.1,
    top: "-80px", right: "-30px", pointerEvents: "none"
  }}/>
  <div style={{
    position: "absolute", width: "300px", height: "300px",
    background: "#0284c7", borderRadius: "50%",
    filter: "blur(80px)", opacity: 0.1,
    bottom: "-100px", left: "40%", pointerEvents: "none"
  }}/>
      <div style={s.topbar}>
        <span style={s.topbarTitle}>
          {messages.length === 0
            ? "New Conversation"
            : messages[0]?.content?.substring(0, 40) + "..."}
        </span>
        <div style={s.topbarRight}>
          {pdfUploaded && <span style={s.pdfBadge}>📄 PDF Ready</span>}
          <button style={s.toolBtn} onClick={() => setShowVoice(true)}>
            🎙️ Voice
          </button>
          <button style={s.toolBtn} onClick={() => setShowQuiz(true)}>
            🧠 Quiz
          </button>
        </div>
      </div>

      <div style={s.chatBox}>
        {messages.length === 0 && (
          <div style={s.welcome}>
            <div style={s.welcomeIcon}>😶</div>
            <h2 style={s.welcomeTitle}>Hello, {username}!</h2>
            <p style={s.welcomeText}>
              Ask me anything or upload a PDF document.
            </p>
            <div style={s.suggestions}>
              {[
                "Explain React hooks",
                "Write a Python script",
                "Summarize a document",
              ].map((s2, i) => (
                <button
                  key={i}
                  style={s.suggestionBtn}
                  onClick={() => setInput(s2)}
                >
                  {s2}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              ...s.msgWrapper,
              justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            {msg.role === "bot" && <div style={s.botAvatar}>😚</div>}
            <div
              style={{
                ...s.msg,
                background: msg.role === "user" ? "#4f46e5" : "#1a1a2e",
                borderBottomRightRadius: msg.role === "user" ? "4px" : "12px",
                borderBottomLeftRadius: msg.role === "bot" ? "4px" : "12px",
                border: msg.role === "bot" ? "0.5px solid #2a2a45" : "none",
              }}
            >
              {msg.fileName && <div style={s.fileTag}>📄 {msg.fileName}</div>}
              {msg.content && (
                <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>
                  {msg.content}
                </p>
              )}
            </div>
            {msg.role === "user" && (
              <div style={s.userAvatar}>
                {username.substring(0, 1).toUpperCase()}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ ...s.msgWrapper, justifyContent: "flex-start" }}>
            <div style={s.botAvatar}>😚</div>
            <div
              style={{
                ...s.msg,
                background: "#1a1a2e",
                border: "0.5px solid #2a2a45",
              }}
            >
              <div style={s.typing}>
                <span style={s.dot}></span>
                <span style={{ ...s.dot, animationDelay: "0.2s" }}></span>
                <span style={{ ...s.dot, animationDelay: "0.4s" }}></span>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedFile && (
        <div style={s.fileBar}>
          <span style={{ color: "#aaa", fontSize: "13px" }}>
            📄 {selectedFile.name}
          </span>
          <button onClick={() => setSelectedFile(null)} style={s.removeBtn}>
            ✕
          </button>
        </div>
      )}

      <div style={s.inputArea}>
        <label style={s.attachBtn} title="Upload PDF">
          📎
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileSelect}
            style={{ display: "none" }}
          />
        </label>
        <input
          style={s.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder={
            selectedFile
              ? "Add a message or just press Send..."
              : "Type your message..."
          }
        />
        <button style={s.sendBtn} onClick={sendMessage}>
          ➤
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
      `}</style>
      {showQuiz && <Quiz onClose={() => setShowQuiz(false)} />}
      {showVoice && <VoiceChat onClose={() => setShowVoice(false)} />}
    </div>
  );
}

const s = {
  container: {
    display: "flex", flexDirection: "column", height: "100vh",
    background: "#050508",
    position: "relative", overflow: "hidden"
  },
  topbar: {
    padding: "14px 20px",
    borderBottom: "0.5px solid rgba(124,58,237,0.2)",
    display: "flex", justifyContent: "space-between", alignItems: "center",
    background: "rgba(5,5,8,0.9)",
    backdropFilter: "blur(10px)"
  },
  topbarTitle: { color: "#94a3b8", fontSize: "14px" },
  topbarRight: { display: "flex", alignItems: "center", gap: "10px" },
  pdfBadge: {
    background: "rgba(124,58,237,0.15)",
    color: "#a78bfa", fontSize: "12px",
    padding: "4px 10px", borderRadius: "20px",
    border: "0.5px solid rgba(124,58,237,0.4)"
  },
  chatBox: {
    flex: 1, padding: "20px", overflowY: "auto",
    display: "flex", flexDirection: "column", gap: "16px"
  },
  welcome: {
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    flex: 1, gap: "12px", marginTop: "60px"
  },
  welcomeIcon: { fontSize: "48px" },
  welcomeTitle: { color: "#e2e8f0", fontSize: "22px", fontWeight: "600" },
  welcomeText: { color: "#475569", fontSize: "14px" },
  suggestions: {
    display: "flex", gap: "8px",
    flexWrap: "wrap", justifyContent: "center", marginTop: "8px"
  },
  suggestionBtn: {
    padding: "8px 14px", borderRadius: "20px",
    border: "0.5px solid rgba(124,58,237,0.3)",
    background: "rgba(124,58,237,0.1)",
    color: "#a78bfa", cursor: "pointer", fontSize: "13px"
  },
  msgWrapper: { display: "flex", alignItems: "flex-end", gap: "8px" },
  botAvatar: {
    width: "28px", height: "28px", borderRadius: "50%",
    background: "rgba(5,150,105,0.2)",
    border: "0.5px solid rgba(5,150,105,0.5)",
    display: "flex", alignItems: "center",
    justifyContent: "center", fontSize: "14px", flexShrink: 0
  },
  userAvatar: {
    width: "28px", height: "28px", borderRadius: "50%",
    background: "linear-gradient(135deg,#7c3aed,#0284c7)",
    display: "flex", alignItems: "center",
    justifyContent: "center", fontSize: "12px",
    color: "#fff", fontWeight: "600", flexShrink: 0
  },
  msg: {
    padding: "10px 14px", borderRadius: "12px",
    maxWidth: "70%", fontSize: "14px",
    lineHeight: "1.6", color: "#e2e8f0"
  },
  fileTag: {
    background: "rgba(124,58,237,0.15)",
    padding: "4px 8px", borderRadius: "6px",
    fontSize: "12px", marginBottom: "6px", color: "#a78bfa"
  },
  typing: { display: "flex", gap: "4px", alignItems: "center", padding: "2px 0" },
  dot: {
    width: "6px", height: "6px", borderRadius: "50%",
    background: "#34d399", display: "inline-block",
    animation: "bounce 1.2s infinite"
  },
  fileBar: {
    margin: "0 16px 8px", padding: "8px 12px",
    background: "rgba(8,8,15,0.9)", borderRadius: "8px",
    display: "flex", justifyContent: "space-between", alignItems: "center",
    border: "0.5px solid rgba(124,58,237,0.3)"
  },
  removeBtn: { background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: "14px" },
  inputArea: {
    display: "flex", padding: "12px 16px", gap: "8px",
    borderTop: "0.5px solid rgba(124,58,237,0.2)",
    alignItems: "center",
    background: "rgba(5,5,8,0.9)",
    backdropFilter: "blur(10px)"
  },
  attachBtn: {
    width: "38px", height: "38px", borderRadius: "8px",
    background: "rgba(8,8,15,0.9)",
    border: "0.5px solid rgba(124,58,237,0.3)",
    color: "#64748b", display: "flex", alignItems: "center",
    justifyContent: "center", cursor: "pointer",
    fontSize: "18px", flexShrink: 0
  },
  input: {
    flex: 1, background: "rgba(8,8,15,0.9)",
    border: "0.5px solid rgba(124,58,237,0.3)",
    borderRadius: "8px", padding: "10px 14px",
    color: "#e2e8f0", fontSize: "14px", outline: "none"
  },
  sendBtn: {
    width: "38px", height: "38px", borderRadius: "8px",
    background: "linear-gradient(135deg,#7c3aed,#0284c7)",
    border: "none", color: "#fff", display: "flex",
    alignItems: "center", justifyContent: "center",
    cursor: "pointer", fontSize: "16px", flexShrink: 0
  },
  toolBtn: {
    padding: "6px 12px", borderRadius: "8px",
    border: "0.5px solid rgba(124,58,237,0.3)",
    background: "rgba(124,58,237,0.1)",
    color: "#a78bfa", cursor: "pointer", fontSize: "13px"
  }
};