import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';

const ProfilePage = ({ user, onLogout }) => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [recados, setRecados] = useState([]);
  const [newRecado, setNewRecado] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');

  const isOwnProfile = user.id === userId;

  useEffect(() => {
    fetchProfileUser();
    fetchUserPosts();
    if (isOwnProfile) {
      fetchRecados();
    }
  }, [userId]);

  const fetchProfileUser = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/${userId}`);
      if (response.ok) {
        const userData = await response.json();
        setProfileUser(userData);
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      navigate('/');
    }
  };

  const fetchUserPosts = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/${userId}/posts`);
      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecados = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/user/${userId}/recados`);
      const data = await response.json();
      setRecados(data);
    } catch (error) {
      console.error('Error fetching recados:', error);
    }
  };

  const handleSendRecado = async (e) => {
    e.preventDefault();
    
    if (!newRecado.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/recados`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          to_user_id: userId,
          message: newRecado,
        }),
      });

      if (response.ok) {
        const recado = await response.json();
        setRecados([recado, ...recados]);
        setNewRecado('');
      }
    } catch (error) {
      console.error('Error sending recado:', error);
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

  if (loading || !profileUser) {
    return (
      <div>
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

        <div className="main-content">
          <div className="y2k-card">
            <p style={{ textAlign: 'center', color: '#64748b' }}>
              carregando perfil...
            </p>
          </div>
        </div>
      </div>
    );
  }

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

      {/* Profile Content */}
      <div className="profile-container">
        {/* Profile Header */}
        <div className="profile-header">
          <div className="profile-content">
            <div className="profile-avatar">
              {profileUser.display_name.charAt(0)}
            </div>
            
            <h1 className="profile-name">{profileUser.display_name}</h1>
            <p className="profile-username">@{profileUser.username}</p>
            
            {profileUser.bio && (
              <p className="profile-bio">{profileUser.bio}</p>
            )}

            <div className="profile-vibe">
              <div className="vibe-section">
                <h4>🎵 vibes musicais</h4>
                <div className="vibe-tags">
                  {profileUser.favorite_genres.map(genre => (
                    <span key={genre} className="vibe-tag">{genre}</span>
                  ))}
                </div>
              </div>
              
              {profileUser.favorite_artists.length > 0 && (
                <div className="vibe-section">
                  <h4>🎧 artistas favoritos</h4>
                  <div className="vibe-tags">
                    {profileUser.favorite_artists.map(artist => (
                      <span key={artist} className="vibe-tag">{artist}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="y2k-card">
          <div style={{ 
            display: 'flex', 
            gap: '1rem', 
            marginBottom: '2rem',
            borderBottom: '1px solid rgba(139, 92, 246, 0.2)',
            paddingBottom: '1rem'
          }}>
            <button
              onClick={() => setActiveTab('posts')}
              style={{
                background: activeTab === 'posts' ? 'linear-gradient(45deg, #ec4899, #8b5cf6)' : 'transparent',
                border: `1px solid ${activeTab === 'posts' ? '#ec4899' : 'rgba(139, 92, 246, 0.3)'}`,
                borderRadius: '12px',
                padding: '0.75rem 1.5rem',
                color: activeTab === 'posts' ? 'white' : '#8b5cf6',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'all 0.3s ease'
              }}
            >
              📝 Posts ({posts.length})
            </button>
            
            {isOwnProfile && (
              <button
                onClick={() => setActiveTab('recados')}
                style={{
                  background: activeTab === 'recados' ? 'linear-gradient(45deg, #ec4899, #8b5cf6)' : 'transparent',
                  border: `1px solid ${activeTab === 'recados' ? '#ec4899' : 'rgba(139, 92, 246, 0.3)'}`,
                  borderRadius: '12px',
                  padding: '0.75rem 1.5rem',
                  color: activeTab === 'recados' ? 'white' : '#8b5cf6',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
              >
                💌 Recados ({recados.length})
              </button>
            )}
          </div>

          {/* Posts Tab */}
          {activeTab === 'posts' && (
            <div>
              {posts.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                  {isOwnProfile ? 'você ainda não postou nenhuma vibe... 🎵' : 'nenhuma vibe postada ainda...'}
                </p>
              ) : (
                posts.map(post => (
                  <div key={post.id} className="feed-post">
                    <div className="post-header">
                      <div className="post-avatar">
                        {post.display_name.charAt(0)}
                      </div>
                      <div className="post-user-info">
                        <div className="post-username">
                          {post.display_name}
                        </div>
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
          )}

          {/* Recados Tab */}
          {activeTab === 'recados' && isOwnProfile && (
            <div className="recados-section">
              <h3 style={{ 
                color: '#ec4899', 
                marginBottom: '1.5rem',
                fontFamily: 'Orbitron, monospace',
                fontSize: '1.3rem'
              }}>
                💌 meus recados
              </h3>
              
              {recados.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                  nenhum recado ainda... peça pros amigos deixarem uma mensagem! ✨
                </p>
              ) : (
                recados.map(recado => (
                  <div key={recado.id} className="recado-item">
                    <div className="recado-from">
                      👤 {recado.from_display_name} (@{recado.from_username})
                    </div>
                    <div className="recado-message">
                      {recado.message}
                    </div>
                    <div className="recado-time">
                      {formatTime(recado.created_at)}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Send Recado Form (for other people's profiles) */}
          {!isOwnProfile && (
            <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid rgba(139, 92, 246, 0.2)' }}>
              <h3 style={{ 
                color: '#ec4899', 
                marginBottom: '1rem',
                fontFamily: 'Orbitron, monospace',
                fontSize: '1.2rem'
              }}>
                💌 deixar um recado
              </h3>
              
              <form onSubmit={handleSendRecado} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <textarea
                  value={newRecado}
                  onChange={(e) => setNewRecado(e.target.value)}
                  placeholder="deixe uma mensagem legal para esse usuário... ✨"
                  style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    borderRadius: '12px',
                    padding: '1rem',
                    color: '#ffffff',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '1rem',
                    resize: 'vertical',
                    minHeight: '100px'
                  }}
                  rows={4}
                />
                
                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(45deg, #ec4899, #8b5cf6)',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '1rem 2rem',
                    color: 'white',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    alignSelf: 'flex-start'
                  }}
                >
                  💌 enviar recado
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;