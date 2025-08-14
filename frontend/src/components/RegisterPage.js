import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const RegisterPage = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    display_name: '',
    bio: '',
    favorite_genres: [],
    favorite_artists: []
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [genreInput, setGenreInput] = useState('');
  const [artistInput, setArtistInput] = useState('');

  const genres = [
    'Rock', 'Pop', 'Hip Hop', 'Electronic', 'Indie', 'Alternative',
    'R&B', 'Jazz', 'Classical', 'Country', 'Reggae', 'Metal',
    'Punk', 'Folk', 'Blues', 'Funk', 'Soul', 'Disco'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (formData.favorite_genres.length === 0) {
      setError('Selecione pelo menos um gênero musical');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        onLogin(data.user, data.access_token);
      } else {
        setError(data.detail || 'Erro no cadastro');
      }
    } catch (error) {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const toggleGenre = (genre) => {
    setFormData({
      ...formData,
      favorite_genres: formData.favorite_genres.includes(genre)
        ? formData.favorite_genres.filter(g => g !== genre)
        : [...formData.favorite_genres, genre]
    });
  };

  const addArtist = () => {
    if (artistInput.trim() && !formData.favorite_artists.includes(artistInput.trim())) {
      setFormData({
        ...formData,
        favorite_artists: [...formData.favorite_artists, artistInput.trim()]
      });
      setArtistInput('');
    }
  };

  const removeArtist = (artist) => {
    setFormData({
      ...formData,
      favorite_artists: formData.favorite_artists.filter(a => a !== artist)
    });
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '600px' }}>
        <h1 className="auth-title">jamly.space</h1>
        <p className="auth-subtitle">
          crie sua conta e encontre sua tribo musical ✨
        </p>

        {error && (
          <div style={{ 
            background: 'rgba(239, 68, 68, 0.1)', 
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1rem',
            color: '#f87171',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <input
              type="text"
              className="form-input"
              placeholder="username único"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />

            <input
              type="text"
              className="form-input"
              placeholder="como quer ser chamado?"
              value={formData.display_name}
              onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
              required
            />
          </div>

          <input
            type="email"
            className="form-input"
            placeholder="seu email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />

          <input
            type="password"
            className="form-input"
            placeholder="crie uma senha"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />

          <textarea
            className="form-input"
            placeholder="conte um pouco sobre sua vibe musical... (opcional)"
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            rows={3}
            style={{ resize: 'vertical', fontFamily: 'Inter, sans-serif' }}
          />

          {/* Gêneros favoritos */}
          <div>
            <label style={{ color: '#a855f7', fontWeight: '500', marginBottom: '0.5rem', display: 'block' }}>
              🎵 suas vibes musicais (escolha pelo menos uma):
            </label>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', 
              gap: '0.5rem',
              marginBottom: '1rem'
            }}>
              {genres.map(genre => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  style={{
                    background: formData.favorite_genres.includes(genre) 
                      ? 'linear-gradient(45deg, #ec4899, #8b5cf6)' 
                      : 'rgba(139, 92, 246, 0.1)',
                    border: `1px solid ${formData.favorite_genres.includes(genre) ? '#ec4899' : 'rgba(139, 92, 246, 0.3)'}`,
                    borderRadius: '8px',
                    padding: '0.5rem',
                    color: formData.favorite_genres.includes(genre) ? 'white' : '#8b5cf6',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* Artistas favoritos */}
          <div>
            <label style={{ color: '#a855f7', fontWeight: '500', marginBottom: '0.5rem', display: 'block' }}>
              🎧 artistas que você ama (opcional):
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="digite um artista e pressione Enter"
                value={artistInput}
                onChange={(e) => setArtistInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addArtist();
                  }
                }}
                style={{ flex: 1 }}
              />
              <button
                type="button"
                onClick={addArtist}
                style={{
                  background: 'linear-gradient(45deg, #8b5cf6, #06b6d4)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.5rem 1rem',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                +
              </button>
            </div>
            {formData.favorite_artists.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {formData.favorite_artists.map(artist => (
                  <span
                    key={artist}
                    style={{
                      background: 'linear-gradient(45deg, #06b6d4, #10b981)',
                      color: 'white',
                      padding: '0.3rem 0.8rem',
                      borderRadius: '15px',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {artist}
                    <button
                      type="button"
                      onClick={() => removeArtist(artist)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        lineHeight: 1
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button 
            type="submit" 
            className="auth-btn"
            disabled={loading}
          >
            {loading ? 'criando conta...' : 'criar conta'}
          </button>
        </form>

        <div className="auth-link">
          já tem uma conta?{' '}
          <Link to="/login">faça login</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;