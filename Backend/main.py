from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from quiz_generator import generate_quiz, evaluate_answer
from gemini import get_response
from database import save_message, get_history, get_full_conversation, create_user, get_user, db
from pdf_handler import extract_text, get_pdf_text
from auth import hash_password, verify_password, create_access_token, decode_token
import tempfile

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

class ChatRequest(BaseModel):
    message: str
    history: list = []
    existing_content: str = None

class UserRequest(BaseModel):
    username: str
    password: str

def get_current_user(token: str = Depends(oauth2_scheme)):
    username = decode_token(token)
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token")
    return username
class QuizRequest(BaseModel):
    topic: str = None
    document_text: str = None
    num_questions: int = 5

class AnswerRequest(BaseModel):
    question: str
    correct_answer: str
    user_answer: str
    options: list

@app.post("/generate-quiz")
async def generate_quiz_route(req: QuizRequest, username: str = Depends(get_current_user)):
    pdf_text = get_pdf_text()
    source_text = pdf_text if pdf_text else req.topic
    if not source_text:
        raise HTTPException(status_code=400, detail="No content available")
    quiz = generate_quiz(source_text, req.num_questions)
    db["quizzes"].insert_one({
        "username": username,
        "topic": req.topic or "Document Quiz",
        "quiz": quiz,
        "score": 0,
        "total": len(quiz)
    })
    return {"quiz": quiz}

@app.post("/evaluate-answer")
async def evaluate_answer_route(req: AnswerRequest):
    result = evaluate_answer(req.question, req.correct_answer, req.user_answer, req.options)
    return result

@app.get("/quiz-history")
async def quiz_history(username: str = Depends(get_current_user)):
    history = list(db["quizzes"].find({"username": username}, {"_id": 0}))
    return {"history": history}

@app.post("/save-quiz-score")
async def save_quiz_score(req: dict, username: str = Depends(get_current_user)):
    db["quiz_scores"].insert_one({
        "username": username,
        "topic": req.get("topic"),
        "score": req.get("score"),
        "total": req.get("total"),
        "percentage": req.get("percentage")
    })
    return {"message": "Score saved"}

@app.post("/register")
async def register(req: UserRequest):
    hashed = hash_password(req.password)
    success = create_user(req.username, hashed)
    if not success:
        raise HTTPException(status_code=400, detail="Username already exists")
    return {"message": "User created successfully"}

@app.post("/login")
async def login(req: UserRequest):
    user = get_user(req.username)
    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": req.username})
    return {"access_token": token, "token_type": "bearer"}

@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    contents = await file.read()
    extract_text(contents)
    return {"message": "PDF uploaded successfully"}

@app.post("/chat")
async def chat(req: ChatRequest, username: str = Depends(get_current_user)):
    save_message("user", req.message, username)
    pdf_text = get_pdf_text()
    if pdf_text:
        message_with_context = f"""
        You have access to this document content:
        {pdf_text[:3000]}
        Answer this question based on the document:
        {req.message}
        """
    else:
        message_with_context = req.message
    response = get_response(message_with_context, req.history)
    save_message("bot", response, username)
    return {"response": response}

@app.post("/generate-pdf")
async def generate_pdf(req: ChatRequest):
    print("=== PDF REQUEST ===")
    print("existing_content length:", len(req.existing_content) if req.existing_content else 0)
    print("message:", req.message)

    if req.existing_content and len(req.existing_content) > 100:
        print("Using existing content")
        response_text = req.existing_content
    else:
        print("Generating new content")
        enhanced_message = f"""
        Create a comprehensive detailed document about: {req.message}
        Include clear headings, key points and detailed explanations.
        """
        response_text = get_response(enhanced_message, req.history)

    topic = req.message
    for word in ["make a pdf", "generate a pdf", "create a pdf", "make pdf",
                 "generate pdf", "create pdf", "pdf for", "pdf about",
                 "pdf that covers", "pdf of", "a pdf for", "download pdf"]:
        topic = topic.lower().replace(word, "").strip()
    topic = topic.strip().title() or "Document"

    safe_filename = topic.replace(" ", "_").replace("/", "-")[:50] + ".pdf"

    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    c = canvas.Canvas(tmp.name, pagesize=letter)
    width, height = letter
    margin = 50
    y = height - margin

    c.setFont("Helvetica-Bold", 22)
    c.drawString(margin, y, topic[:60])
    y -= 15

    c.setLineWidth(1)
    c.line(margin, y, width - margin, y)
    y -= 30

    c.setFont("Helvetica", 11)
    for line in response_text.split("\n"):
        words = line.strip()
        if not words:
            y -= 8
            continue

        if words.startswith("### "):
            c.setFont("Helvetica-Bold", 12)
            words = words.replace("### ", "").strip()
            y -= 6
        elif words.startswith("## "):
            c.setFont("Helvetica-Bold", 14)
            words = words.replace("## ", "").strip()
            y -= 8
        elif words.startswith("# "):
            c.setFont("Helvetica-Bold", 16)
            words = words.replace("# ", "").strip()
            y -= 10
        elif words.startswith("**") and words.endswith("**"):
            c.setFont("Helvetica-Bold", 11)
            words = words.replace("**", "").strip()
        else:
            c.setFont("Helvetica", 11)

        while len(words) > 90:
            c.drawString(margin, y, words[:90])
            words = words[90:]
            y -= 16
            if y < margin:
                c.showPage()
                y = height - margin
                c.setFont("Helvetica", 11)

        if words:
            c.drawString(margin, y, words)
            y -= 16

        if y < margin:
            c.showPage()
            y = height - margin
            c.setFont("Helvetica", 11)

    c.save()
    return FileResponse(
        tmp.name,
        media_type="application/pdf",
        filename=safe_filename
    )
@app.get("/conversations")
async def get_conversations(username: str = Depends(get_current_user)):
    conversations = get_full_conversation(username)
    result = []
    for i, conv in enumerate(conversations):
        if conv:
            result.append({
                "index": i,
                "preview": conv[0]["content"][:40] + "...",
                "messages": conv
            })
    return {"conversations": result}

@app.get("/history")
async def get_chat_history(username: str = Depends(get_current_user)):
    history = get_history(username)
    return {"history": history}

@app.get("/")
async def root():
    return {"message": "Chatbot backend is running!"}