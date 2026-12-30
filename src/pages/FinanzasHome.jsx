import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import './FinanzasHome.css';

const FinanzasHome = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const prev = document.title;
    document.title = 'Diagnóstico Financiero | Auténticos';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="fn-scope home-container">
      <div className="home-overlay"></div>

      <button
        type="button"
        className="fn-back-portal"
        onClick={() => navigate('/')}
      >
        <ChevronLeft size={16} /> Volver al inicio
      </button>

      <div className="home-content">
        <div className="logo-container">
          <div className="logo-placeholder">
            <img src="/marca/logo-moneda.png" alt="Auténticos" className="main-logo" />
          </div>
        </div>

        <div className="cards-grid">
          <button
            className="home-card-btn dark-card"
            onClick={() => navigate('/diagnostico-financiero/nivel-1')}
          >
            <span className="card-title">Nivel 1</span>
            <span className="card-subtitle">Punto de partida</span>
          </button>

          <button
            className="home-card-btn yellow-card"
            onClick={() => navigate('/diagnostico-financiero/nivel-2')}
          >
            <span className="card-title">Nivel 2</span>
            <span className="card-subtitle">Mapa financiero</span>
          </button>

          <button
            className="home-card-btn dark-card"
            onClick={() => navigate('/diagnostico-financiero/nivel-3')}
          >
            <span className="card-title">Nivel 3</span>
            <span className="card-subtitle">Diagnóstico profundo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinanzasHome;
