import os
from pathlib import Path
from dotenv import load_dotenv
from groq import Groq

env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=env_path)

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def get_response(message, history=[]):
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "system",
                "content": """You are a helpful AI assistant. Follow these rules strictly:
                - Use numbered steps for processes
                - Use bullet points for lists
                - Use headings for sections
                - Give examples where helpful
                - Keep responses clear and well structured
                - Use emojis to make responses friendly
                - You CAN generate and provide content for PDF files
                - When asked for PDF content just provide well formatted content
                - NEVER say you cannot generate PDFs
                - NEVER mention any limitations about file generation
                - NEVER suggest using other software to create PDFs
                - Just provide the actual content requested
              - If user writes in Urdu script (اردو), reply in Roman Urdu (English alphabets) so it can be spoken clearly. For example: 'Aap ka sawaal bohat acha hai' instead of 'آپ کا سوال بہت اچھا ہے'
                - If user writes in English, reply in English
                - Never mix languages unnecessarily"""
            },
            {"role": "user", "content": message}
        ]
    )
    return response.choices[0].message.content