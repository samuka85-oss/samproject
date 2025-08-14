import React, { useState, useEffect } from 'react';

const SpotifyPlayer = ({ user, onSpotifyConnect }) => {
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [spotifyProfile, setSpotifyProfile] = useState(null);
  const [player, setPlayer] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkSpotifyConnection();
  }, []);

  const checkSpotifyConnection = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/spotify/user/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const profile = await response.json();
        setSpotifyProfile(profile);
        setSpotifyConnected(true);
        
        if (profile.is_premium) {
          initializeSpotifyPlayer();
        }
      }
    } catch (error) {
      console.log('Spotify not connected yet');
    }
  };

  const connectSpotify = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/spotify/auth/login`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        window.location.href = data.auth_url;
      }
    } catch (error) {
      console.error('Error connecting to Spotify:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializeSpotifyPlayer = () => {
    // Load Spotify Web Playback SDK
    if (!window.Spotify) {
      const script = document.createElement('script');
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      document.body.appendChild(script);

      window.onSpotifyWebPlaybackSDKReady = () => {
        createSpotifyPlayer();
      };
    } else {
      createSpotifyPlayer();
    }
  };

  const createSpotifyPlayer = () => {
    const token = localStorage.getItem('spotify_access_token');
    if (!token) return;

    const spotifyPlayer = new window.Spotify.Player({
      name: 'Jamly.space Player',
      getOAuthToken: cb => { cb(token); },
      volume: 0.5
    });

    // Ready
    spotifyPlayer.addListener('ready', ({ device_id }) => {
      console.log('Spotify Player ready with Device ID', device_id);
      setDeviceId(device_id);
    });

    // Not Ready
    spotifyPlayer.addListener('not_ready', ({ device_id }) => {
      console.log('Spotify Player has gone offline', device_id);
      setDeviceId(null);
    });

    // Player state changed
    spotifyPlayer.addListener('player_state_changed', (state) => {
      if (!state) {
        setCurrentTrack(null);
        setIsPlaying(false);
        return;
      }

      setCurrentTrack(state.track_window.current_track);
      setIsPlaying(!state.paused);
    });

    // Connect to the player
    spotifyPlayer.connect();
    setPlayer(spotifyPlayer);
  };

  const playTrack = async (trackUri) => {
    if (!deviceId) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/spotify/play`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          track_uri: trackUri,
          device_id: deviceId,
        }),
      });
    } catch (error) {
      console.error('Error playing track:', error);
    }
  };

  const pauseTrack = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/spotify/pause`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          device_id: deviceId,
        }),
      });
    } catch (error) {
      console.error('Error pausing track:', error);
    }
  };

  const togglePlayback = () => {
    if (isPlaying) {
      pauseTrack();
    } else if (currentTrack) {
      playTrack(currentTrack.uri);
    }
  };

  if (!spotifyConnected) {
    return (
      <div className="y2k-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <h3 style={{ color: '#ec4899', marginBottom: '1rem', fontFamily: 'Orbitron, monospace' }}>
          🎵 conectar spotify
        </h3>
        <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>
          conecte sua conta do Spotify para buscar e tocar músicas reais no Jamly.space!
        </p>
        <button
          onClick={connectSpotify}
          disabled={loading}
          style={{
            background: 'linear-gradient(45deg, #1db954, #1ed760)',
            border: 'none',
            borderRadius: '12px',
            padding: '1rem 2rem',
            color: 'white',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s ease',
            fontSize: '1rem'
          }}
        >
          {loading ? 'conectando...' : '🎧 conectar spotify'}
        </button>
      </div>
    );
  }

  return (
    <div className="y2k-card">
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: currentTrack ? '1rem' : '0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'linear-gradient(45deg, #1db954, #1ed760)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: '700'
          }}>
            🎧
          </div>
          <div>
            <div style={{ color: '#1db954', fontWeight: '600' }}>
              Spotify Conectado
            </div>
            <div style={{ color: '#64748b', fontSize: '0.8rem' }}>
              {spotifyProfile?.display_name} 
              {spotifyProfile?.is_premium ? ' (Premium)' : ' (Free)'}
            </div>
          </div>
        </div>

        {spotifyProfile?.is_premium && currentTrack && (
          <button
            onClick={togglePlayback}
            style={{
              background: 'rgba(29, 185, 84, 0.1)',
              border: '1px solid #1db954',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              color: '#1db954',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.2rem'
            }}
          >
            {isPlaying ? '⏸️' : '▶️'}
          </button>
        )}
      </div>

      {currentTrack && (
        <div style={{
          background: 'rgba(29, 185, 84, 0.1)',
          border: '1px solid rgba(29, 185, 84, 0.3)',
          borderRadius: '12px',
          padding: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem'
        }}>
          {currentTrack.album?.images?.[2] && (
            <img 
              src={currentTrack.album.images[2].url} 
              alt={currentTrack.name}
              style={{ width: '50px', height: '50px', borderRadius: '8px' }}
            />
          )}
          <div style={{ flex: 1 }}>
            <div style={{ color: '#ffffff', fontWeight: '600', fontSize: '0.9rem' }}>
              {currentTrack.name}
            </div>
            <div style={{ color: '#64748b', fontSize: '0.8rem' }}>
              {currentTrack.artists?.map(artist => artist.name).join(', ')}
            </div>
          </div>
        </div>
      )}

      {!spotifyProfile?.is_premium && (
        <div style={{
          background: 'rgba(251, 191, 36, 0.1)',
          border: '1px solid rgba(251, 191, 36, 0.3)',
          borderRadius: '12px',
          padding: '1rem',
          marginTop: '1rem',
          textAlign: 'center'
        }}>
          <div style={{ color: '#f59e0b', fontSize: '0.9rem' }}>
            ⚠️ Spotify Premium necessário para tocar músicas
          </div>
        </div>
      )}
    </div>
  );
};

export default SpotifyPlayer;