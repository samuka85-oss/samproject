import React, { useState } from 'react';

const SpotifySearch = ({ onTrackSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchTracks = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/spotify/search?q=${encodeURIComponent(query)}&limit=10`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setResults(data.tracks?.items || []);
      } else {
        console.error('Search failed');
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackSelect = (track) => {
    const trackInfo = {
      id: track.id,
      uri: track.uri,
      name: track.name,
      artists: track.artists.map(a => a.name).join(', '),
      album: track.album.name,
      image: track.album.images?.[2]?.url,
      preview_url: track.preview_url
    };
    onTrackSelect(trackInfo);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '2rem'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(236, 72, 153, 0.3)',
        borderRadius: '20px',
        padding: '2rem',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '80vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ 
            color: '#ec4899', 
            fontFamily: 'Orbitron, monospace',
            fontSize: '1.5rem',
            margin: 0
          }}>
            🎵 buscar no spotify
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(236, 72, 153, 0.5)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              color: '#ec4899',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.2rem'
            }}
          >
            ×
          </button>
        </div>

        {/* Search Input */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="digite nome da música ou artista..."
            onKeyPress={(e) => e.key === 'Enter' && searchTracks()}
            style={{
              flex: 1,
              background: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
              borderRadius: '12px',
              padding: '1rem',
              color: '#ffffff',
              fontSize: '1rem'
            }}
          />
          <button
            onClick={searchTracks}
            disabled={loading || !query.trim()}
            style={{
              background: 'linear-gradient(45deg, #1db954, #1ed760)',
              border: 'none',
              borderRadius: '12px',
              padding: '1rem 1.5rem',
              color: 'white',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading || !query.trim() ? 0.6 : 1
            }}
          >
            {loading ? '🔍' : 'buscar'}
          </button>
        </div>

        {/* Results */}
        <div style={{ 
          flex: 1, 
          overflowY: 'auto',
          maxHeight: '400px'
        }}>
          {loading ? (
            <div style={{ 
              textAlign: 'center', 
              color: '#64748b',
              padding: '2rem'
            }}>
              procurando músicas...
            </div>
          ) : results.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              color: '#64748b',
              padding: '2rem'
            }}>
              {query ? 'nenhuma música encontrada...' : 'digite algo para buscar músicas! 🎵'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {results.map((track) => (
                <div
                  key={track.id}
                  onClick={() => handleTrackSelect(track)}
                  style={{
                    background: 'rgba(139, 92, 246, 0.1)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    borderRadius: '12px',
                    padding: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.borderColor = '#ec4899';
                    e.target.style.background = 'rgba(236, 72, 153, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.borderColor = 'rgba(139, 92, 246, 0.3)';
                    e.target.style.background = 'rgba(139, 92, 246, 0.1)';
                  }}
                >
                  {track.album?.images?.[2] && (
                    <img 
                      src={track.album.images[2].url} 
                      alt={track.name}
                      style={{ 
                        width: '50px', 
                        height: '50px', 
                        borderRadius: '8px',
                        objectFit: 'cover'
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ 
                      color: '#ffffff', 
                      fontWeight: '600',
                      marginBottom: '0.3rem'
                    }}>
                      {track.name}
                    </div>
                    <div style={{ 
                      color: '#8b5cf6', 
                      fontSize: '0.9rem',
                      marginBottom: '0.2rem'
                    }}>
                      {track.artists.map(a => a.name).join(', ')}
                    </div>
                    <div style={{ 
                      color: '#64748b', 
                      fontSize: '0.8rem'
                    }}>
                      {track.album.name}
                    </div>
                  </div>
                  <div style={{
                    background: 'linear-gradient(45deg, #1db954, #1ed760)',
                    borderRadius: '8px',
                    padding: '0.5rem 1rem',
                    color: 'white',
                    fontSize: '0.8rem',
                    fontWeight: '600'
                  }}>
                    selecionar
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpotifySearch;