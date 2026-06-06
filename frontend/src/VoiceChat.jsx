import { useState, useEffect, useRef } from "react";
import axios from "axios";

export default function VoiceChat({ onClose }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [language, setLanguage] = useState("en-US");
  const recognitionRef = useRef(null);
  const messagesRef = useRef([]);
  const transcriptRef = useRef("");
  const finalTranscriptRef = useRef("");

  const token = localStorage.getItem("token");
  const headers = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Please use Google Chrome for voice features.");
      onClose();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      const combined = final + interim;
      transcriptRef.current = combined;
      finalTranscriptRef.current = final;
      setTranscript(combined);
    };

    recognition.onend = () => setListening(false);
    recognition.onerror = (e) => {
      console.error("Speech error:", e.error);
      if (e.error !== "aborted") setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try { recognition.abort(); } catch {}
      window.speechSynthesis.cancel();
    };
  }, []);

  const startListening = () => {
    window.speechSynthesis.cancel();
    transcriptRef.current = "";
    finalTranscriptRef.current = "";
    setTranscript("");
    setListening(true);
    try {
      recognitionRef.current.abort();
      recognitionRef.current.lang = language;
      setTimeout(() => {
        recognitionRef.current.start();
      }, 200);
    } catch (e) {
      console.error(e);
      setListening(false);
    }
  };

  const stopAndSend = () => {
    try { recognitionRef.current.stop(); } catch {}
    setListening(false);
    const textToSend = transcriptRef.current.trim();
    console.log("Sending:", textToSend);
    if (!textToSend) return;
    sendToBot(textToSend);
  };

  const sendToBot = async (text) => {
    const newUserMsg = { role: "user", content: text };
    const updatedMessages = [...messagesRef.current, newUserMsg];
    messagesRef.current = updatedMessages;
    setMessages([...updatedMessages]);
    setTranscript("");
    transcriptRef.current = "";
    setLoading(true);

   const languageInstruction = language === "ur-PK"
  ? `The user is speaking Urdu. Reply in Roman Urdu (Urdu words written in English letters like 'Aap ka jawab ye hai').
     Do NOT use Urdu script. Use Roman Urdu so it can be spoken by voice clearly.
     User said: ${text}`
  : text;

try {
  const res = await axios.post("http://localhost:8000/chat", {
    message: languageInstruction,
    history: messagesRef.current
  }, headers);

      const botResponse = res.data.response;
      const newBotMsg = { role: "bot", content: botResponse };
      const finalMessages = [...messagesRef.current, newBotMsg];
      messagesRef.current = finalMessages;
      setMessages([...finalMessages]);
      speakText(botResponse);
    } catch (err) {
      console.error("Chat error:", err);
      const errorMsg = language === "ur-PK"
        ? "معذرت، سرور سے رابطہ نہیں ہو سکا"
        : "Sorry I could not connect to the server.";
      setMessages(prev => [...prev, { role: "bot", content: errorMsg }]);
      speakText(errorMsg);
    }

    setLoading(false);
  };

  const speakText = (text) => {
  window.speechSynthesis.cancel();

  const clean = text
    .replace(/[#*`_]/g, "")
    .replace(/\n/g, " ")
    .substring(0, 600);

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.rate = 0.85;
  utterance.pitch = 1;
  utterance.volume = 1;

  const trySpeak = () => {
    const voices = window.speechSynthesis.getVoices();
    console.log("Available voices:", voices.map(v => v.name + " - " + v.lang));

    let selectedVoice = null;

    if (language === "ur-PK") {
      selectedVoice =
        voices.find(v => v.lang === "ur-PK") ||
        voices.find(v => v.lang === "ur") ||
        voices.find(v => v.name.toLowerCase().includes("urdu")) ||
        voices.find(v => v.lang === "hi-IN") ||
        voices.find(v => v.name.toLowerCase().includes("hindi")) ||
         voices.find(v => v.lang.startsWith("en"))|| voices[0];

      utterance.lang = selectedVoice?.lang || "ur-PK";
    } else {
      selectedVoice =
        voices.find(v => v.name.includes("Google US English")) ||
        voices.find(v => v.lang === "en-US") ||
        voices[0];

      utterance.lang = "en-US";
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
      console.log("Using voice:", selectedVoice.name, selectedVoice.lang);
    }

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (e) => {
      console.error("Speech error:", e);
      setSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  if (window.speechSynthesis.getVoices().length > 0) {
    trySpeak();
  } else {
    window.speechSynthesis.onvoiceschanged = trySpeak;
  }
};

  return (
    <div style={s.overlay}>
      <div style={s.modal}>
        <div style={s.header}>
          <span style={s.title}>🎙️ Voice Chat</span>
          <button style={s.closeBtn} onClick={() => {
            window.speechSynthesis.cancel();
            try { recognitionRef.current.abort(); } catch {}
            onClose();
          }}>✕</button>
        </div>

        <div style={s.chatArea}>
          {messages.length === 0 && (
            <div style={s.hint}>
              <div style={s.micIcon}>🎙️</div>
              <p style={s.hintText}>Press Speak and talk to Hammad AI</p>
              <p style={s.hintSub}>Press Stop & Send when done talking</p>
              <p style={s.hintSub}>Chrome browser required</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} style={{
              ...s.msg,
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              background: msg.role === "user" ? "#4f46e5" : "#1a1a2e",
              border: msg.role === "bot" ? "0.5px solid #2a2a45" : "none"
            }}>
              <span style={s.msgRole}>{msg.role === "user" ? "You" : "🤖 Hammad AI"}</span>
              <p style={s.msgText}>
                {msg.content.substring(0, 300)}
                {msg.content.length > 300 ? "..." : ""}
              </p>
            </div>
          ))}
          {loading && (
            <div style={{ ...s.msg, background: "#1a1a2e", border: "0.5px solid #2a2a45", alignSelf: "flex-start" }}>
              <span style={s.msgRole}> Hammad AI</span>
              <p style={s.msgText}>Thinking...</p>
            </div>
          )}
        </div>

        {transcript && (
          <div style={s.transcriptBox}>
            <p style={s.transcriptLabel}>
              {listening ? "🔴 Listening..." : "You said:"}
            </p>
            <p style={s.transcriptText}>{transcript}</p>
          </div>
        )}

        <div style={s.langRow}>
          <span style={s.langLabel}>Language:</span>
          {[
            { code: "en-US", label: "🇺🇸 English" },
            { code: "ur-PK", label: "🇵🇰 اردو" }
          ].map(lang => (
            <button
              key={lang.code}
              style={{
                ...s.langBtn,
                background: language === lang.code ? "#4f46e5" : "#1a1a2e",
                border: language === lang.code ? "0.5px solid #4f46e5" : "0.5px solid #2a2a45"
              }}
              onClick={() => setLanguage(lang.code)}
            >
              {lang.label}
            </button>
          ))}
        </div>

        <div style={s.statusRow}>
          <span style={{
            ...s.status,
            color: listening ? "#f44336" : speaking ? "#4caf50" : loading ? "#ff9800" : "#555"
          }}>
            {listening ? "🔴 Listening — take pauses freely"
              : speaking ? "🔊 Bot is speaking..."
              : loading ? "⏳ Thinking..."
              : "⚪ Ready"}
          </span>
        </div>

        <div style={s.controls}>
          {!listening ? (
            <button
              style={{
                ...s.micBtn,
                background: loading || speaking ? "#333" : "#4f46e5",
                cursor: loading || speaking ? "not-allowed" : "pointer"
              }}
              onClick={startListening}
              disabled={loading || speaking}
            >
              🎙️ Speak
            </button>
          ) : (
            <button style={{ ...s.micBtn, background: "#f44336" }} onClick={stopAndSend}>
              ⏹ Stop & Send
            </button>
          )}
          <button style={s.stopBtn} onClick={() => {
            window.speechSynthesis.cancel();
            setSpeaking(false);
          }}>
            🔇 Stop Voice
          </button>
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 },
  modal: { background: "#0f0f1a", border: "0.5px solid #2a2a45", borderRadius: "16px", width: "90%", maxWidth: "500px", maxHeight: "80vh", display: "flex", flexDirection: "column", padding: "24px", gap: "14px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  title: { color: "#fff", fontSize: "18px", fontWeight: "600" },
  closeBtn: { background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: "18px" },
  chatArea: { flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", minHeight: "200px", maxHeight: "280px" },
  hint: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: "8px", padding: "20px 0" },
  micIcon: { fontSize: "40px" },
  hintText: { color: "#888", fontSize: "14px", textAlign: "center" },
  hintSub: { color: "#555", fontSize: "12px", textAlign: "center" },
  msg: { padding: "10px 14px", borderRadius: "12px", maxWidth: "85%", display: "flex", flexDirection: "column", gap: "4px" },
  msgRole: { fontSize: "11px", color: "rgba(255,255,255,0.5)" },
  msgText: { color: "#ddd", fontSize: "13px", lineHeight: "1.5", margin: 0 },
  transcriptBox: { background: "#1a1a2e", border: "0.5px solid #2a2a45", borderRadius: "8px", padding: "12px" },
  transcriptLabel: { color: "#f44336", fontSize: "11px", marginBottom: "4px" },
  transcriptText: { color: "#fff", fontSize: "14px", lineHeight: "1.5" },
  langRow: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" },
  langLabel: { color: "#888", fontSize: "13px" },
  langBtn: { padding: "6px 12px", borderRadius: "20px", color: "#fff", cursor: "pointer", fontSize: "13px" },
  statusRow: { textAlign: "center" },
  status: { fontSize: "13px" },
  controls: { display: "flex", gap: "10px" },
  micBtn: { flex: 1, padding: "14px", borderRadius: "10px", border: "none", color: "#fff", fontSize: "15px", fontWeight: "600" },
  stopBtn: { padding: "14px 16px", borderRadius: "10px", border: "0.5px solid #2a2a45", background: "#1a1a2e", color: "#aaa", cursor: "pointer", fontSize: "14px" }
};