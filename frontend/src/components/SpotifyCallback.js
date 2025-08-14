import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const SpotifyCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('Conectando ao Spotify...');

  useEffect(() => {
    handleSpotifyCallback();
  }, []);

  const handleSpotifyCallback = async () => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      setStatus('Erro ao conectar com Spotify. Redirecionando...');
      setTimeout(() => navigate('/'), 3000);
      return;
    }

    if (!code) {
      setStatus('Código de autorização não encontrado. Redirecionando...');
      setTimeout(() => navigate('/'), 3000);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/spotify/auth/callback?code=${code}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('spotify_access_token', data.access_token);
        if (data.refresh_token) {
          localStorage.setItem('spotify_refresh_token', data.refresh_token);
        }
        
        setStatus('Spotify conectado com sucesso! Redirecionando...');
        setTimeout(() => navigate('/'), 2000);
      } else {
        setStatus('Erro ao processar callback do Spotify. Redirecionando...');
        setTimeout(() => navigate('/'), 3000);
      }
    } catch (error) {
      console.error('Spotify callback error:', error);
      setStatus('Erro de conexão. Redirecionando...');
      setTimeout(() => navigate('/'), 3000);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <h1 className="auth-title">jamly.space</h1>
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          gap: '1.5rem'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            border: '3px solid rgba(29, 185, 84, 0.3)',
            borderTop: '3px solid #1db954',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#64748b', fontSize: '1.1rem' }}>
            {status}
          </p>
        </div>
      </div>
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SpotifyCallback;