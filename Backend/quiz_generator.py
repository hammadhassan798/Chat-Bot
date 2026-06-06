from gemini import get_response
import json
import re
import random

def generate_quiz(content, num_questions=5):
    random_seed = random.randint(1, 1000)
    prompt = f"""
    Generate {num_questions} UNIQUE and DIFFERENT multiple choice questions.
    Seed: {random_seed}
    
    Content: {content[:3000]}
    
    Rules:
    - Every quiz must have completely different questions
    - Do not repeat previous questions
    - Vary the difficulty level
    - Focus on different aspects each time
    - Use seed {random_seed} to ensure uniqueness
    
    Return ONLY a JSON array, no other text:
    [
        {{
            "question": "Question text here?",
            "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
            "correct": "A) Option 1",
            "explanation": "Brief explanation why this is correct"
        }}
    ]
    """
    
    response = get_response(prompt)
    
    try:
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if json_match:
            quiz = json.loads(json_match.group())
            random.shuffle(quiz)
            return quiz
    except:
        pass
    
    return generate_fallback_quiz(content, num_questions)

def generate_fallback_quiz(content, num_questions):
    words = content.split()[:100]
    topic = " ".join(words[:5])
    return [
        {
            "question": f"What is the main topic discussed in this content?",
            "options": ["A) " + topic, "B) Something else", "C) Not mentioned", "D) All of the above"],
            "correct": "A) " + topic,
            "explanation": "This is the main topic of the provided content."
        }
    ]

def evaluate_answer(question, correct_answer, user_answer, options):
    is_correct = user_answer.strip().lower() == correct_answer.strip().lower()
    
    prompt = f"""
    Question: {question}
    Correct Answer: {correct_answer}
    User's Answer: {user_answer}
    
    Provide a brief encouraging explanation (2-3 sentences) of why the correct answer is right.
    """
    
    explanation = get_response(prompt)
    
    return {
        "is_correct": is_correct,
        "correct_answer": correct_answer,
        "explanation": explanation
    }