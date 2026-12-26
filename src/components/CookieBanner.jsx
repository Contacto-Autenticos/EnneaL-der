import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import './CookieBanner.css';

const CONSENT_KEY = 'autenticos_cookie_consent_v1';

function applyGoogleConsent(granted) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  const value = granted ? 'granted' : 'denied';
  gtag('consent', 'update', {
    analytics_storage: value,
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  });
}

const CookieBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved === 'accepted') {
        applyGoogleConsent(true);
      } else if (saved === 'essential') {
        applyGoogleConsent(false);
      } else {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleChoice = (choice) => {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // ignore storage errors
    }
    applyGoogleConsent(choice === 'accepted');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside className="t360-cookie-banner no-print" role="dialog" aria-label="Consentimiento de cookies">
      <div className="t360-cookie-inner">
        <div className="t360-cookie-copy">
          <span className="t360-cookie-icon" aria-hidden="true">
            <Cookie size={18} />
          </span>
          <div>
            <strong>Política de Privacidad y Cookies</strong>
            <p>
              Usamos cookies esenciales para guardar tu progreso y, solo si aceptas, cookies analíticas para mejorar la experiencia. Consulta nuestra{' '}
              <Link to="/politica-privacidad">Política de Privacidad</Link> y{' '}
              <Link to="/terminos-y-condiciones">Términos</Link>.
            </p>
          </div>
        </div>
        <div className="t360-cookie-actions">
          <button
            type="button"
            className="t360-cookie-btn-ghost"
            onClick={() => handleChoice('essential')}
          >
            Solo necesarias
          </button>
          <button
            type="button"
            className="t360-cookie-btn-accept"
            onClick={() => handleChoice('accepted')}
          >
            Aceptar todas
          </button>
        </div>
      </div>
    </aside>
  );
};

export default CookieBanner;
