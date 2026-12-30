import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Loader2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  User,
  Brain,
  HeartPulse,
  Handshake,
  Eye,
  TrendingUp,
  Zap,
  AlertCircle,
  Lightbulb,
  BarChart3,
  CheckCircle2,
  Mail,
  X,
  MousePointerClick,
  BookOpen,
  Table2,
  Compass,
  Quote,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { fascinantesQuestions } from '../data/fascinantesData';
import { calculateDomainScores, getExpertAnalysis } from '../utils/fascinantesUtils';
import {
  getBienestarLevel,
  BIENESTAR_LEVELS,
  LEVEL_READINGS,
  WHAT_YOU_SEE_PARAGRAPHS,
  WHAT_TO_DO_PARAGRAPHS,
  ACTION_STEPS,
  CLOSING_QUOTE,
} from '../data/fascinantesReportContent';
import FascinantesRadar from '../components/FascinantesRadar';
import FascinantesPdfTemplate from '../components/FascinantesPdfTemplate';
import { exportTest360Pdf, buildTest360Pdf } from '../utils/test360PdfExport';
import '../components/Test360EspejoReport.css';
import './DominiosUnified.css';

const DOMAIN_DOT_COLORS = {
  corporal: '#cc0000',
  mental: '#ff9100',
  emocional: '#c9a227',
  social: '#16a34a',
  espiritual: '#0284c7',
  financiero: '#9333ea',
};

const getDomainIcon = (domainId) => {
  switch (domainId) {
    case 'corporal':
      return <User size={16} />;
    case 'mental':
      return <Brain size={16} />;
    case 'emocional':
      return <HeartPulse size={16} />;
    case 'social':
      return <Handshake size={16} />;
    case 'espiritual':
      return <Eye size={16} />;
    case 'financiero':
      return <TrendingUp size={16} />;
    default:
      return <Zap size={16} />;
  }
};

const getAnswerLabel = (val) => {
  switch (val) {
    case 1:
      return 'Casi nunca';
    case 2:
      return 'Pocas veces';
    case 3:
      return 'A veces';
    case 4:
      return 'Con frecuencia';
    case 5:
      return 'Casi siempre';
    default:
      return '';
  }
};

const getInterpBadgeClass = (interp = '') => {
  const k = String(interp).toLowerCase();
  if (k.includes('óptimo') || k.includes('optimo') || k.includes('alto')) return 'dom-badge-high';
  if (k.includes('medio')) return 'dom-badge-mid';
  if (k.includes('bajo')) return 'dom-badge-mod';
  return 'dom-badge-low';
};

const getNivelBadgeClass = (nivel = '') => {
  if (nivel === 'ALTO') return 'dom-badge-high';
  if (nivel === 'MEDIO') return 'dom-badge-mid';
  return 'dom-badge-low';
};

const buildDemoAnswers = () => {
  const domainBase = {
    corporal: 4,
    mental: 4,
    emocional: 3,
    social: 5,
    espiritual: 4,
    financiero: 2,
  };
  const demoAnswers = {};
  fascinantesQuestions.forEach((q, idx) => {
    let v = domainBase[q.domain] || 3;
    if (idx % 5 === 0 && v < 5) v += 1;
    if (idx % 6 === 0 && v > 1) v -= 1;
    demoAnswers[q.id] = v;
  });
  return demoAnswers;
};

const readInitialResultState = (isLocalDemo) => {
  if (isLocalDemo) {
    const answers = buildDemoAnswers();
    return {
      userData: { name: 'Carlos Orozco', email: 'carlos@autenticos.co', birth_date: '1988-06-15' },
      userAnswers: answers,
      domainScores: calculateDomainScores(answers),
      hasAccess: true,
    };
  }
  try {
    const isPaid = localStorage.getItem('autodiagPaid') === 'true';
    const hasUser = localStorage.getItem('tempAutodiagUser');
    const storedAnswers = localStorage.getItem('fascinantesAnswers');
    if (!isPaid || !hasUser) {
      return { userData: null, userAnswers: {}, domainScores: [], hasAccess: false };
    }
    const parsedUser = JSON.parse(hasUser);
    if (!storedAnswers) {
      return { userData: parsedUser, userAnswers: {}, domainScores: [], hasAccess: true };
    }
    const parsedAnswers = JSON.parse(storedAnswers);
    return {
      userData: parsedUser,
      userAnswers: parsedAnswers,
      domainScores: calculateDomainScores(parsedAnswers),
      hasAccess: true,
    };
  } catch {
    return { userData: null, userAnswers: {}, domainScores: [], hasAccess: false };
  }
};

const FascinantesResult = () => {
  const navigate = useNavigate();
  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  const [initial] = useState(() => readInitialResultState(isLocalDemo));
  const [domainScores] = useState(initial.domainScores);
  const [userAnswers] = useState(initial.userAnswers);
  const [userData] = useState(initial.userData);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPdfSent, setIsPdfSent] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 600 : false
  );
  const pdfRef = useRef(null);

  useEffect(() => {
    document.title = 'Resultado · 6 Dominios | Auténticos';
    const onResize = () => setIsMobileView(window.innerWidth < 600);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isLocalDemo && !initial.hasAccess) {
      navigate('/dominios');
    }
  }, [isLocalDemo, initial.hasAccess, navigate]);

  const analysis = useMemo(() => getExpertAnalysis(domainScores), [domainScores]);

  // Guardado automático en Supabase + sincronización opcional con Odoo
  useEffect(() => {
    const saveResult = async () => {
      if (isLocalDemo) return;
      const needsSave = localStorage.getItem('fascinantes_needs_save');
      if (domainScores.length === 0 || needsSave !== 'true') return;
      if (sessionStorage.getItem('autodiag_saving_lock')) return;
      sessionStorage.setItem('autodiag_saving_lock', 'true');

      const partnerSource = localStorage.getItem('partner_source_dominios');
      const commercialName = partnerSource
        ? partnerSource.replace('alianza_dominios_', 'alianza_')
        : null;

      try {
        const { error } = await supabase.from('fascinantes_results').insert([
          {
            is_anonymous: !userData,
            full_name: userData?.name || userData?.full_name || null,
            email: userData?.email || null,
            birth_date: userData?.birth_date || null,
            profile_name: analysis?.name || 'Indefinido',
            score_corporal: domainScores.find((s) => s.id === 'corporal')?.score || 0,
            score_mental: domainScores.find((s) => s.id === 'mental')?.score || 0,
            score_emocional: domainScores.find((s) => s.id === 'emocional')?.score || 0,
            score_social: domainScores.find((s) => s.id === 'social')?.score || 0,
            score_espiritual: domainScores.find((s) => s.id === 'espiritual')?.score || 0,
            score_financiero: domainScores.find((s) => s.id === 'financiero')?.score || 0,
            user_answers: userAnswers,
            commercial_name: commercialName,
          },
        ]);

        if (error) throw error;

        localStorage.removeItem('fascinantes_needs_save');
        sessionStorage.setItem('autodiag_saved', 'true');

        try {
          await supabase.functions.invoke('odoo-integration', {
            body: {
              email: userData?.email,
              name: userData?.name || userData?.full_name,
              test_type: 'Fascinantes',
              results_summary: `${analysis?.name}: ${analysis?.insight}`,
              scores: {
                corporal: domainScores.find((s) => s.id === 'corporal')?.score || 0,
                mental: domainScores.find((s) => s.id === 'mental')?.score || 0,
                emocional: domainScores.find((s) => s.id === 'emocional')?.score || 0,
                social: domainScores.find((s) => s.id === 'social')?.score || 0,
                espiritual: domainScores.find((s) => s.id === 'espiritual')?.score || 0,
                financiero: domainScores.find((s) => s.id === 'financiero')?.score || 0,
              },
            },
          });
        } catch (odooErr) {
          console.warn('Aviso en sincronización Odoo:', odooErr);
        }
      } catch (err) {
        console.error('Error saving fascinantes result:', err);
      } finally {
        sessionStorage.removeItem('autodiag_saving_lock');
      }
    };

    if (domainScores.length > 0 && analysis) {
      saveResult();
    }
  }, [domainScores, userAnswers, userData, analysis, isLocalDemo]);

  // Envío silencioso del PDF por correo
  useEffect(() => {
    if (isLocalDemo) return;
    if (domainScores.length === 0 || !userData?.email) return;
    if (sessionStorage.getItem('fascinantes_pdf_auto_sent')) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled || !pdfRef.current) return;
      try {
        const { pdf } = await buildTest360Pdf(pdfRef.current, { scale: 1.2, quality: 0.85 });
        const pdfBase64 = pdf.output('datauristring').split(',')[1];
        const { error } = await supabase.functions.invoke('send-fascinantes-report', {
          body: {
            email: userData.email,
            name: userData.name || userData.full_name || 'Usuario',
            pdfBase64,
          },
        });
        if (!error && !cancelled) {
          setIsPdfSent(true);
          sessionStorage.setItem('fascinantes_pdf_auto_sent', 'true');
        }
      } catch (err) {
        console.warn('Aviso enviando PDF silenciosamente:', err);
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [domainScores, userData, isLocalDemo]);

  // Cerrar modal con tecla Escape
  useEffect(() => {
    if (!selectedDomain) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedDomain(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDomain]);

  if (domainScores.length === 0 || !analysis) {
    return (
      <div
        className="t360-report-page"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No encontramos un resultado</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Completa el autodiagnóstico de los 6 dominios para ver tu mapa radial y descargar tu informe en PDF.
          </p>
          <button
            type="button"
            className="t360-espejo-print-btn"
            style={{ marginTop: 0 }}
            onClick={() => navigate('/dominios')}
          >
            Ir al test <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  const userName = userData?.full_name || userData?.name || '';
  const fechaFormateada = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const metaParts = [userName, fechaFormateada].filter(Boolean);
  const orderedDomains = [...domainScores].sort((a, b) => b.score - a.score);
  const topDomainId = orderedDomains[0]?.id;
  const minScore = Math.min(...domainScores.map((s) => s.score));
  const maxScore = Math.max(...domainScores.map((s) => s.score));
  const totalScore = domainScores.reduce((sum, s) => sum + Number(s.score || 0), 0);
  const userLevel = getBienestarLevel(totalScore);
  const levelObj = BIENESTAR_LEVELS.find((l) => l.level === userLevel) || BIENESTAR_LEVELS[2];
  const currentReading = LEVEL_READINGS[userLevel] || LEVEL_READINGS[3];
  const getScoreById = (id) => domainScores.find((d) => d.id === id)?.score || 0;

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || isDownloading) return;
    try {
      setIsDownloading(true);
      const safeName = (userName || 'Reporte').trim().replace(/\s+/g, '-');
      await exportTest360Pdf(pdfRef.current, `Autodiagnostico-6-Dominios-${safeName}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de 6 Dominios:', err);
      alert('No pudimos generar el PDF en este momento. Intenta de nuevo.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRepeatTest = () => {
    localStorage.removeItem('fascinantesAnswers');
    localStorage.removeItem('fascinantesProgress');
    localStorage.removeItem('fascinantes_needs_save');
    navigate('/dominios-test');
  };

  return (
    <div className="t360-report-page">
      <header className="t360-report-header dom-report-header">
        <div className="t360-report-header-inner dom-report-header-inner">
          <img src="/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE 6 DOMINIOS</span>

          <div className="dom-hero-coin-stage">
            <div className="dom-hero-coin-halo">
              <img
                src="/Moneda_test_6_dominios/Autodiagnostico_6_dominios.webp"
                alt="Moneda conmemorativa Test de 6 Dominios"
                className="dom-hero-coin-img"
                crossOrigin="anonymous"
                width="196"
                height="196"
              />
            </div>
          </div>

          <h1>
            Tu estado es <span>{analysis.name}</span>
          </h1>
          <p className="t360-report-date">
            <strong className="dom-hero-score-text">
              Puntaje {totalScore} / 420 · Nivel {userLevel}: {levelObj.name}
            </strong>
            {metaParts.length > 0 ? ` · ${metaParts.join(' · ')}` : ''}
          </p>

          <button
            type="button"
            className="t360-espejo-print-btn no-print"
            disabled={isDownloading}
            onClick={handleDownloadPdf}
          >
            {isDownloading ? (
              <>
                <Loader2 size={16} className="t360-spin" /> Generando PDF...
              </>
            ) : (
              <>
                <Download size={16} /> Descargar PDF
              </>
            )}
          </button>
        </div>
      </header>

      <main className="t360-report-main">
        {/* 1. Resumen ejecutivo */}
        <section className="t360-espejo-banner">
          <div>
            <div className="dom-badges-row">
              <span className={`dom-badge ${getNivelBadgeClass(analysis.nivel)}`}>
                Nivel {analysis.nivel}
              </span>
              <span className="dom-badge dom-badge-mod">
                Balance {analysis.balance} · Δ {analysis.diferencia} pts
              </span>
            </div>
            <p className="t360-banner-sub">{analysis.insight}</p>
          </div>
        </section>

        {/* 2. Radar + 6 barras clicables */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <BarChart3 size={18} />
            <h3>Mapa de los 6 dominios</h3>
          </div>
          <div className="dom-analysis-grid">
            <div className="dom-radar-box">
              <FascinantesRadar
                data={domainScores}
                height={isMobileView ? 280 : 390}
                radius={isMobileView ? '72%' : '45%'}
                transparent
              />
              <span className="dom-chart-hint">
                <MousePointerClick size={14} /> Selecciona cualquier dominio para ver tus 14 respuestas.
              </span>
            </div>

            <div className="dom-bars-list">
              {orderedDomains.map((d) => {
                const pct = Math.round((d.score / 70) * 100);
                const isTop = d.id === topDomainId;
                const isLow = minScore < maxScore && d.score === minScore;
                return (
                  <button
                    key={d.id}
                    type="button"
                    className="dom-bar-btn"
                    onClick={() => setSelectedDomain(d)}
                  >
                    <div className="dom-bar-head">
                      <span className="dom-bar-name">
                        <span
                          className="dom-bar-dot"
                          style={{ backgroundColor: DOMAIN_DOT_COLORS[d.id] || '#335c75' }}
                        />
                        {d.domain}
                      </span>
                      <strong>
                        {d.score}/70 ({pct}%)
                      </strong>
                    </div>
                    <div className="dom-bar-track">
                      <span
                        className="dom-bar-fill"
                        style={{
                          width: `${Math.max(4, pct)}%`,
                          background: isTop
                            ? 'linear-gradient(90deg, #9c7a12 0%, #c9a227 52%, #f0d562 100%)'
                            : isLow
                            ? '#a64d4d'
                            : '#335c75',
                        }}
                      />
                    </div>
                    <div className="dom-bar-meta">
                      <span>{d.interpretation}</span>
                      <span>{isLow ? 'Atención prioritaria' : 'Ver respuestas'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Tabla Estado de Bienestar Integral */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <Table2 size={18} />
            <h3>Estado de Bienestar Integral</h3>
          </div>
          <p className="t360-banner-sub" style={{ marginBottom: 12 }}>
            En las siguientes tablas encontrarás tu resultado por dominio y la escala general en la que te encuentras.
          </p>
          <div className="dom-table-scroll" style={{ marginBottom: 14 }}>
            <table className="dom-scores-table">
              <thead>
                <tr>
                  <th>Corporal</th>
                  <th>Mental</th>
                  <th>Emocional</th>
                  <th>Social</th>
                  <th>Espiritual</th>
                  <th>Financiero</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{getScoreById('corporal')}</td>
                  <td>{getScoreById('mental')}</td>
                  <td>{getScoreById('emocional')}</td>
                  <td>{getScoreById('social')}</td>
                  <td>{getScoreById('espiritual')}</td>
                  <td>{getScoreById('financiero')}</td>
                  <td className="is-total">{totalScore}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="dom-table-scroll">
            <table className="dom-scale-table">
              <thead>
                <tr>
                  <th className="is-center" style={{ width: 54 }}>Luz</th>
                  <th className="is-center" style={{ width: 62 }}>Nivel</th>
                  <th className="is-center" style={{ width: 108 }}>Rango</th>
                  <th>Estado de Bienestar Integral</th>
                </tr>
              </thead>
              <tbody>
                {BIENESTAR_LEVELS.map((l) => (
                  <tr key={l.level} className={l.level === userLevel ? 'is-active' : ''}>
                    <td className="is-center">
                      <span className="dom-luz-dot" style={{ backgroundColor: l.color }} />
                    </td>
                    <td className="is-center">{l.level}</td>
                    <td className="is-center" style={{ whiteSpace: 'nowrap' }}>{l.range}</td>
                    <td>{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Lo que estás viendo + Lectura amplia del resultado */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <BookOpen size={18} />
            <h3>Lo que estás viendo</h3>
          </div>
          <div className="dom-prose-block">
            <p>
              <strong>{userName || 'Usuario'}</strong>, lo que aparece aquí no es una verdad absoluta, pero tampoco es casualidad.
            </p>
            {WHAT_YOU_SEE_PARAGRAPHS.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>

        <section className="t360-section-card">
          <div className="t360-card-head">
            <Compass size={18} />
            <h3>Lectura del resultado</h3>
          </div>
          <div className="dom-level-head">
            <span className="dom-luz-dot" style={{ backgroundColor: currentReading.color }} />
            <h4>{currentReading.title}</h4>
          </div>
          <p className="dom-level-subtitle">{currentReading.subtitle}</p>
          <div className="dom-prose-block">
            {currentReading.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="dom-step-callout">{currentReading.step}</div>
        </section>

        {/* 5. Explicación y atención */}
        <section className="t360-highlights-grid">
          <div className="t360-highlight-card t360-card-high">
            <div className="t360-card-head">
              <Zap size={18} />
              <h3>Explicación breve</h3>
            </div>
            <p className="t360-banner-sub">{analysis.explanation}</p>
          </div>

          <div className="t360-highlight-card t360-card-low">
            <div className="t360-card-head">
              <AlertCircle size={18} />
              <h3>Requiere atención</h3>
            </div>
            <p className="t360-banner-sub">{analysis.critical}</p>
          </div>
        </section>

        {/* 4. Recomendaciones prácticas */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <Lightbulb size={18} />
            <h3>Recomendaciones prácticas</h3>
          </div>
          <div className="dom-recs-grid">
            {(analysis.recommendations || []).map((rec, idx) => (
              <div key={idx} className="dom-rec-item">
                <span className="dom-rec-num">{idx + 1}</span>
                <p>{rec}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Detalle por dominio (6 tarjetas clicables) */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <BarChart3 size={18} />
            <h3>Detalle por dominio</h3>
          </div>
          <div className="dom-detail-grid">
            {orderedDomains.map((d) => {
              const isMin = minScore < maxScore && d.score === minScore;
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`dom-detail-card ${isMin ? 'is-priority' : ''}`}
                  onClick={() => setSelectedDomain(d)}
                >
                  <div className="dom-detail-top">
                    <span className="dom-detail-title-wrap">
                      <span className="dom-detail-icon">{getDomainIcon(d.id)}</span>
                      <span className="dom-detail-name">{d.domain}</span>
                    </span>
                    <span className={`dom-badge ${getInterpBadgeClass(d.interpretation)}`}>
                      {d.interpretation}
                    </span>
                  </div>
                  <p className="dom-detail-def">{d.definition}</p>
                  <div className="dom-detail-foot">
                    <span>
                      {d.score} / 70 pts
                      {isMin ? ' · Atención prioritaria' : ''}
                    </span>
                    <span className="dom-detail-link">
                      Ver 14 ítems <ChevronRight size={14} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. ¿Qué haces con esto? */}
        <section className="t360-section-card" style={{ borderLeft: '4px solid #ddbe3d' }}>
          <div className="t360-card-head">
            <Zap size={18} />
            <h3>¿Qué haces con esto?</h3>
          </div>
          <div className="dom-prose-block">
            {WHAT_TO_DO_PARAGRAPHS.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>

        {/* 8. Lo que sigue después de verlo (8 pasos) */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <CheckCircle2 size={18} />
            <h3>Lo que sigue después de verlo</h3>
          </div>
          <div className="dom-steps-grid">
            {ACTION_STEPS.map((step) => (
              <div key={step.num} className="dom-step-card">
                <div className="dom-step-card-head">
                  <span className="dom-rec-num">{step.num}</span>
                  <h4>{step.num}. {step.title}</h4>
                </div>
                <p>{step.text}</p>
                <div className="dom-step-insight">{step.insight}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 9. Frase de cierre */}
        <section className="dom-closing-quote">
          <Quote size={22} />
          <p>“{CLOSING_QUOTE}”</p>
        </section>

        {/* 10. Nota importante */}
        <div className="dom-clinical-note">
          <AlertCircle size={18} />
          <p style={{ margin: 0 }}>
            <strong>Nota importante:</strong> si estás en crisis intensa o con síntomas severos, esto no reemplaza acompañamiento profesional. Pide ayuda.
          </p>
        </div>

        {/* 11. Siguiente paso CTA */}
        <section className="t360-cta-360-card no-print">
          <span className="t360-cta-eyebrow">SIGUIENTE PASO · AUTÉNTICOS</span>
          <h2>Convierte este mapa en un plan concreto</h2>
          <p>{analysis.bridge}</p>
          <div className="dom-actions-row">
            <a
              href="https://academia.autenticos.co/perfil"
              className="dom-btn-academia"
            >
              Ver en mi perfil de Academia <ExternalLink size={16} />
            </a>
            <a href="mailto:contacto@autenticos.co" className="dom-btn-contact">
              <Mail size={16} /> contacto@autenticos.co
            </a>
            <a
              href="https://www.autenticos.co/"
              target="_blank"
              rel="noopener noreferrer"
              className="dom-btn-contact"
            >
              www.autenticos.co <ExternalLink size={15} />
            </a>
          </div>
          {isPdfSent && (
            <p className="dom-email-sent">
              <CheckCircle2 size={15} /> Reporte enviado a tu correo electrónico
            </p>
          )}
        </section>

        <div className="t360-report-footer-actions no-print">
          <button
            type="button"
            className="t360-btn-ghost"
            onClick={handleRepeatTest}
          >
            <RefreshCw size={15} /> Repetir test
          </button>
        </div>
      </main>

      {/* Modal con las 14 preguntas del dominio seleccionado */}
      {selectedDomain && (
        <div
          className="dom-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dom-modal-title"
          onClick={() => setSelectedDomain(null)}
        >
          <div className="dom-modal-card" onClick={(e) => e.stopPropagation()}>
            <header className="dom-modal-head">
              <div className="dom-modal-title-wrap">
                {getDomainIcon(selectedDomain.id)}
                <div>
                  <h2 id="dom-modal-title">{selectedDomain.domain}</h2>
                  <span className="dom-modal-sub">
                    {selectedDomain.score} / 70 pts · {selectedDomain.interpretation}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dom-modal-close"
                aria-label="Cerrar detalle"
                onClick={() => setSelectedDomain(null)}
              >
                <X size={18} />
              </button>
            </header>
            <div className="dom-modal-body">
              {fascinantesQuestions
                .filter((q) => q.domain === selectedDomain.id)
                .map((q, idx) => {
                  const ans = userAnswers[q.id] || 0;
                  return (
                    <div key={q.id} className="dom-modal-item">
                      <div className="dom-modal-q">
                        <span className="dom-modal-qnum">{idx + 1}</span>
                        <p>{q.text}</p>
                      </div>
                      <div className="dom-modal-ans">
                        <span className="dom-modal-val">{ans}</span>
                        <span className="dom-modal-ans-lbl">{getAnswerLabel(ans)}</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <FascinantesPdfTemplate
          ref={pdfRef}
          domainScores={domainScores}
          analysis={analysis}
          userName={userName}
          dateStr={fechaFormateada}
        />
      </div>
    </div>
  );
};

export default FascinantesResult;
