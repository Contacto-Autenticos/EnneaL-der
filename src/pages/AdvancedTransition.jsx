import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import './Test360Espejo.css';
import './EneagramaUnified.css';

const CHECKLIST_ITEMS = [
  'Analizando patrones de decisión',
  'Identificando motivaciones dominantes',
  'Detectando dinámicas de reacción',
  'Calculando tu perfil de crecimiento',
];

const AdvancedTransition = () => {
  const [progress, setProgress] = useState(0);
  const [visibleCount, setVisibleCount] = useState(0);
  const [statusText, setStatusText] = useState('Procesando tus respuestas...');
  const navigate = useNavigate();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Analizando tu perfil | Auténticos';
    window.scrollTo(0, 0);

    // Total 4 segundos (3 s de barra + 1 s de cierre)
    const duration = 3000;
    const totalTime = 4000;
    const interval = 50;
    const step = 100 / (duration / interval);

    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + step;
        if (next >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return next;
      });
    }, interval);

    const itemTimers = CHECKLIST_ITEMS.map((_, idx) =>
      setTimeout(() => setVisibleCount(idx + 1), Math.round(((idx + 1) / CHECKLIST_ITEMS.length) * duration))
    );

    const statusTimer = setTimeout(() => {
      setStatusText('Hemos detectado un patrón dominante en tu perfil.');
    }, 3100);

    const redirectTimer = setTimeout(() => {
      navigate('/eneagrama-result-intro');
    }, totalTime);

    return () => {
      document.title = prevTitle;
      clearInterval(progressTimer);
      itemTimers.forEach((t) => clearTimeout(t));
      clearTimeout(statusTimer);
      clearTimeout(redirectTimer);
    };
  }, [navigate]);

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
      </div>

      <main className="t360-main" style={{ justifyContent: 'center' }}>
        <div className="en-trans-card t360-step-animate">
          <img
            src="/test-eneagrama/eneagrama_gold.png"
            alt="Eneagrama"
            className="en-trans-emblem"
          />
          <h1 className="en-trans-title">Estamos analizando tu perfil</h1>
          <p className="en-trans-sub">
            Evaluamos tus patrones de respuesta para confirmar tu eneatipo dominante.
          </p>

          <div className="en-trans-progress-head">
            <span>Progreso del análisis</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="en-trans-bar-track">
            <div className="en-trans-bar-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="en-trans-checklist">
            {CHECKLIST_ITEMS.map((item, idx) => {
              const isDone = idx < visibleCount;
              return (
                <div key={item} className={`en-trans-item ${isDone ? 'is-done' : ''}`}>
                  <span className="en-trans-dot">
                    {isDone ? <Check size={14} strokeWidth={3} /> : idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>

          <p className="en-trans-status">{statusText}</p>
        </div>
      </main>
    </div>
  );
};

export default AdvancedTransition;
