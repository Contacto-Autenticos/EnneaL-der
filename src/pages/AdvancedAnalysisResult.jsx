import React, { useEffect, useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { useNavigate, useParams } from 'react-router-dom';
import { getEnesenciaMediaUrl } from '../config/mediaConfig';
import {
  Target,
  Layers,
  TrendingUp,
  Lightbulb,
  ArrowLeft,
  Share2,
  X,
  Info,
  Quote,
  HelpCircle,
  Download,
  Loader2,
  MousePointerClick,
  Shield,
  Zap,
  Wind,
  Rocket,
  Check,
} from 'lucide-react';
import { advancedEnneagramInfo } from '../data/advancedInfo';
import { differentiationInfo } from '../data/differentiationInfo';
import { getEnneagramInfo } from '../utils/calculator';
import { exportTest360Pdf } from '../utils/test360PdfExport';
import EneagramaReportTemplate from '../components/EneagramaReportTemplate';
import '../components/Test360EspejoReport.css';
import './EneagramaUnified.css';

const splitLabel = (text = '') => {
  if (!text.includes(':')) return { lead: '', rest: text };
  const idx = text.indexOf(':');
  const rawRest = text.slice(idx + 1).trim();
  const rest = rawRest ? rawRest.charAt(0).toUpperCase() + rawRest.slice(1) : '';
  return { lead: text.slice(0, idx).trim(), rest };
};

const EnneagramRing = ({ activeType }) => {
  const radius = 180;
  const innerRadius = 150;
  const centerX = 200;
  const centerY = 200;

  const getTriadColor = (tNum) => {
    const t = parseInt(tNum, 10);
    if ([8, 9, 1].includes(t)) return '#d9483b';
    if ([2, 3, 4].includes(t)) return '#22a06b';
    if ([5, 6, 7].includes(t)) return '#2b7de9';
    return '#94a3b8';
  };

  const types = ['9', '1', '2', '3', '4', '5', '6', '7', '8'];

  return (
    <svg viewBox="0 0 400 400" className="en-adv-ring-svg" aria-hidden="true">
      {types.map((t, index) => {
        const startAngle = (index * 40 - 20) * (Math.PI / 180);
        const endAngle = ((index + 1) * 40 - 20) * (Math.PI / 180);

        const x1 = centerX + radius * Math.sin(startAngle);
        const y1 = centerY - radius * Math.cos(startAngle);
        const x2 = centerX + radius * Math.sin(endAngle);
        const y2 = centerY - radius * Math.cos(endAngle);

        const iX1 = centerX + innerRadius * Math.sin(startAngle);
        const iY1 = centerY - innerRadius * Math.cos(startAngle);
        const iX2 = centerX + innerRadius * Math.sin(endAngle);
        const iY2 = centerY - innerRadius * Math.cos(endAngle);

        const isActive = t === String(activeType);
        const color = getTriadColor(t);

        const pathData = `
          M ${iX1} ${iY1}
          L ${x1} ${y1}
          A ${radius} ${radius} 0 0 1 ${x2} ${y2}
          L ${iX2} ${iY2}
          A ${innerRadius} ${innerRadius} 0 0 0 ${iX1} ${iY1}
        `.replace(/\s+/g, ' ');

        const textRadius = (radius + innerRadius) / 2;
        const tx = centerX + textRadius * Math.sin((startAngle + endAngle) / 2);
        const ty = centerY - textRadius * Math.cos((startAngle + endAngle) / 2);

        return (
          <g key={t}>
            <path
              d={pathData}
              fill={isActive ? color : 'rgba(255, 255, 255, 0.1)'}
              stroke={isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.18)'}
              strokeWidth={isActive ? '1.8' : '1'}
            />
            <text
              x={tx}
              y={ty}
              fill={isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.55)'}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={isActive ? '18' : '14'}
              fontWeight="800"
            >
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const ScoreModal = ({ isOpen, onClose, results }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sortedResults = [...results].sort((a, b) => b.score - a.score);
  const maxScore = Math.max(1, ...results.map((r) => Number(r.score || 0)));

  return (
    <div
      className="en-ans-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="en-score-modal-title"
      onClick={onClose}
    >
      <div className="en-ans-modal-card" onClick={(e) => e.stopPropagation()}>
        <header className="en-ans-modal-head">
          <div>
            <h2 id="en-score-modal-title">Puntajes por eneatipo</h2>
            <span className="en-ans-modal-sub">Configuración detallada del análisis avanzado</span>
          </div>
          <button
            type="button"
            className="en-ans-modal-close"
            aria-label="Cerrar puntajes"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <div className="en-ans-modal-body">
          <div className="en-det-list">
            {sortedResults.map((res, index) => {
              const isTop3 = index < 3;
              const pct = Math.max((Number(res.score || 0) / maxScore) * 100, 4);
              return (
                <div
                  key={res.type}
                  className={`en-det-row ${isTop3 ? 'is-top' : ''} ${index === 0 ? 'is-first' : ''}`}
                >
                  <div className="en-det-label">
                    <img
                      src={`/test-eneagrama/eneatipo-${res.type}.png`}
                      alt={`Eneatipo ${res.type}`}
                      className="en-det-coin-mini"
                    />
                    <div className="en-det-meta">
                      <span className="en-det-type">Tipo {res.type}</span>
                      <span className="en-det-name">{res.name}</span>
                    </div>
                  </div>
                  <div className="en-det-bar-track">
                    <div
                      className={`en-det-bar-fill ${isTop3 ? 'is-top' : ''}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="en-det-score">{res.score} pts</div>
                </div>
              );
            })}
          </div>
        </div>

        <footer className="en-ans-modal-foot">
          <button type="button" className="en-det-btn-back" onClick={onClose}>
            <ArrowLeft size={16} /> Regresar
          </button>
        </footer>
      </div>
    </div>
  );
};

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('enneagramUser');
    if (raw && raw !== 'undefined') return JSON.parse(raw);
  } catch {
    // ignorar
  }
  return null;
};

const readStoredBasicResult = () => {
  try {
    const raw = localStorage.getItem('enneagramResult');
    if (raw && raw !== 'undefined') return JSON.parse(raw);
  } catch {
    // ignorar
  }
  return null;
};

const getAdjacentWings = (tNum) => {
  const n = parseInt(tNum, 10);
  if (!n || n < 1 || n > 9) return [];
  const prev = n === 1 ? 9 : n - 1;
  const next = n === 9 ? 1 : n + 1;
  return [String(prev), String(next)];
};

const AdvancedAnalysisResult = ({ result, user: propUser }) => {
  const navigate = useNavigate();
  const { type: urlType } = useParams();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingKit, setIsDownloadingKit] = useState(false);
  const [hasPaidForKit, setHasPaidForKit] = useState(false);
  const [showAdvancedProgram, setShowAdvancedProgram] = useState(true);
  const [localResult, setLocalResult] = useState(null);
  const [storedUser] = useState(readStoredUser);
  const [storedBasicResult] = useState(readStoredBasicResult);

  const shareRef = useRef(null);
  const reportTemplateRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (localStorage.getItem('hasPaidForKit') === 'true') {
      setHasPaidForKit(true);
    }
    const hideProgram = localStorage.getItem('hideAdvancedProgram') === 'true';
    const isPartner = localStorage.getItem('partner_source');
    if (hideProgram || isPartner) {
      setShowAdvancedProgram(false);
    }
    if (!result) {
      const stored = localStorage.getItem('enneagramAdvancedResult');
      if (stored) {
        try {
          setLocalResult(JSON.parse(stored));
        } catch (e) {
          console.error('Error parsing stored advanced result', e);
        }
      }
    }
  }, [result]);

  const activeResult = result || localResult;
  const type = urlType || activeResult?.confirmedType;
  const effectiveUser = propUser || storedUser || null;
  const userName = effectiveUser?.name || '';

  useEffect(() => {
    const prevTitle = document.title;
    if (type && advancedEnneagramInfo[type]) {
      document.title = `Eneatipo ${type} · Análisis Avanzado | Auténticos`;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [type]);

  if (!type || !advancedEnneagramInfo[type]) {
    return (
      <div
        className="t360-report-page"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No se encontraron resultados</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Realiza primero el análisis avanzado para ver tu informe completo.
          </p>
          <button
            type="button"
            className="t360-espejo-print-btn"
            style={{ marginTop: 0 }}
            onClick={() => navigate('/eneagrama')}
          >
            Ir al inicio
          </button>
        </div>
      </div>
    );
  }

  const details = advancedEnneagramInfo[type];
  const basicInfo = getEnneagramInfo(type);
  const displayResult = activeResult || {
    confirmedType: type,
    winner: { type, name: basicInfo.name, image: basicInfo.image },
  };
  const winner = {
    ...displayResult.winner,
    image: displayResult.winner?.image || basicInfo.image,
    name: displayResult.winner?.name || basicInfo.name,
  };

  const advRivals = (activeResult?.results || [])
    .filter((r) => String(r.type) !== String(type))
    .sort((a, b) => Number(b.score || 0) - Number(a.score || 0))
    .slice(0, 2);

  const basicRivals = (storedBasicResult?.enneatypes || [])
    .filter((e) => String(e.type) !== String(type))
    .slice(0, 2)
    .map((e) => ({ type: String(e.type), score: e.score }));

  const hasScoredRivals = advRivals.length > 0 || basicRivals.length > 0;
  const rivals =
    advRivals.length > 0
      ? advRivals
      : basicRivals.length > 0
      ? basicRivals
      : getAdjacentWings(type).map((w) => ({ type: w }));

  const hasScores = Array.isArray(activeResult?.results) && activeResult.results.length > 0;
  const coinSrc = `/test-eneagrama/eneatipo-${type}.png`;
  const fechaFormateada = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const metaParts = [userName, fechaFormateada].filter(Boolean);

  const growth = splitLabel(details.paths?.growth || '');
  const stress = splitLabel(details.paths?.stress || '');
  const pathMsg = splitLabel(details.paths?.msg || '');

  const handleDownloadPDF = async () => {
    if (!reportTemplateRef.current || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await exportTest360Pdf(reportTemplateRef.current, `Reporte-Eneatipo-${type}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('No pudimos generar el reporte PDF en este momento. Intenta de nuevo.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadExecutiveKit = async () => {
    if (isDownloadingKit) return;
    setIsDownloadingKit(true);
    const fileUrl = getEnesenciaMediaUrl(`pdfs/Plan-de-Accion-Eneatipo-${type}.pdf`);
    const fileName = `Plan-de-Accion-Eneatipo-${type}.pdf`;
    try {
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloadingKit(false);
    }
  };

  const handleShare = async () => {
    if (!shareRef.current) return;
    try {
      const canvas = await html2canvas(shareRef.current, {
        backgroundColor: '#ffffff',
        scale: 2.5,
        useCORS: true,
      });
      const imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const imageFile = new File([imageBlob], `mi-perfil-autentico-${type}.png`, { type: 'image/png' });
      const shareData = {
        title: `Mi Perfil Auténtico: Eneatipo ${type}`,
        text: `He completado mi análisis avanzado de Eneagrama. Soy Eneatipo ${type} - ${winner.name}.\n\nDescubre el tuyo en https://enesencia.autenticos.co`,
        files: [imageFile],
      };

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
        await navigator.share(shareData);
      } else {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `mi-perfil-autentico-${type}.png`;
        link.click();
        alert('La imagen se descargó para que puedas compartirla.');
      }
    } catch (error) {
      console.error('Error sharing image:', error);
      const text = `He completado mi análisis avanzado de Eneagrama. Soy Eneatipo ${type} - ${winner.name}.\n\nDescubre el tuyo en https://enesencia.autenticos.co`;
      if (navigator.share) {
        navigator.share({ title: `Mi Perfil Auténtico: Eneatipo ${type}`, text }).catch(() => {});
      } else {
        navigator.clipboard?.writeText(text);
        alert('Texto copiado al portapapeles.');
      }
    }
  };

  return (
    <div className="t360-report-page">
      {/* Cabecera ejecutiva */}
      <header className="t360-report-header en-report-header">
        <div className="t360-report-header-inner en-report-header-inner en-adv-header-inner">
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE ENEAGRAMA · ANÁLISIS AVANZADO</span>

          <div
            className={`en-adv-ring-stage ${hasScores ? 'is-clickable' : ''}`}
            onClick={() => hasScores && setIsModalOpen(true)}
            role={hasScores ? 'button' : undefined}
            tabIndex={hasScores ? 0 : undefined}
            onKeyDown={(e) => {
              if (hasScores && (e.key === 'Enter' || e.key === ' ')) setIsModalOpen(true);
            }}
            title={hasScores ? 'Ver puntajes detallados' : undefined}
          >
            <EnneagramRing activeType={type} />
            <img
              src={coinSrc}
              alt={`Moneda Eneatipo ${type}`}
              className="en-adv-ring-coin"
              crossOrigin="anonymous"
              onError={(e) => {
                e.currentTarget.src = basicInfo.image || '/marca/logo-moneda.png';
              }}
            />
          </div>

          {hasScores && (
            <p className="en-adv-ring-hint" onClick={() => setIsModalOpen(true)}>
              <MousePointerClick size={14} /> Ver puntajes detallados
            </p>
          )}

          <div className="en-adv-title-lockup">
            <h1>
              Tu perfil es <span>Eneatipo {type}</span>
            </h1>
            <p className="en-adv-hero-subtitle">{winner.name}</p>
          </div>
          <p className="t360-report-date">{metaParts.join(' · ')}</p>

          <div className="en-adv-hero-actions no-print">
            <button
              type="button"
              className="t360-espejo-print-btn"
              style={{ marginTop: 0 }}
              disabled={isDownloadingPdf}
              onClick={handleDownloadPDF}
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 size={16} className="t360-spin" /> Generando PDF...
                </>
              ) : (
                <>
                  <Download size={16} /> Descargar PDF
                </>
              )}
            </button>
            <button
              type="button"
              className="en-adv-btn-share-hero"
              onClick={handleShare}
            >
              <Share2 size={15} /> Compartir
            </button>
          </div>
        </div>
      </header>

      <main className="t360-report-main">
        {/* 1. Comprendiendo tu eneatipo (descripción breve + frase interna) */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <Info size={18} />
            <h3>Comprendiendo tu eneatipo</h3>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '0.94rem', color: '#334155', lineHeight: 1.62 }}>
            {details.description}
          </p>
          <div className="en-adv-quote-box">
            <Quote size={18} />
            <p>
              <strong>Frase interna que suele repetirse:</strong> “{details.phrase}”
            </p>
          </div>
        </section>

        {/* 2. Motivaciones centrales */}
        <section className="t360-section-card">
          <div className="t360-card-head" style={{ marginBottom: 14 }}>
            <Target size={18} />
            <h3>Motivaciones centrales</h3>
          </div>
          <div className="en-adv-grid-2">
            <div className="en-adv-subcard">
              <span className="en-adv-subcard-label">Miedo básico</span>
              <p>{details.motivations?.fear}</p>
            </div>
            <div className="en-adv-subcard">
              <span className="en-adv-subcard-label">Deseo básico</span>
              <p>{details.motivations?.desire}</p>
            </div>
          </div>
          <p className="en-adv-prose-note">{details.motivations?.msg}</p>
        </section>

        {/* 3. Tu estructura */}
        <section className="t360-section-card">
          <div className="t360-card-head" style={{ marginBottom: 14 }}>
            <Layers size={18} />
            <h3>Tu estructura</h3>
          </div>
          <div className="en-adv-triad-list">
            {[
              ['Centro de inteligencia', details.triads?.center],
              ['Buscas', details.triads?.seeking],
              ['Estrategia relacional', details.triads?.social],
              ['Emoción base', details.triads?.coping],
            ].map(([label, val]) => (
              <div key={label} className="en-adv-triad-row">
                <span className="en-adv-triad-key">{label}</span>
                <span className="en-adv-triad-val">{val}</span>
              </div>
            ))}
          </div>
          {details.triads?.desc && <p className="en-adv-prose-note">{details.triads.desc}</p>}
        </section>

        {/* 4. Diferenciación frente a rivales (avanzado, básico o alas de referencia) */}
        {rivals.length > 0 && (
          <section className="t360-section-card">
            <div className="t360-card-head">
              <HelpCircle size={18} />
              <h3>Análisis de diferenciación</h3>
            </div>
            <p style={{ margin: '6px 0 14px', fontSize: '0.9rem', color: '#475569', lineHeight: 1.55 }}>
              {hasScoredRivals ? (
                <>
                  Es común que tu perfil muestre rasgos de otros eneatipos. Aquí ves por qué <strong>no</strong> eres los otros dos tipos que estuvieron cerca en tu puntaje:
                </>
              ) : (
                <>
                  Es común que tu perfil comparta rasgos visibles con sus eneatipos vecinos. Aquí ves por qué <strong>no</strong> eres los dos tipos más cercanos a tu estructura:
                </>
              )}
            </p>
            <div className="en-adv-grid-2">
              {rivals.map((rival) => (
                <div key={rival.type} className="en-adv-diff-card">
                  <div className="en-adv-diff-head">
                    <span className="en-adv-diff-badge is-win">T{type}</span>
                    <span className="en-adv-diff-vs">vs</span>
                    <span className="en-adv-diff-badge is-rival">T{rival.type}</span>
                  </div>
                  <div className="en-adv-diff-body">
                    <h4>¿Por qué no Eneatipo {rival.type}?</h4>
                    <p>
                      {differentiationInfo[type]?.[rival.type] ||
                        `Aunque compartes intensidad con el tipo ${rival.type}, tu motivación profunda de ${winner.name} prevalece.`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. Dinámica de crecimiento */}
        <section className="t360-section-card">
          <div className="t360-card-head" style={{ marginBottom: 14 }}>
            <TrendingUp size={18} />
            <h3>Dinámica de crecimiento</h3>
          </div>
          <div className="en-adv-path-item">
            <span className="en-adv-path-badge is-growth">
              <TrendingUp size={15} />
            </span>
            <p>
              <strong>{growth.lead || 'En crecimiento'}:</strong> {growth.rest}
            </p>
          </div>
          <div className="en-adv-path-item">
            <span className="en-adv-path-badge is-stress">
              <TrendingUp size={15} style={{ transform: 'rotate(180deg)' }} />
            </span>
            <p>
              <strong>{stress.lead || 'En estrés'}:</strong> {stress.rest}
            </p>
          </div>
          <div className="en-adv-quote-box">
            <p style={{ fontStyle: 'normal' }}>
              <strong>{pathMsg.lead || 'En tu mejor estado'}:</strong>{' '}
              <span style={{ whiteSpace: 'pre-line' }}>{pathMsg.rest}</span>
            </p>
          </div>
        </section>

        {/* 6. Patrón automático en 5 pasos */}
        {details.automaticPattern && (
          <section className="t360-section-card">
            <div className="t360-card-head" style={{ marginBottom: 14 }}>
              <Zap size={18} />
              <h3>Tu patrón automático en 5 pasos</h3>
            </div>
            <div className="en-adv-grid-2">
              <div className="en-adv-subcard is-risk">
                <h4>Lo que más te activa</h4>
                <ul className="en-adv-list">
                  {(details.automaticPattern.activators || []).map((item, idx) => (
                    <li key={idx}>
                      <span className="en-adv-dot is-red" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="en-adv-subcard is-info">
                <h4>Ante lo inesperado, sueles</h4>
                <ul className="en-adv-list">
                  {(details.automaticPattern.responses || []).map((item, idx) => (
                    <li key={idx}>
                      <span className="en-adv-dot is-blue" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* 7. Impacto en el cuerpo */}
        {details.bodyImpact && (
          <section className="t360-section-card">
            <div className="t360-card-head">
              <Wind size={18} />
              <h3>Impacto en el cuerpo</h3>
            </div>
            <p style={{ margin: '6px 0 12px', fontSize: '0.9rem', color: '#475569', lineHeight: 1.55 }}>
              {details.bodyImpact.intro}
            </p>
            <ul className="en-adv-list">
              {(details.bodyImpact.items || []).map((item, idx) => (
                <li key={idx}>
                  <span className="en-adv-dot" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 8. Estilo de liderazgo */}
        {details.leadershipStyle && (
          <section className="t360-section-card">
            <div className="t360-card-head" style={{ marginBottom: 14 }}>
              <Shield size={18} />
              <h3>Tu estilo de liderazgo</h3>
            </div>
            <div className="en-adv-grid-2">
              <div className="en-adv-subcard is-strength">
                <h4>Fortalezas</h4>
                <ul className="en-adv-list">
                  {(details.leadershipStyle.strengths || []).map((item, idx) => (
                    <li key={idx}>
                      <Check size={15} style={{ color: '#2b7a62', flexShrink: 0, marginTop: 3 }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="en-adv-subcard is-risk">
                <h4>Riesgos</h4>
                <ul className="en-adv-list">
                  {(details.leadershipStyle.risks || []).map((item, idx) => (
                    <li key={idx}>
                      <span className="en-adv-dot is-red" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {details.leadershipStyle.footer && (
              <p className="en-adv-prose-note" style={{ fontStyle: 'italic', textAlign: 'center' }}>
                {details.leadershipStyle.footer}
              </p>
            )}
          </section>
        )}

        {/* 9. Consejos para el liderazgo */}
        {details.leadership && (
          <section className="t360-section-card">
            <div className="t360-card-head" style={{ marginBottom: 14 }}>
              <Lightbulb size={18} />
              <h3>Consejos para el liderazgo</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {details.leadership.map((item, idx) => (
                <div key={idx} className="en-adv-advice-item">
                  <span className="en-adv-advice-num">{idx + 1}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 10. Plan de Acción (si ya lo compró) u Order Bump ($15.000 COP) */}
        {hasPaidForKit ? (
          <section className="t360-cta-360-card no-print">
            <span className="t360-cta-eyebrow">PLAN DE ACCIÓN DESBLOQUEADO</span>
            <h2>Tu Plan de Acción — Eneatipo {type}</h2>
            <p>
              Informe de 13 páginas con plan de implementación de 30 días, matriz de decisiones y protocolos bajo presión.
            </p>
            <button
              type="button"
              className="en-cta-btn"
              disabled={isDownloadingKit}
              onClick={handleDownloadExecutiveKit}
            >
              {isDownloadingKit ? (
                <>
                  <Loader2 size={17} className="t360-spin" /> Preparando documento...
                </>
              ) : (
                <>
                  <Download size={17} /> Descargar mi Plan de Acción
                </>
              )}
            </button>
          </section>
        ) : (
          <section className="en-adv-bump-card no-print">
            <div className="en-adv-bump-media">
              <img src="/test-eneagrama/Portada - Plan de Acción-1.jpg" alt="Plan de Acción" />
              <span className="en-adv-bump-badge">Opcional · Plan de acción</span>
            </div>
            <div className="en-adv-bump-body">
              <h3>Convierte tu resultado en un Plan de Acción</h3>
              <p>Aplica tu perfil en decisiones estratégicas concretas durante los próximos 30 días.</p>
              <ul className="en-adv-bump-benefits">
                <li><Check size={15} /> Plan de implementación de 30 días</li>
                <li><Check size={15} /> Matriz de decisiones estratégicas</li>
                <li><Check size={15} /> Protocolo bajo presión</li>
                <li><Check size={15} /> Guía para conversaciones difíciles</li>
              </ul>
              <div className="en-adv-bump-price-row">
                <span className="en-adv-price-old">$30.000</span>
                <span className="en-adv-price-now">$15.000</span>
                <span className="en-adv-price-cur">COP</span>
              </div>
              <button
                type="button"
                className="en-cta-btn"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => navigate('/eneagrama-payment?mode=plan')}
              >
                Adquirir mi Plan de Acción
              </button>
            </div>
          </section>
        )}

        {/* 11. Programa Genuinos */}
        {showAdvancedProgram && (
          <section className="t360-cta-360-card no-print">
            <span className="t360-cta-eyebrow">PROGRAMA AVANZADO · AUTÉNTICOS</span>
            <h2>Transforma tu patrón de personalidad</h2>
            <p>
              Aprende a utilizar tu eneatipo para mejorar tu toma de decisiones y liderar con propósito en el Programa Genuinos.
            </p>
            <button
              type="button"
              className="en-cta-btn"
              onClick={() => navigate('/programa-genuinos')}
            >
              Explorar el programa <Rocket size={17} />
            </button>
          </section>
        )}

        {/* 12. Acciones finales */}
        <div className="en-secondary-actions no-print">
          <button
            type="button"
            className="en-btn-email"
            disabled={isDownloadingPdf}
            onClick={handleDownloadPDF}
          >
            {isDownloadingPdf ? <Loader2 size={16} className="t360-spin" /> : <Download size={16} />}
            Descargar reporte PDF
          </button>
          <button
            type="button"
            className="en-det-btn-back"
            onClick={() => navigate('/eneagrama')}
          >
            <ArrowLeft size={16} /> Volver al inicio
          </button>
        </div>
      </main>

      {hasScores && (
        <ScoreModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          results={activeResult.results}
        />
      )}

      {/* Tarjeta oculta limpia para compartir imagen en redes */}
      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <div ref={shareRef} className="en-adv-share-card">
          <div style={{ textAlign: 'center', marginBottom: 18 }}>
            <img src="/marca/logo-azul.png" alt="Auténticos" style={{ height: 24, marginBottom: 12 }} />
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#9c7a12', textTransform: 'uppercase' }}>
              Análisis Avanzado · Eneagrama
            </div>
            <h2 style={{ margin: '6px 0 2px', fontSize: 22, fontWeight: 800, color: '#002d44' }}>
              Tu perfil es Eneatipo {type}
            </h2>
            <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 600, color: '#9c7a12' }}>
              {winner.name}
            </p>
            {userName && <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>{userName}</p>}
            <img
              src={coinSrc}
              alt={`Eneatipo ${type}`}
              crossOrigin="anonymous"
              style={{
                width: 148,
                height: 148,
                objectFit: 'contain',
                margin: '16px auto 0',
                display: 'block',
              }}
            />
          </div>
          <div style={{ background: '#002d44', color: '#ffffff', padding: '16px 18px', borderRadius: 12, borderLeft: '4px solid #ddbe3d', marginBottom: 12 }}>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55 }}>{details.description}</p>
          </div>
          <div style={{ background: '#fffbeb', color: '#002d44', padding: '12px 16px', borderRadius: 12, borderLeft: '4px solid #c9a227' }}>
            <p style={{ margin: 0, fontSize: 12.5, fontStyle: 'italic' }}>“{details.phrase}”</p>
          </div>
        </div>
      </div>

      {/* Plantilla PDF offscreen (sin parpadeo visual) */}
      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <EneagramaReportTemplate
          ref={reportTemplateRef}
          type={type}
          details={details}
          winner={winner}
          rivals={rivals}
          user={effectiveUser || {}}
        />
      </div>
    </div>
  );
};

export default AdvancedAnalysisResult;
