from fastapi import FastAPI, HTTPException, Depends, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
import os
import uuid
from typing import List, Optional
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# Environment variables
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "jamly_space")
SECRET_KEY = os.getenv("SECRET_KEY", "jamly-secret-key-2025")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# FastAPI app
app = FastAPI(title="Jamly.space API", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Models
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    display_name: str
    favorite_genres: List[str] = []
    favorite_artists: List[str] = []
    bio: str = ""

class UserLogin(BaseModel):
    username: str
    password: str

class PostCreate(BaseModel):
    content: str
    music_mention: Optional[str] = None
    genre: Optional[str] = None

class RecadoCreate(BaseModel):
    to_user_id: str
    message: str

class User(BaseModel):
    id: str
    username: str
    email: str
    display_name: str
    favorite_genres: List[str]
    favorite_artists: List[str]
    bio: str
    created_at: datetime

class Post(BaseModel):
    id: str
    user_id: str
    username: str
    display_name: str
    content: str
    music_mention: Optional[str]
    genre: Optional[str]
    created_at: datetime

class Recado(BaseModel):
    id: str
    from_user_id: str
    from_username: str
    from_display_name: str
    to_user_id: str
    message: str
    created_at: datetime

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return username
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

# Routes
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "Jamly.space API is running!"}

@app.post("/api/register")
async def register(user: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"$or": [{"username": user.username}, {"email": user.email}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_password = get_password_hash(user.password)
    
    user_doc = {
        "id": user_id,
        "username": user.username,
        "email": user.email,
        "password": hashed_password,
        "display_name": user.display_name,
        "favorite_genres": user.favorite_genres,
        "favorite_artists": user.favorite_artists,
        "bio": user.bio,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": User(**user_doc)
    }

@app.post("/api/login")
async def login(user: UserLogin):
    db_user = await db.users.find_one({"username": user.username})
    if not db_user or not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": User(**db_user)
    }

@app.get("/api/me")
async def get_me(current_user: str = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@app.get("/api/user/{user_id}")
async def get_user_profile(user_id: str):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@app.post("/api/posts")
async def create_post(post: PostCreate, current_user: str = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    post_id = str(uuid.uuid4())
    post_doc = {
        "id": post_id,
        "user_id": user["id"],
        "username": user["username"],
        "display_name": user["display_name"],
        "content": post.content,
        "music_mention": post.music_mention,
        "genre": post.genre,
        "created_at": datetime.utcnow()
    }
    
    await db.posts.insert_one(post_doc)
    return Post(**post_doc)

@app.get("/api/feed")
async def get_feed(genre: Optional[str] = None, limit: int = 20):
    query = {}
    if genre:
        query["genre"] = genre
    
    cursor = db.posts.find(query).sort("created_at", -1).limit(limit)
    posts = []
    async for post in cursor:
        posts.append(Post(**post))
    
    return posts

@app.get("/api/user/{user_id}/posts")
async def get_user_posts(user_id: str, limit: int = 20):
    cursor = db.posts.find({"user_id": user_id}).sort("created_at", -1).limit(limit)
    posts = []
    async for post in cursor:
        posts.append(Post(**post))
    
    return posts

@app.post("/api/recados")
async def create_recado(recado: RecadoCreate, current_user: str = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if target user exists
    target_user = await db.users.find_one({"id": recado.to_user_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user not found")
    
    recado_id = str(uuid.uuid4())
    recado_doc = {
        "id": recado_id,
        "from_user_id": user["id"],
        "from_username": user["username"],
        "from_display_name": user["display_name"],
        "to_user_id": recado.to_user_id,
        "message": recado.message,
        "created_at": datetime.utcnow()
    }
    
    await db.recados.insert_one(recado_doc)
    return Recado(**recado_doc)

@app.get("/api/user/{user_id}/recados")
async def get_user_recados(user_id: str, limit: int = 10):
    cursor = db.recados.find({"to_user_id": user_id}).sort("created_at", -1).limit(limit)
    recados = []
    async for recado in cursor:
        recados.append(Recado(**recado))
    
    return recados

@app.get("/api/genres")
async def get_genres():
    return [
        "Rock", "Pop", "Hip Hop", "Electronic", "Indie", "Alternative",
        "R&B", "Jazz", "Classical", "Country", "Reggae", "Metal",
        "Punk", "Folk", "Blues", "Funk", "Soul", "Disco"
    ]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)