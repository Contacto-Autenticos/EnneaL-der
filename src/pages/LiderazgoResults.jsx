import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Loader2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Award,
  AlertTriangle,
  Lightbulb,
  Quote,
  User,
  Target,
  MessageSquare,
  Users,
  Star,
  BarChart3,
  MousePointerClick,
  Mail,
} from 'lucide-react';
import { liderazgoQuestions } from '../data/liderazgoData';
import { calculateLiderazgoResults, getRecommendations } from '../utils/liderazgoUtils';
import LiderazgoSpeedometer from '../components/LiderazgoSpeedometer';
import LiderazgoRadarChart from '../components/LiderazgoRadarChart';
import LiderazgoPdfTemplate from '../components/LiderazgoPdfTemplate';
import { exportTest360Pdf } from '../utils/test360PdfExport';
import { supabase } from '../supabaseClient';
import '../components/Test360EspejoReport.css';
import './LiderazgoUnified.css';

const DIMENSION_COLORS = {
  personal: '#0088ff',
  estrategico: '#ff9100',
  relacional: '#c9a227',
  multiplicador: '#00aa00',
  trascendente: '#aa00ff',
};

const getDimIcon = (id) => {
  switch (id) {
    case 'personal':
      return <User size={15} />;
    case 'estrategico':
      return <Target size={15} />;
    case 'relacional':
      return <MessageSquare size={15} />;
    case 'multiplicador':
      return <Users size={15} />;
    case 'trascendente':
      return <Star size={15} />;
    default:
      return null;
  }
};

const formatLevelWord = (label = '') => {
  const clean = String(label).replace(/^Liderazgo\s+/i, '').trim();
  if (!clean) return 'General';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const getLevelBadgeClass = (totalScore) => {
  if (totalScore >= 221) return 'lid-badge-high';
  if (totalScore >= 166) return 'lid-badge-solid';
  if (totalScore >= 111) return 'lid-badge-mod';
  return 'lid-badge-low';
};

const buildDemoAnswers = () => {
  const domainVals = {
    personal: 4,
    estrategico: 4,
    relacional: 5,
    multiplicador: 3,
    trascendente: 4,
  };
  const out = {};
  liderazgoQuestions.forEach((q, idx) => {
    let base = domainVals[q.domain] || 4;
    if (q.type === 'inverse') {
      // Pregunta inversa: 2 -> score 4, 3 -> score 3
      out[q.id] = base >= 4 ? 2 : 3;
    } else {
      // Leve variación realista
      if (idx % 5 === 0 && base < 5) base += 1;
      if (idx % 7 === 0 && base > 2) base -= 1;
      out[q.id] = base;
    }
  });
  return out;
};

const LiderazgoResults = () => {
  const navigate = useNavigate();
  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const pdfRef = useRef(null);

  const results = useMemo(() => {
    if (isLocalDemo) {
      return calculateLiderazgoResults(buildDemoAnswers());
    }
    const saved = localStorage.getItem('liderazgo_results');
    if (saved) {
      try {
        return calculateLiderazgoResults(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing liderazgo results', e);
        return null;
      }
    }
    return null;
  }, [isLocalDemo]);

  useEffect(() => {
    document.title = 'Tu Reporte de Liderazgo | Auténticos';

    if (isLocalDemo) {
      setFullName('Carlos Orozco');
      setOrganization('CCC');
      return;
    }

    try {
      const savedOrg = localStorage.getItem('liderazgo_organization');
      if (savedOrg) setOrganization(savedOrg);

      const savedUserStr =
        localStorage.getItem('liderazgo_user_data') ||
        localStorage.getItem('autenticos_user_data') ||
        localStorage.getItem('temperamento_user_data') ||
        localStorage.getItem('tempAutodiagUser');
      if (savedUserStr) {
        const parsed = JSON.parse(savedUserStr);
        setFullName(parsed.full_name || parsed.name || '');
      }
    } catch {
      // ignorar
    }
  }, [isLocalDemo]);

  // Guardado automático en Supabase (y sincronización opcional con Odoo)
  useEffect(() => {
    const autoSaveResult = async () => {
      if (!results || isLocalDemo) return;

      const alreadySavedId = sessionStorage.getItem('liderazgo_saved_id');
      if (alreadySavedId) return;

      if (sessionStorage.getItem('liderazgo_saving_lock')) return;
      sessionStorage.setItem('liderazgo_saving_lock', 'true');

      try {
        const rawAnswers = localStorage.getItem('liderazgo_results');
        let parsedAnswers = null;
        if (rawAnswers) {
          try {
            parsedAnswers = JSON.parse(rawAnswers);
          } catch {
            // ignorar
          }
        }

        let savedUser = null;
        try {
          const savedUserStr =
            localStorage.getItem('liderazgo_user_data') ||
            localStorage.getItem('autenticos_user_data') ||
            localStorage.getItem('temperamento_user_data') ||
            localStorage.getItem('tempAutodiagUser');
          if (savedUserStr) savedUser = JSON.parse(savedUserStr);
        } catch {
          // ignorar
        }

        const cleanName = savedUser?.full_name || savedUser?.name || null;
        const cleanEmail = savedUser?.email || null;
        const cleanPhone = savedUser?.phone || null;
        const cleanBirthDate = savedUser?.birth_date || null;
        const savedOrg = localStorage.getItem('liderazgo_organization') || null;
        const isRegisteredUser = Boolean(cleanName && cleanEmail);

        const { data, error } = await supabase
          .from('liderazgo_results')
          .insert([
            {
              is_anonymous: !isRegisteredUser,
              full_name: cleanName,
              email: cleanEmail,
              phone: cleanPhone,
              birth_date: cleanBirthDate,
              organization: savedOrg,
              total_score: results.totalScore || 0,
              level_label: results.level?.label || 'General',
              score_personal: results.dimensions?.personal || 0,
              score_estrategico: results.dimensions?.estrategico || 0,
              score_relacional: results.dimensions?.relacional || 0,
              score_multiplicador: results.dimensions?.multiplicador || 0,
              score_trascendente: results.dimensions?.trascendente || 0,
              user_answers: parsedAnswers,
            },
          ])
          .select();

        if (!error && data && data[0]) {
          sessionStorage.setItem('liderazgo_saved_id', data[0].id);

          if (isRegisteredUser) {
            try {
              await supabase.functions.invoke('odoo-integration', {
                body: {
                  email: cleanEmail,
                  name: cleanName,
                  phone: cleanPhone,
                  test_type: 'Test de Liderazgo',
                  results_summary: `Nivel: ${results.level?.label || 'General'} (${results.totalScore} pts). Fortaleza: ${results.topStrengths?.[0]?.name || 'N/A'}. Área crítica: ${results.topRisks?.[0]?.name || 'N/A'}`,
                },
              });
            } catch (odooErr) {
              console.log('Odoo sync notice:', odooErr);
            }
          }
        }
      } catch (err) {
        console.error('Error guardando resultado de liderazgo:', err);
      } finally {
        sessionStorage.removeItem('liderazgo_saving_lock');
      }
    };

    autoSaveResult();
  }, [results, isLocalDemo]);

  if (!results) {
    return (
      <div
        className="t360-report-page"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No encontramos un resultado</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Completa el diagnóstico de liderazgo para ver tu reporte por dimensiones y descargarlo en PDF.
          </p>
          <button
            type="button"
            className="t360-espejo-print-btn"
            style={{ marginTop: 0 }}
            onClick={() => navigate('/liderazgo-test-intro')}
          >
            Ir al test <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  const recommendations = getRecommendations(results);
  const overallValue = Math.max(1, Math.min(5, Math.round((results.totalScore / 275) * 5)));
  const levelWord = formatLevelWord(results.level.label);
  const fechaFormateada = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const metaParts = [fullName, organization, fechaFormateada].filter(Boolean);
  const orderedDims = [...results.allDimensions].sort((a, b) => b.score - a.score);
  const topDimId = orderedDims[0]?.id;

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || isDownloadingPdf) return;
    try {
      setIsDownloadingPdf(true);
      const safeName = (fullName || 'Reporte').trim().replace(/\s+/g, '-');
      await exportTest360Pdf(pdfRef.current, `Diagnostico-Liderazgo-${safeName}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de Liderazgo:', err);
      alert('No pudimos generar el PDF en este momento. Intenta de nuevo.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleRepeatTest = () => {
    localStorage.removeItem('liderazgo_results');
    localStorage.removeItem('liderazgo_test_progress');
    sessionStorage.removeItem('liderazgo_saved_id');
    navigate('/liderazgo-test');
  };

  return (
    <div className="t360-report-page">
      <header className="t360-report-header lid-report-header">
        <div className="t360-report-header-inner lid-report-header-inner">
          <img src="/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE LIDERAZGO</span>

          <div className="lid-hero-emblem-stage">
            <div className="lid-hero-coin-halo">
              <img
                src="/Moneda_Test_de_liderazgo/Liderazgo.webp"
                alt="Moneda conmemorativa Test de Liderazgo"
                className="lid-hero-coin-img"
                crossOrigin="anonymous"
                width="196"
                height="196"
              />
            </div>
          </div>

          <h1>
            Tu nivel es <span>{levelWord}</span>
          </h1>
          <p className="t360-report-date">
            <strong className="lid-hero-score-text">{results.totalScore} / 275 pts</strong>
            {metaParts.length > 0 ? ` · ${metaParts.join(' · ')}` : ''}
          </p>

          <button
            type="button"
            className="t360-espejo-print-btn no-print"
            disabled={isDownloadingPdf}
            onClick={handleDownloadPdf}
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
        </div>
      </header>

      <main className="t360-report-main">
        {/* 1. Resumen con velocímetro compacto */}
        <section className="t360-espejo-banner lid-score-banner">
          <div className="lid-speed-compact">
            <LiderazgoSpeedometer value={overallValue} showLabels={false} showInfo={false} />
            <span className="lid-speed-caption">Nivel {overallValue} de 5</span>
          </div>
          <div className="lid-banner-copy">
            <span className={`lid-level-badge ${getLevelBadgeClass(results.totalScore)}`}>
              {results.level.label}
            </span>
            <p className="t360-banner-sub">{results.level.desc}</p>
            <p className="lid-range-note">
              Rango de este nivel: <strong>{results.level.min} a {results.level.max}</strong> sobre 275 puntos posibles.
            </p>
          </div>
        </section>

        {/* 2. Radar + 5 barras horizontales */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <BarChart3 size={18} />
            <h3>Análisis por dimensión</h3>
          </div>
          <div className="lid-dim-analysis-grid">
            <div className="lid-radar-box">
              <LiderazgoRadarChart dimensions={results.allDimensions} />
              <span className="lid-chart-hint">
                <MousePointerClick size={14} /> Pasa el cursor sobre cada área para ver el puntaje.
              </span>
            </div>

            <div className="lid-dim-bars-list">
              {results.allDimensions.map((dim) => {
                const pct = Math.round((dim.score / 55) * 100);
                const isTop = dim.id === topDimId;
                return (
                  <div key={dim.id} className="lid-dim-bar-row">
                    <div className="lid-dim-bar-head">
                      <span className="lid-dim-name-wrap">
                        <span
                          className="lid-dim-dot"
                          style={{ backgroundColor: DIMENSION_COLORS[dim.id] || '#335c75' }}
                        />
                        {dim.name}
                      </span>
                      <strong>
                        {dim.score}/55 ({pct}%)
                      </strong>
                    </div>
                    <div className="lid-dim-track">
                      <span
                        className="lid-dim-fill"
                        style={{
                          width: `${Math.max(4, pct)}%`,
                          background: isTop
                            ? 'linear-gradient(90deg, #9c7a12 0%, #c9a227 52%, #f0d562 100%)'
                            : '#335c75',
                        }}
                      />
                    </div>
                    <div className="lid-dim-bar-meta">
                      <span>{dim.subtext}</span>
                      <span>{dim.interpretation?.label || 'Evaluado'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Fortalezas y áreas críticas */}
        <section className="t360-highlights-grid">
          <div className="t360-highlight-card t360-card-high">
            <div className="t360-card-head">
              <Award size={18} />
              <h3>Top 3 fortalezas</h3>
            </div>
            <ul className="lid-trait-list">
              {results.topStrengths.map((s) => (
                <li key={s.id} className="lid-trait-item">
                  <div className="lid-trait-left">
                    <span className="lid-trait-icon">{getDimIcon(s.id)}</span>
                    <div>
                      <span className="lid-trait-title">{s.name}</span>
                      <span className="lid-trait-sub">{s.subtext}</span>
                    </div>
                  </div>
                  <span className="lid-trait-score">{s.score}/55</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="t360-highlight-card t360-card-low">
            <div className="t360-card-head">
              <AlertTriangle size={18} />
              <h3>Áreas críticas</h3>
            </div>
            <ul className="lid-trait-list">
              {results.topRisks.map((r) => (
                <li key={r.id} className="lid-trait-item">
                  <div className="lid-trait-left">
                    <span className="lid-trait-icon">{getDimIcon(r.id)}</span>
                    <div>
                      <span className="lid-trait-title">{r.name}</span>
                      <span className="lid-trait-sub">
                        {r.interpretation?.label || 'Atención prioritaria'} · {r.subtext}
                      </span>
                    </div>
                  </div>
                  <span className="lid-trait-score">{r.score}/55</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. Recomendaciones prácticas */}
        <section className="t360-section-card">
          <div className="t360-card-head">
            <Lightbulb size={18} />
            <h3>Recomendaciones prácticas</h3>
          </div>
          <div className="lid-recs-grid">
            {recommendations.map((rec, i) => (
              <div key={i} className="lid-rec-item">
                <span className="lid-rec-num">{i + 1}</span>
                <p>{rec}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Cita de cierre */}
        <section className="lid-quote-card">
          <Quote size={22} className="lid-quote-icon" />
          <p>
            “El verdadero liderazgo no se demuestra solo en la capacidad de obtener resultados, sino en quién te conviertes, cómo impactas a otros y qué legado construyes mientras los alcanzas.”
          </p>
        </section>

        {/* 6. Plan de acción CTA */}
        <section className="t360-cta-360-card no-print">
          <span className="t360-cta-eyebrow">PLAN DE ACCIÓN · AUTÉNTICOS</span>
          <h2>Lleva tu liderazgo al siguiente nivel</h2>
          <p>
            En el PDF descargable tienes tu hoja de ruta de 90 días dividida en tres ciclos de 30 días. Si quieres trabajar estos resultados con tu equipo, escríbenos o revisa tu perfil en la Academia.
          </p>
          <div className="lid-actions-row">
            <a
              href="https://academia.autenticos.co/perfil"
              className="lid-btn-academia"
            >
              Ver en mi perfil de Academia <ExternalLink size={16} />
            </a>
            <a href="mailto:contacto@autenticos.co" className="lid-btn-contact">
              <Mail size={16} /> contacto@autenticos.co
            </a>
          </div>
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

      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <LiderazgoPdfTemplate
          ref={pdfRef}
          results={results}
          recommendations={recommendations}
          userName={fullName}
          organization={organization}
          dateStr={fechaFormateada}
        />
      </div>
    </div>
  );
};

export default LiderazgoResults;
