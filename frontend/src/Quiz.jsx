import { useState } from "react";
import axios from "axios";

export default function Quiz({ onClose }) {
  const [quiz, setQuiz] = useState([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [topic, setTopic] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  const [answers, setAnswers] = useState([]);

  const token = localStorage.getItem("token");
  const headers = { headers: { Authorization: `Bearer ${token}` } };

  const startQuiz = async () => {
  setLoading(true);
  setQuiz([]);
  setCurrent(0);
  setScore(0);
  setFinished(false);
  setAnswers([]);
  setSelected(null);
  setResult(null);
  try {
    const res = await axios.post("http://localhost:8000/generate-quiz", {
      topic: topic || "General Knowledge",
      num_questions: numQuestions,
      seed: Math.random()
    }, headers);
    setQuiz(res.data.quiz);
  } catch {
    alert("Failed to generate quiz. Please try again.");
  }
  setLoading(false);
};

  const submitAnswer = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:8000/evaluate-answer", {
        question: quiz[current].question,
        correct_answer: quiz[current].correct,
        user_answer: selected,
        options: quiz[current].options
      });
      setResult(res.data);
      if (res.data.is_correct) setScore(prev => prev + 1);
      setAnswers(prev => [...prev, {
        question: quiz[current].question,
        selected,
        correct: quiz[current].correct,
        is_correct: res.data.is_correct
      }]);
    } catch {
      alert("Failed to evaluate answer.");
    }
    setLoading(false);
  };

  const nextQuestion = () => {
    if (current + 1 >= quiz.length) {
      setFinished(true);
      saveScore();
    } else {
      setCurrent(prev => prev + 1);
      setSelected(null);
      setResult(null);
    }
  };

  const saveScore = async () => {
    try {
      await axios.post("http://localhost:8000/save-quiz-score", {
        topic: topic || "General Knowledge",
        score,
        total: quiz.length,
        percentage: Math.round((score / quiz.length) * 100)
      }, headers);
    } catch {}
  };

  return (
    <div style={s.overlay}>
      <div style={s.modal}>
        <div style={s.header}>
          <span style={s.title}>🧠 Quiz Mode</span>
          <button style={s.closeBtn} onClick={onClose}>✕</button>
        </div>

        {quiz.length === 0 && !loading && (
          <div style={s.setup}>
            <p style={s.label}>Topic (or leave empty to use uploaded PDF)</p>
            <input
              style={s.input}
              placeholder="e.g. React hooks, Python basics..."
              value={topic}
              onChange={e => setTopic(e.target.value)}
            />
            <p style={s.label}>Number of questions</p>
            <div style={s.numBtns}>
              {[3, 5, 10].map(n => (
                <button
                  key={n}
                  style={{ ...s.numBtn, background: numQuestions === n ? "#4f46e5" : "#1a1a2e" }}
                  onClick={() => setNumQuestions(n)}
                >{n}</button>
              ))}
            </div>
            <button style={s.startBtn} onClick={startQuiz}>
              Start Quiz 🚀
            </button>
          </div>
        )}

        {loading && (
          <div style={s.center}>
            <p style={s.loadingText}>
              {quiz.length === 0 ? "Generating quiz..." : "Evaluating answer..."}
            </p>
          </div>
        )}

        {quiz.length > 0 && !finished && !loading && (
          <div style={s.quizArea}>
            <div style={s.progress}>
              <span style={s.progressText}>Question {current + 1} of {quiz.length}</span>
              <span style={s.scoreText}>Score: {score}/{quiz.length}</span>
            </div>

            <div style={s.progressBar}>
              <div style={{ ...s.progressFill, width: `${((current) / quiz.length) * 100}%` }} />
            </div>

            <p style={s.question}>{quiz[current].question}</p>

            <div style={s.options}>
              {quiz[current].options.map((opt, i) => (
                <button
                  key={i}
                  style={{
                    ...s.optionBtn,
                    background: result
                      ? opt === quiz[current].correct
                        ? "#1a3a1a"
                        : opt === selected
                          ? "#3a1a1a"
                          : "#1a1a2e"
                      : selected === opt
                        ? "#2a2a5e"
                        : "#1a1a2e",
                    border: result
                      ? opt === quiz[current].correct
                        ? "0.5px solid #4caf50"
                        : opt === selected && !result.is_correct
                          ? "0.5px solid #f44336"
                          : "0.5px solid #2a2a45"
                      : selected === opt
                        ? "0.5px solid #4f46e5"
                        : "0.5px solid #2a2a45"
                  }}
                  onClick={() => !result && setSelected(opt)}
                  disabled={!!result}
                >
                  {opt}
                  {result && opt === quiz[current].correct && " ✅"}
                  {result && opt === selected && !result.is_correct && " ❌"}
                </button>
              ))}
            </div>

            {result && (
              <div style={s.explanation}>
                <p style={{ color: result.is_correct ? "#4caf50" : "#f44336", fontWeight: "600", marginBottom: "8px" }}>
                  {result.is_correct ? "✅ Correct!" : "❌ Incorrect!"}
                </p>
                <p style={s.explanationText}>{result.explanation}</p>
              </div>
            )}

            <div style={s.btnRow}>
              {!result && (
                <button style={s.submitBtn} onClick={submitAnswer} disabled={!selected}>
                  Submit Answer
                </button>
              )}
              {result && (
                <button style={s.nextBtn} onClick={nextQuestion}>
                  {current + 1 >= quiz.length ? "See Results 🎉" : "Next Question →"}
                </button>
              )}
            </div>
          </div>
        )}

        {finished && (
          <div style={s.results}>
            <div style={s.scoreCircle}>
              <span style={s.scoreNumber}>{Math.round((score / quiz.length) * 100)}%</span>
              <span style={s.scoreLabel}>Score</span>
            </div>
            <p style={s.resultText}>
              You got {score} out of {quiz.length} questions correct!
            </p>
            <p style={s.resultEmoji}>
              {score === quiz.length ? "🏆 Perfect Score!" :
               score >= quiz.length * 0.8 ? "🎉 Excellent!" :
               score >= quiz.length * 0.6 ? "👍 Good Job!" :
               "📚 Keep Studying!"}
            </p>

            <div style={s.answerReview}>
              <p style={s.reviewTitle}>Answer Review:</p>
              {answers.map((a, i) => (
                <div key={i} style={s.reviewItem}>
                  <span>{a.is_correct ? "✅" : "❌"}</span>
                  <span style={s.reviewQ}>{a.question.substring(0, 50)}...</span>
                </div>
              ))}
            </div>

            <button style={s.startBtn} onClick={() => {
              setQuiz([]);
              setTopic("");
              setFinished(false);
            }}>
              Try Another Quiz 🔄
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  overlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 },
  modal: { background: "#0f0f1a", border: "0.5px solid #2a2a45", borderRadius: "16px", width: "90%", maxWidth: "600px", maxHeight: "85vh", overflowY: "auto", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" },
  title: { color: "#fff", fontSize: "18px", fontWeight: "600" },
  closeBtn: { background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: "18px" },
  setup: { display: "flex", flexDirection: "column", gap: "12px" },
  label: { color: "#888", fontSize: "13px" },
  input: { padding: "12px", borderRadius: "8px", border: "0.5px solid #2a2a45", background: "#0d0d1a", color: "#fff", fontSize: "14px", outline: "none" },
  numBtns: { display: "flex", gap: "8px" },
  numBtn: { padding: "8px 20px", borderRadius: "8px", border: "0.5px solid #2a2a45", color: "#fff", cursor: "pointer", fontSize: "14px" },
  startBtn: { padding: "14px", borderRadius: "8px", border: "none", background: "#4f46e5", color: "#fff", fontSize: "15px", cursor: "pointer", fontWeight: "600", marginTop: "8px" },
  center: { display: "flex", justifyContent: "center", alignItems: "center", padding: "40px" },
  loadingText: { color: "#888", fontSize: "16px" },
  quizArea: { display: "flex", flexDirection: "column", gap: "16px" },
  progress: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  progressText: { color: "#888", fontSize: "13px" },
  scoreText: { color: "#4f46e5", fontSize: "13px", fontWeight: "600" },
  progressBar: { height: "4px", background: "#1a1a2e", borderRadius: "2px", overflow: "hidden" },
  progressFill: { height: "100%", background: "#4f46e5", transition: "width 0.3s" },
  question: { color: "#fff", fontSize: "16px", lineHeight: "1.6", fontWeight: "500" },
  options: { display: "flex", flexDirection: "column", gap: "8px" },
  optionBtn: { padding: "12px 16px", borderRadius: "8px", color: "#ddd", cursor: "pointer", fontSize: "14px", textAlign: "left", transition: "all 0.2s" },
  explanation: { background: "#1a1a2e", border: "0.5px solid #2a2a45", borderRadius: "8px", padding: "14px" },
  explanationText: { color: "#aaa", fontSize: "13px", lineHeight: "1.6" },
  btnRow: { display: "flex", justifyContent: "flex-end" },
  submitBtn: { padding: "12px 24px", borderRadius: "8px", border: "none", background: "#4f46e5", color: "#fff", cursor: "pointer", fontSize: "14px" },
  nextBtn: { padding: "12px 24px", borderRadius: "8px", border: "none", background: "#4f46e5", color: "#fff", cursor: "pointer", fontSize: "14px" },
  results: { display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" },
  scoreCircle: { width: "120px", height: "120px", borderRadius: "50%", background: "#4f46e5", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" },
  scoreNumber: { color: "#fff", fontSize: "28px", fontWeight: "700" },
  scoreLabel: { color: "rgba(255,255,255,0.7)", fontSize: "12px" },
  resultText: { color: "#fff", fontSize: "16px" },
  resultEmoji: { fontSize: "20px" },
  answerReview: { width: "100%", background: "#1a1a2e", borderRadius: "8px", padding: "14px", display: "flex", flexDirection: "column", gap: "8px" },
  reviewTitle: { color: "#888", fontSize: "13px", marginBottom: "4px" },
  reviewItem: { display: "flex", alignItems: "center", gap: "8px" },
  reviewQ: { color: "#aaa", fontSize: "13px" }
};