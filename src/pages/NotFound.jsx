import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import './LegalPage.css';

const NotFound = () => {
  useEffect(() => {
    document.title = 'Página no encontrada (404) | Auténticos';
  }, []);

  return (
    <div className="legal-shell">
      <header className="legal-header">
        <div className="legal-header-inner">
          <Link to="/" className="legal-back-link">
            <Home size={16} /> Inicio
          </Link>
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="legal-logo" />
        </div>
      </header>

      <main className="legal-main">
        <section className="legal-card notfound-card">
          <div className="notfound-code">
            4<span>0</span>4
          </div>
          <h1 style={{ margin: '0 0 10px', color: '#002d44', fontSize: '1.35rem' }}>
            No encontramos esta página
          </h1>
          <p style={{ margin: 0, color: '#475569', fontSize: '0.92rem', lineHeight: 1.55 }}>
            Es posible que el enlace haya cambiado o no esté disponible. Puedes volver al portal principal de Auténticos para elegir tu diagnóstico.
          </p>
          <Link to="/" className="notfound-btn">
            <Home size={16} /> Volver al inicio
          </Link>
        </section>
      </main>
    </div>
  );
};

export default NotFound;
