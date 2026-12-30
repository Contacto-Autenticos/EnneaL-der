import React, { forwardRef } from 'react';
import './Test360PdfTemplate.css';

const formatLevelWord = (label = '') => {
  const clean = String(label).replace(/^Liderazgo\s+/i, '').trim();
  if (!clean) return 'General';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const LiderazgoPdfTemplate = forwardRef(
  ({ results, recommendations = [], userName = '', organization = '', dateStr = '' }, ref) => {
    if (!results || !results.level) return null;

    const levelWord = formatLevelWord(results.level.label);
    const fecha =
      dateStr ||
      new Date().toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

    const metaParts = [userName, organization, fecha].filter(Boolean);
    const topDimId = [...(results.allDimensions || [])].sort((a, b) => b.score - a.score)[0]?.id;

    return (
      <div ref={ref} className="t360-pdf-root">
        {/* ══════════════════════════════════════════════════════════
            PÁGINA 1 DE 2: PORTADA EJECUTIVA Y DIMENSIONES
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <header
            className="t360-pdf-hero"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left',
              gap: 24,
              padding: '22px 44px 20px',
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 6,
              }}
            >
              <img
                src="/marca/Logo-Blanco.png"
                alt="Auténticos"
                className="t360-pdf-hero-logo"
                crossOrigin="anonymous"
                style={{ height: 28, marginBottom: 2 }}
              />
              <span className="t360-pdf-eyebrow">TEST DE LIDERAZGO</span>
              <h1 className="t360-pdf-hero-title">
                Tu nivel es <span>{levelWord}</span>
              </h1>
              <p className="t360-pdf-hero-date">
                <strong style={{ color: '#f0d878', fontWeight: 700 }}>
                  {results.totalScore} / 275 pts
                </strong>
                {metaParts.length > 0 ? ` · ${metaParts.join(' · ')}` : ''}
              </p>
            </div>

            <div
              style={{
                flexShrink: 0,
                width: 128,
                height: 128,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background:
                  'radial-gradient(circle, rgba(255, 255, 255, 0.26) 0%, rgba(226, 232, 240, 0.07) 58%, transparent 74%)',
              }}
            >
              <img
                src="/test-liderazgo/Liderazgo.webp"
                alt="Moneda conmemorativa Test de Liderazgo"
                crossOrigin="anonymous"
                width={118}
                height={118}
                style={{
                  width: 118,
                  height: 118,
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </header>

          <div className="t360-pdf-body" style={{ padding: '22px 44px 18px', gap: 16 }}>
            <div className="t360-pdf-callout" style={{ padding: '14px 18px' }}>
              <p className="t360-pdf-callout-title" style={{ marginBottom: 4 }}>
                Nivel consolidado: {results.level.label}
              </p>
              <p className="t360-pdf-callout-sub" style={{ fontSize: 11.6, lineHeight: 1.5 }}>
                {results.level.desc} Rango de referencia: {results.level.min} a {results.level.max} puntos sobre 275 posibles.
              </p>
            </div>

            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 2 }}>
                Desglose por dimensión
              </h2>
              <p className="t360-pdf-sec-sub" style={{ marginBottom: 10 }}>
                Resultado sobre 55 puntos en cada una de las 5 dimensiones evaluadas.
              </p>
              <div
                className="t360-pdf-card"
                style={{ display: 'flex', flexDirection: 'column', gap: 11, padding: '16px 20px' }}
              >
                {(results.allDimensions || []).map((dim) => {
                  const pct = Math.round((dim.score / 55) * 100);
                  const isTop = dim.id === topDimId;
                  return (
                    <div key={dim.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: 11.6,
                        }}
                      >
                        <strong style={{ color: '#002d44', fontWeight: isTop ? 800 : 700 }}>
                          {dim.name}
                          {isTop ? ' · Mayor puntaje' : ''}
                        </strong>
                        <span style={{ color: '#002d44', fontWeight: 700 }}>
                          {dim.score} / 55 pts ({pct}%)
                        </span>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: 9,
                          background: '#e2e8f0',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <span
                          style={{
                            display: 'block',
                            height: '100%',
                            width: `${Math.max(4, pct)}%`,
                            borderRadius: 999,
                            background: isTop
                              ? 'linear-gradient(90deg, #9c7a12 0%, #c9a227 52%, #f0d562 100%)'
                              : '#335c75',
                          }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 10.2,
                          color: '#64748b',
                        }}
                      >
                        <span>{dim.subtext}</span>
                        <span>{dim.interpretation?.label || 'Evaluado'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="t360-pdf-grid-2" style={{ gap: 14 }}>
              <div className="t360-pdf-card t360-pdf-card-navy" style={{ padding: '16px 18px' }}>
                <h3 className="t360-pdf-card-title" style={{ marginBottom: 10 }}>
                  Top 3 fortalezas
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(results.topStrengths || []).map((str) => (
                    <div
                      key={str.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 8,
                        paddingBottom: 7,
                        borderBottom: '1px solid #f1f5f9',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.4, fontWeight: 700, color: '#002d44' }}>
                          {str.name}
                        </div>
                        <div style={{ fontSize: 10.2, color: '#64748b', lineHeight: 1.35 }}>
                          {str.subtext}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#002d44',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {str.score}/55
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="t360-pdf-card t360-pdf-card-gold" style={{ padding: '16px 18px' }}>
                <h3 className="t360-pdf-card-title" style={{ marginBottom: 10 }}>
                  Áreas críticas
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(results.topRisks || []).map((risk) => (
                    <div
                      key={risk.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 8,
                        paddingBottom: 8,
                        borderBottom: '1px solid #f1f5f9',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.4, fontWeight: 700, color: '#002d44' }}>
                          {risk.name}
                        </div>
                        <div style={{ fontSize: 10.2, color: '#64748b', lineHeight: 1.35 }}>
                          {risk.interpretation?.label || 'Atención prioritaria'} · {risk.subtext}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#8a3434',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {risk.score}/55
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de Liderazgo</span>
            <span>Página 1 de 2</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 2 DE 2: RECOMENDACIONES Y HOJA DE RUTA (90 DÍAS)
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <header
            className="t360-pdf-runhead"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '3px solid #ddbe3d',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: '#f0d878',
                  textTransform: 'uppercase',
                }}
              >
                TEST DE LIDERAZGO · PLAN DE ACCIÓN Y HOJA DE RUTA
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
                Estrategia de crecimiento a 90 días
              </div>
            </div>
            <img
              src="/marca/Logo-Blanco.png"
              alt="Auténticos"
              crossOrigin="anonymous"
              style={{ height: 24, width: 'auto' }}
            />
          </header>

          <div className="t360-pdf-body" style={{ padding: '24px 44px 18px', gap: 18 }}>
            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 2 }}>
                Recomendaciones prácticas inmediatas
              </h2>
              <p className="t360-pdf-sec-sub" style={{ marginBottom: 10 }}>
                Acciones prioritarias enfocadas en tu dimensión con menor puntaje actual.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {recommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="t360-pdf-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 16px',
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        background: '#002d44',
                        color: '#ddbe3d',
                        fontSize: 11.5,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {i + 1}
                    </span>
                    <p style={{ margin: 0, fontSize: 11.6, color: '#1e293b', lineHeight: 1.48 }}>
                      {rec}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 2 }}>
                Hoja de ruta de 90 días
              </h2>
              <p className="t360-pdf-sec-sub" style={{ marginBottom: 10 }}>
                Secuencia progresiva en tres ciclos de 30 días basada en tu perfil {results.level.label}.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="t360-pdf-card t360-pdf-card-gold" style={{ padding: '14px 18px' }}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: '#9c7a12',
                      textTransform: 'uppercase',
                      marginBottom: 3,
                    }}
                  >
                    Fase 1 · Días 1 al 30
                  </div>
                  <h3 className="t360-pdf-card-title" style={{ marginBottom: 5 }}>
                    Estabilización e integridad operativa
                  </h3>
                  <p style={{ margin: '0 0 6px', fontSize: 11, color: '#002d44' }}>
                    <strong>Dimensión foco:</strong> {results.topRisks?.[0]?.name || 'Área crítica'}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#334155', lineHeight: 1.52 }}>
                    <li>Identifica los disparadores concretos donde pierdes consistencia en esta dimensión.</li>
                    <li>Define un hábito diario medible para las primeras horas de tu jornada.</li>
                    <li>Revisa tus avances al cierre de cada semana y ajusta lo que no esté funcionando.</li>
                  </ul>
                </div>

                <div className="t360-pdf-card t360-pdf-card-navy" style={{ padding: '14px 18px' }}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: '#335c75',
                      textTransform: 'uppercase',
                      marginBottom: 3,
                    }}
                  >
                    Fase 2 · Días 31 al 60
                  </div>
                  <h3 className="t360-pdf-card-title" style={{ marginBottom: 5 }}>
                    Expansión y multiplicación del impacto
                  </h3>
                  <p style={{ margin: '0 0 6px', fontSize: 11, color: '#002d44' }}>
                    <strong>Dimensión foco:</strong> {results.topStrengths?.[0]?.name || 'Mayor fortaleza'}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#334155', lineHeight: 1.52 }}>
                    <li>Delega responsabilidades completas con criterios claros de entrega y autonomía.</li>
                    <li>Abre espacios de conversación donde el equipo proponga mejoras sin temor al error.</li>
                    <li>Reconoce avances específicos cada semana para consolidar estándares altos.</li>
                  </ul>
                </div>

                <div className="t360-pdf-card" style={{ padding: '14px 18px', borderTop: '3px solid #1f5c4d' }}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: '#1f5c4d',
                      textTransform: 'uppercase',
                      marginBottom: 3,
                    }}
                  >
                    Fase 3 · Días 61 al 90
                  </div>
                  <h3 className="t360-pdf-card-title" style={{ marginBottom: 5 }}>
                    Trascendencia, propósito y legado sostenible
                  </h3>
                  <p style={{ margin: '0 0 6px', fontSize: 11, color: '#002d44' }}>
                    <strong>Dimensión foco:</strong> Liderazgo Consciente y Trascendente
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#334155', lineHeight: 1.52 }}>
                    <li>Conecta las metas del trimestre con el propósito de tu organización y tu equipo.</li>
                    <li>Sostén hábitos de reflexión estratégica antes de tomar decisiones de largo plazo.</li>
                    <li>Vuelve a aplicar el diagnóstico al día 90 para medir el cambio en tus puntajes.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="t360-pdf-b411" style={{ padding: '14px 18px', marginTop: 'auto' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 11.4,
                  fontStyle: 'italic',
                  color: '#0f172a',
                  lineHeight: 1.55,
                  textAlign: 'center',
                }}
              >
                “El verdadero liderazgo no se demuestra solo en la capacidad de obtener resultados, sino en quién te conviertes, cómo impactas a otros y qué legado construyes mientras los alcanzas.”
              </p>
            </div>

            <div className="t360-pdf-ref-item" style={{ padding: '12px 16px' }}>
              <strong>Siguiente paso con Auténticos</strong>
              <p style={{ fontSize: 11, lineHeight: 1.48 }}>
                Para llevar estos resultados a un proceso de acompañamiento o entrenamiento con tu equipo, escríbenos a contacto@autenticos.co o revisa tu historial en academia.autenticos.co/perfil.
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de Liderazgo</span>
            <span>Página 2 de 2</span>
          </footer>
        </section>
      </div>
    );
  }
);

LiderazgoPdfTemplate.displayName = 'LiderazgoPdfTemplate';

export default LiderazgoPdfTemplate;
