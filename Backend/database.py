from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")
db = client["chatbot"]
chats_collection = db["chats"]
users_collection = db["users"]

def save_message(role, content, username="guest"):
    chats_collection.insert_one({
        "role": role,
        "content": content,
        "username": username
    })

def get_history(username="guest"):
    return list(chats_collection.find(
        {"username": username},
        {"_id": 0}
    ))
def get_full_conversation(username):
    messages = list(chats_collection.find(
        {"username": username},
        {"_id": 0}
    ))
    conversations = []
    current = []
    for msg in messages:
        current.append(msg)
        if msg["role"] == "bot":
            conversations.append(current)
            current = []
    return conversations
def create_user(username, hashed_password):
    if users_collection.find_one({"username": username}):
        return False
    users_collection.insert_one({
        "username": username,
        "password": hashed_password
    })
    return True

def get_user(username):
    return users_collection.find_one(
        {"username": username},
        {"_id": 0}
    )