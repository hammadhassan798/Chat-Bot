import { useState } from "react";
import axios from "axios";

export default function Register({ onRegister }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !password.trim() || !confirm.trim()) {
      setError("Please fill in all fields");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await axios.post("http://localhost:8000/register", { username, password });
      onRegister("login");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed");
    }
    setLoading(false);
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>😎</div>
        <h1 style={s.title}>Create account</h1>
        <p style={s.subtitle}>JoinHammad  AI Chatbot today</p>

        {error && <div style={s.error}>{error}</div>}

        <div style={s.field}>
          <label style={s.label}>Username</label>
          <input
            style={s.input}
            placeholder="Choose a username"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
        </div>

        <div style={s.field}>
          <label style={s.label}>Password</label>
          <input
            style={s.input}
            placeholder="Choose a password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>

        <div style={s.field}>
          <label style={s.label}>Confirm Password</label>
          <input
            style={s.input}
            placeholder="Repeat your password"
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleRegister()}
          />
        </div>

        <button style={s.btn} onClick={handleRegister} disabled={loading}>
          {loading ? "Creating account..." : "Register →"}
        </button>

        <p style={s.switchText}>
          Already have an account?{" "}
          <span style={s.link} onClick={() => onRegister("login")}>
            Login here
          </span>
        </p>
      </div>
    </div>
  );
}

const s = {
  page: {
    display: "flex", justifyContent: "center",
    alignItems: "center", height: "100vh",
    background: "#050508", position: "relative", overflow: "hidden"
  },
  card: {
    background: "rgba(8,8,15,0.9)",
    border: "0.5px solid rgba(124,58,237,0.3)",
    padding: "40px", borderRadius: "16px",
    width: "100%", maxWidth: "400px",
    display: "flex", flexDirection: "column", gap: "16px",
    backdropFilter: "blur(20px)",
    position: "relative", zIndex: 1
  },
  logo: { fontSize: "40px", textAlign: "center" },
  title: { color: "#e2e8f0", textAlign: "center", fontSize: "22px", fontWeight: "600" },
  subtitle: { color: "#475569", textAlign: "center", fontSize: "14px" },
  error: {
    background: "rgba(239,68,68,0.1)", color: "#f87171",
    padding: "10px 14px", borderRadius: "8px",
    fontSize: "13px", border: "0.5px solid rgba(239,68,68,0.3)"
  },
  field: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { color: "#64748b", fontSize: "13px" },
  input: {
    padding: "12px 14px", borderRadius: "8px",
    border: "0.5px solid rgba(124,58,237,0.3)",
    background: "rgba(5,5,8,0.8)",
    color: "#e2e8f0", fontSize: "14px", outline: "none"
  },
  btn: {
    padding: "13px", borderRadius: "8px", border: "none",
    background: "linear-gradient(135deg,#7c3aed,#0284c7)",
    color: "#fff", fontSize: "15px",
    cursor: "pointer", fontWeight: "600", marginTop: "4px"
  },
  switchText: { color: "#475569", textAlign: "center", fontSize: "13px" },
  link: { color: "#a78bfa", cursor: "pointer", fontWeight: "600" }
};