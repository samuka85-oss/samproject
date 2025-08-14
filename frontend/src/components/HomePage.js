import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SpotifyPlayer from './SpotifyPlayer';
import SpotifySearch from './SpotifySearch';

const HomePage = ({ user, onLogout }) => {
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState({ content: '', music_mention: '', genre: '', spotify_track_id: '', spotify_track_uri: '' });
  const [genres, setGenres] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSpotifySearch, setShowSpotifySearch] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchGenres();
    fetchPosts();
  }, [selectedGenre]);

  const fetchGenres = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/genres`);
      const data = await response.json();
      setGenres(data);
    } catch (error) {
      console.error('Error fetching genres:', error);
    }
  };

  const fetchPosts = async () => {
    try {
      const url = selectedGenre 
        ? `${process.env.REACT_APP_BACKEND_URL}/api/feed?genre=${selectedGenre}`
        : `${process.env.REACT_APP_BACKEND_URL}/api/feed`;
      
      const response = await fetch(url);
      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSpotifyTrackSelect = (track) => {
    setNewPost({
      ...newPost,
      music_mention: `${track.artists} - ${track.name}`,
      spotify_track_id: track.id,
      spotify_track_uri: track.uri
    });
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    
    if (!newPost.content.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: newPost.content,
          music_mention: newPost.music_mention || null,
          genre: newPost.genre || null,
          spotify_track_id: newPost.spotify_track_id || null,
          spotify_track_uri: newPost.spotify_track_uri || null,
        }),
      });

      if (response.ok) {
        const post = await response.json();
        setPosts([post, ...posts]);
        setNewPost({ content: '', music_mention: '', genre: '', spotify_track_id: '', spotify_track_uri: '' });
      }
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'agora';
    if (minutes < 60) return `${minutes}min`;
    if (hours < 24) return `${hours}h`;
    return `${days}d`;
  };

  return (
    <div>
      {/* Navigation */}
      <nav className="navbar">
        <div className="nav-content">
          <Link to="/" className="nav-logo">jamly.space</Link>
          <div className="nav-menu">
            <Link to="/" className="nav-link">Feed</Link>
            <Link to={`/profile/${user.id}`} className="nav-link">Perfil</Link>
          </div>
          <div className="nav-user">
            <div className="user-avatar">
              {user.display_name.charAt(0)}
            </div>
            <span>{user.display_name}</span>
            <button className="logout-btn" onClick={onLogout}>
              Sair
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="main-content">
        <div className="feed-container">
          <div className="feed-main">
            {/* Create Post */}
            <div className="y2k-card create-post">
              <h2>compartilhe sua vibe ✨</h2>
              <form className="post-form" onSubmit={handleCreatePost}>
                <textarea
                  className="post-textarea"
                  placeholder="o que está rolando na sua playlist hoje? 🎵"
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  rows={4}
                />
                
                <div className="form-row">
                  <div className="input-group">
                    <label className="input-label">🎧 música que tá tocando</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        className="post-input"
                        placeholder="artista - música"
                        value={newPost.music_mention}
                        onChange={(e) => setNewPost({ ...newPost, music_mention: e.target.value })}
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSpotifySearch(true)}
                        style={{
                          background: 'linear-gradient(45deg, #1db954, #1ed760)',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.75rem',
                          color: 'white',
                          cursor: 'pointer',
                          fontWeight: '600',
                          fontSize: '0.8rem'
                        }}
                      >
                        🎵 spotify
                      </button>
                    </div>
                  </div>
                  
                  <div className="input-group">
                    <label className="input-label">🎪 gênero</label>
                    <select
                      className="post-select"
                      value={newPost.genre}
                      onChange={(e) => setNewPost({ ...newPost, genre: e.target.value })}
                    >
                      <option value="">selecione...</option>
                      {genres.map(genre => (
                        <option key={genre} value={genre}>{genre}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <button type="submit" className="post-btn">
                  postar vibe
                </button>
              </form>
            </div>

            {/* Feed */}
            <div className="feed-posts">
              {loading ? (
                <div className="y2k-card">
                  <p style={{ textAlign: 'center', color: '#64748b' }}>
                    carregando as vibes...
                  </p>
                </div>
              ) : posts.length === 0 ? (
                <div className="y2k-card">
                  <p style={{ textAlign: 'center', color: '#64748b' }}>
                    nenhuma vibe por aqui ainda... seja o primeiro! 🎵
                  </p>
                </div>
              ) : (
                posts.map(post => (
                  <div key={post.id} className="feed-post">
                    <div className="post-header">
                      <div className="post-avatar">
                        {post.display_name.charAt(0)}
                      </div>
                      <div className="post-user-info">
                        <Link 
                          to={`/profile/${post.user_id}`}
                          className="post-username"
                        >
                          {post.display_name}
                        </Link>
                        <div className="post-time">
                          @{post.username} • {formatTime(post.created_at)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="post-content">
                      {post.content}
                    </div>
                    
                    {post.music_mention && (
                      <div className="post-music">
                        <span className="music-label">🎵 tocando agora:</span>
                        <div className="music-title">{post.music_mention}</div>
                      </div>
                    )}
                    
                    {post.genre && (
                      <div className="post-genre">
                        {post.genre}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="feed-sidebar">
            <SpotifyPlayer user={user} />
            
            <div className="y2k-card genre-filter">
              <h3>filtrar por vibe</h3>
              <div className="genre-list">
                <button
                  className={`genre-btn ${selectedGenre === '' ? 'active' : ''}`}
                  onClick={() => setSelectedGenre('')}
                >
                  📡 todas as vibes
                </button>
                {genres.map(genre => (
                  <button
                    key={genre}
                    className={`genre-btn ${selectedGenre === genre ? 'active' : ''}`}
                    onClick={() => setSelectedGenre(genre)}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            <div className="y2k-card" style={{ textAlign: 'center' }}>
              <h3 style={{ color: '#8b5cf6', marginBottom: '1rem' }}>
                bem-vindo ao jamly.space! ✨
              </h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: '1.6' }}>
                uma rede social nostálgica onde a música conecta pessoas.
                compartilhe suas vibes, descubra novos sons e conecte-se com quem 
                tem o mesmo gosto musical que você! 🎵
              </p>
            </div>
          </div>
        </div>

        {/* Spotify Search Modal */}
        {showSpotifySearch && (
          <SpotifySearch
            onTrackSelect={handleSpotifyTrackSelect}
            onClose={() => setShowSpotifySearch(false)}
          />
        )}
      </div>
    </div>
  );
};

export default HomePage;