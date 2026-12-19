import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()
db = MongoClient(os.getenv("MONGO_URL", "mongodb://localhost:27017"), serverSelectionTimeoutMS=5000)[os.getenv("DB_NAME", "attendiq")]
users, classes, students, sessions, notifications, activity, audit = (
    db[n] for n in ["users", "classes", "students", "sessions", "notifications", "activity", "audit"]
)

users.create_index("email", unique=True)
students.create_index("rollKey", unique=True)
sessions.create_index([("classId", 1), ("date", 1)])
notifications.create_index([("to", 1), ("at", -1)])
