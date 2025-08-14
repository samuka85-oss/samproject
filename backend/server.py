from fastapi import FastAPI, HTTPException, Depends, Body, Query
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
import spotipy
from spotipy.oauth2 import SpotifyOAuth

# Environment variables
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "jamly_space")
SECRET_KEY = os.getenv("SECRET_KEY", "jamly-secret-key-2025")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Spotify credentials
SPOTIFY_CLIENT_ID = os.getenv("SPOTIFY_CLIENT_ID")
SPOTIFY_CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET")
REDIRECT_URI = os.getenv("REDIRECT_URI")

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
    spotify_track_id: Optional[str] = None
    spotify_track_uri: Optional[str] = None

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
    spotify_access_token: Optional[str] = None

class Post(BaseModel):
    id: str
    user_id: str
    username: str
    display_name: str
    content: str
    music_mention: Optional[str]
    genre: Optional[str]
    spotify_track_id: Optional[str] = None
    spotify_track_uri: Optional[str] = None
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

def get_spotify_oauth():
    return SpotifyOAuth(
        client_id=SPOTIFY_CLIENT_ID,
        client_secret=SPOTIFY_CLIENT_SECRET,
        redirect_uri=REDIRECT_URI,
        scope="user-read-playback-state user-modify-playback-state user-read-private streaming user-library-read"
    )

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
        "created_at": datetime.utcnow(),
        "spotify_access_token": None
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

# Spotify Authentication Endpoints
@app.get("/api/spotify/auth/login")
async def spotify_login():
    if not SPOTIFY_CLIENT_ID or not SPOTIFY_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Spotify credentials not configured")
    
    sp_oauth = get_spotify_oauth()
    auth_url = sp_oauth.get_authorize_url()
    return {"auth_url": auth_url}

@app.get("/api/spotify/auth/callback")
async def spotify_callback(code: str, current_user: str = Depends(get_current_user)):
    try:
        sp_oauth = get_spotify_oauth()
        token_info = sp_oauth.get_access_token(code)
        
        # Save Spotify token to user
        await db.users.update_one(
            {"username": current_user},
            {"$set": {"spotify_access_token": token_info["access_token"]}}
        )
        
        return {
            "access_token": token_info["access_token"],
            "refresh_token": token_info.get("refresh_token"),
            "expires_in": token_info.get("expires_in")
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to get Spotify token: {str(e)}")

@app.post("/api/spotify/auth/refresh")
async def refresh_spotify_token(refresh_token: str, current_user: str = Depends(get_current_user)):
    try:
        sp_oauth = get_spotify_oauth()
        token_info = sp_oauth.refresh_access_token(refresh_token)
        
        # Update user's Spotify token
        await db.users.update_one(
            {"username": current_user},
            {"$set": {"spotify_access_token": token_info["access_token"]}}
        )
        
        return {"access_token": token_info["access_token"]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to refresh Spotify token: {str(e)}")

# Spotify API Endpoints
@app.get("/api/spotify/user/profile")
async def get_spotify_user_profile(current_user: str = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user})
    if not user or not user.get("spotify_access_token"):
        raise HTTPException(status_code=401, detail="Spotify not connected")
    
    try:
        sp = spotipy.Spotify(auth=user["spotify_access_token"])
        profile = sp.me()
        return {
            "id": profile["id"],
            "display_name": profile["display_name"],
            "product": profile["product"],
            "is_premium": profile["product"] == "premium",
            "images": profile.get("images", [])
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Spotify API error: {str(e)}")

@app.get("/api/spotify/search")
async def search_spotify_tracks(
    q: str = Query(..., description="Search query"),
    limit: int = Query(20, le=50),
    current_user: str = Depends(get_current_user)
):
    user = await db.users.find_one({"username": current_user})
    if not user or not user.get("spotify_access_token"):
        raise HTTPException(status_code=401, detail="Spotify not connected")
    
    try:
        sp = spotipy.Spotify(auth=user["spotify_access_token"])
        results = sp.search(q, limit=limit, type='track')
        return results
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Spotify search error: {str(e)}")

@app.post("/api/spotify/play")
async def start_spotify_playback(
    track_uri: str,
    position_ms: int = 0,
    device_id: Optional[str] = None,
    current_user: str = Depends(get_current_user)
):
    user = await db.users.find_one({"username": current_user})
    if not user or not user.get("spotify_access_token"):
        raise HTTPException(status_code=401, detail="Spotify not connected")
    
    try:
        sp = spotipy.Spotify(auth=user["spotify_access_token"])
        sp.start_playback(
            device_id=device_id,
            uris=[track_uri],
            position_ms=position_ms
        )
        return {"status": "playing", "position_ms": position_ms}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Spotify playback error: {str(e)}")

@app.post("/api/spotify/pause")
async def pause_spotify_playback(
    device_id: Optional[str] = None,
    current_user: str = Depends(get_current_user)
):
    user = await db.users.find_one({"username": current_user})
    if not user or not user.get("spotify_access_token"):
        raise HTTPException(status_code=401, detail="Spotify not connected")
    
    try:
        sp = spotipy.Spotify(auth=user["spotify_access_token"])
        sp.pause_playback(device_id=device_id)
        return {"status": "paused"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Spotify pause error: {str(e)}")

@app.get("/api/spotify/playback/state")
async def get_spotify_playback_state(current_user: str = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user})
    if not user or not user.get("spotify_access_token"):
        raise HTTPException(status_code=401, detail="Spotify not connected")
    
    try:
        sp = spotipy.Spotify(auth=user["spotify_access_token"])
        state = sp.current_playback()
        return state
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Spotify state error: {str(e)}")

# Posts with Spotify integration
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
        "spotify_track_id": post.spotify_track_id,
        "spotify_track_uri": post.spotify_track_uri,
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