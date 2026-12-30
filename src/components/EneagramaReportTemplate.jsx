import React, { forwardRef } from 'react';
import {
  Info,
  Target,
  Layers,
  TrendingUp,
  Zap,
  Wind,
  Shield,
  Lightbulb,
  HelpCircle,
} from 'lucide-react';
import { differentiationInfo } from '../data/differentiationInfo';
import './Test360PdfTemplate.css';

const PdfRunHead = ({ eyebrow, title }) => (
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
          fontSize: 9.8,
          fontWeight: 700,
          letterSpacing: '0.12em',
          color: '#f0d878',
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
        {title}
      </div>
    </div>
    <img
      src="/marca/Logo-Blanco.png"
      alt="Auténticos"
      crossOrigin="anonymous"
      style={{ height: 25, width: 'auto' }}
    />
  </header>
);

const PdfSectionHead = ({ icon: SectionIcon, title, marginBottom = 15 }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      paddingBottom: 8,
      marginBottom,
      borderBottom: '1.5px solid #ddbe3d',
    }}
  >
    {SectionIcon && (
      <SectionIcon size={20} strokeWidth={2.2} color="#c9a227" style={{ flexShrink: 0 }} />
    )}
    <h2
      style={{
        margin: 0,
        fontSize: 15,
        fontWeight: 800,
        color: '#002d44',
        textTransform: 'uppercase',
        letterSpacing: '0.03em',
        lineHeight: 1.2,
      }}
    >
      {title}
    </h2>
  </div>
);

const PdfContactFooterBox = () => (
  <div
    style={{
      marginTop: 'auto',
      padding: '13px 18px',
      borderRadius: 12,
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      textAlign: 'center',
    }}
  >
    <p style={{ margin: 0, fontSize: 11.2, color: '#475569', lineHeight: 1.52 }}>
      Si deseas acompañamiento o profundizar en tu perfil de liderazgo, escríbenos a{' '}
      <strong style={{ color: '#002d44' }}>contacto@autenticos.co</strong> o visita{' '}
      <span
        data-pdf-link="https://www.autenticos.co/"
        style={{ fontWeight: 700, color: '#002d44', textDecoration: 'underline' }}
      >
        www.autenticos.co
      </span>
      .
    </p>
  </div>
);

const splitLabel = (text = '') => {
  if (!text.includes(':')) return { lead: '', rest: text };
  const idx = text.indexOf(':');
  const rawRest = text.slice(idx + 1).trim();
  const rest = rawRest ? rawRest.charAt(0).toUpperCase() + rawRest.slice(1) : '';
  return { lead: text.slice(0, idx).trim(), rest };
};

const PdfEnneagramRing = ({ activeType, size = 192 }) => {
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
    <svg
      width={size}
      height={size}
      viewBox="0 0 400 400"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, zIndex: 1 }}
    >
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

        const pathData = `M ${iX1.toFixed(2)} ${iY1.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${iX2.toFixed(2)} ${iY2.toFixed(2)} A ${innerRadius} ${innerRadius} 0 0 0 ${iX1.toFixed(2)} ${iY1.toFixed(2)}`;

        const textRadius = (radius + innerRadius) / 2;
        const tx = centerX + textRadius * Math.sin((startAngle + endAngle) / 2);
        const ty = centerY - textRadius * Math.cos((startAngle + endAngle) / 2);

        return (
          <g key={t}>
            <path
              d={pathData}
              fill={isActive ? color : 'rgba(255, 255, 255, 0.12)'}
              stroke={isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.22)'}
              strokeWidth={isActive ? 2 : 1.2}
            />
            <text
              x={tx.toFixed(1)}
              y={(ty + 6).toFixed(1)}
              fill={isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.65)'}
              textAnchor="middle"
              fontSize={isActive ? '19' : '15'}
              fontWeight="800"
              fontFamily="Poppins, Arial, sans-serif"
            >
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const EneagramaReportTemplate = forwardRef(
  ({ type, details, winner, rivals = [], user = {} }, ref) => {
    if (!type || !details || !winner) return null;

    const userName = user?.name || '';
    const dateStr = new Date().toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const metaParts = [userName, dateStr].filter(Boolean);
    const hasDiff = Array.isArray(rivals) && rivals.length > 0;
    const totalPages = 4;

    const growth = splitLabel(details.paths?.growth || '');
    const stress = splitLabel(details.paths?.stress || '');
    const pathMsg = splitLabel(details.paths?.msg || '');

    return (
      <div className="t360-pdf-root" ref={ref}>
        {/* ══════════════════════════════════════════════════════════
            PÁGINA 1 DE 4: PORTADA + 1. COMPRENDIENDO + 2. MOTIVACIONES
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
              padding: '24px 44px 22px',
              overflow: 'hidden',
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
                style={{ height: 27, marginBottom: 3 }}
              />
              <span className="t360-pdf-eyebrow">ENEAGRAMA · ANÁLISIS AVANZADO</span>
              <div
                style={{
                  display: 'inline-flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  maxWidth: '100%',
                  gap: 3,
                }}
              >
                <h1 className="t360-pdf-hero-title" style={{ fontSize: 27 }}>
                  Tu perfil es <span>Eneatipo {type}</span>
                </h1>
                <div style={{ fontSize: 19, fontWeight: 700, color: '#f0d878', lineHeight: 1.2, marginTop: 1 }}>
                  {winner.name}
                </div>
              </div>
              {metaParts.length > 0 && (
                <p className="t360-pdf-hero-date" style={{ fontSize: 12 }}>{metaParts.join(' · ')}</p>
              )}
            </div>

            <div
              style={{
                flexShrink: 0,
                position: 'relative',
                width: 192,
                height: 192,
                margin: '-18px 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: -14,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle, rgba(221, 190, 61, 0.34) 0%, rgba(221, 190, 61, 0.12) 48%, rgba(221, 190, 61, 0) 72%)',
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              />
              <PdfEnneagramRing activeType={type} size={192} />
              <img
                src={`/test-eneagrama/eneatipo-${type}.png`}
                alt={`Eneatipo ${type}`}
                crossOrigin="anonymous"
                width={144}
                height={144}
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: 144,
                  height: 144,
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </header>

          <div className="t360-pdf-body" style={{ padding: '32px 44px 22px', gap: 32 }}>
            <div>
              <PdfSectionHead icon={Info} title="Comprendiendo tu eneatipo" />
              <div
                className="t360-pdf-card"
                style={{ padding: '22px 26px', borderLeft: '4px solid #002d44', marginBottom: 18 }}
              >
                <div
                  style={{
                    fontSize: 10.2,
                    fontWeight: 700,
                    letterSpacing: '0.09em',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    marginBottom: 8,
                  }}
                >
                  Una breve descripción
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: '#1e293b', lineHeight: 1.66 }}>
                  {details.description}
                </p>
              </div>

              <div className="t360-pdf-b411" style={{ padding: '20px 26px' }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.09em',
                    color: '#9c7a12',
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  Frase interna que suele repetirse
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 15.5,
                    fontStyle: 'italic',
                    fontWeight: 600,
                    color: '#002d44',
                    lineHeight: 1.5,
                  }}
                >
                  “{details.phrase}”
                </p>
              </div>
            </div>

            <div>
              <PdfSectionHead icon={Target} title="Motivaciones centrales" />
              <div className="t360-pdf-grid-2" style={{ gap: 18, marginBottom: 18 }}>
                <div className="t360-pdf-card t360-pdf-card-navy" style={{ padding: '22px 24px' }}>
                  <div
                    style={{
                      fontSize: 10.2,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: '#9c7a12',
                      textTransform: 'uppercase',
                      marginBottom: 8,
                    }}
                  >
                    Miedo básico
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#002d44', fontWeight: 600, lineHeight: 1.52 }}>
                    {details.motivations?.fear}
                  </p>
                </div>

                <div className="t360-pdf-card t360-pdf-card-gold" style={{ padding: '22px 24px' }}>
                  <div
                    style={{
                      fontSize: 10.2,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: '#9c7a12',
                      textTransform: 'uppercase',
                      marginBottom: 8,
                    }}
                  >
                    Deseo básico
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#002d44', fontWeight: 600, lineHeight: 1.52 }}>
                    {details.motivations?.desire}
                  </p>
                </div>
              </div>

              <div
                style={{
                  padding: '18px 22px',
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.62 }}>
                  {details.motivations?.msg}
                </p>
              </div>
            </div>

            <div className="t360-pdf-ref-item" style={{ marginTop: 'auto', padding: '16px 20px' }}>
              <strong style={{ fontSize: 12 }}>Nota sobre este informe</strong>
              <p style={{ fontSize: 11.4, lineHeight: 1.54, marginTop: 4 }}>
                Este documento resume tu perfil dominante según el análisis avanzado de Eneagrama de Auténticos. Es una herramienta de autoconocimiento y desarrollo de liderazgo, no una etiqueta fija.
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Eneagrama Eneatipo {type}</span>
            <span>Página 1 de {totalPages}</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 2 DE 4: 3. TU ESTRUCTURA + 4. DINÁMICA DE CRECIMIENTO
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow={`ENEATIPO ${type} · ESTRUCTURA Y DINÁMICA`}
            title="Tu estructura y camino de crecimiento"
          />

          <div className="t360-pdf-body" style={{ padding: '32px 44px 22px', gap: 34 }}>
            <div>
              <PdfSectionHead icon={Layers} title="Tu estructura" />
              <div style={{ borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden', marginBottom: 16 }}>
                {[
                  ['Centro de inteligencia', details.triads?.center],
                  ['Buscas', details.triads?.seeking],
                  ['Estrategia relacional', details.triads?.social],
                  ['Emoción base', details.triads?.coping],
                ].map(([label, val], idx) => (
                  <div
                    key={label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '205px minmax(0, 1fr)',
                      gap: 16,
                      padding: '16px 22px',
                      borderTop: idx === 0 ? 'none' : '1px solid #e2e8f0',
                      background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#002d44' }}>{label}</div>
                    <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.54, whiteSpace: 'pre-line' }}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>
              {details.triads?.desc && (
                <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.64, whiteSpace: 'pre-line' }}>
                  {details.triads.desc}
                </p>
              )}
            </div>

            <div>
              <PdfSectionHead icon={TrendingUp} title="Dinámica de crecimiento" />

              <div
                className="t360-pdf-card"
                style={{
                  padding: '20px 24px',
                  borderLeft: '4px solid #2b7a62',
                  background: '#f4faf7',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 12.6, fontWeight: 800, color: '#1f5c4d', marginBottom: 6 }}>
                  {growth.lead || 'En crecimiento'}
                </div>
                <p style={{ margin: 0, fontSize: 12.8, color: '#1e293b', lineHeight: 1.62 }}>
                  {growth.rest}
                </p>
              </div>

              <div
                className="t360-pdf-card"
                style={{
                  padding: '20px 24px',
                  borderLeft: '4px solid #a64d4d',
                  background: '#fdf6f6',
                  marginBottom: 18,
                }}
              >
                <div style={{ fontSize: 12.6, fontWeight: 800, color: '#8a3434', marginBottom: 6 }}>
                  {stress.lead || 'En estrés'}
                </div>
                <p style={{ margin: 0, fontSize: 12.8, color: '#1e293b', lineHeight: 1.62 }}>
                  {stress.rest}
                </p>
              </div>

              <div className="t360-pdf-b411" style={{ padding: '20px 24px' }}>
                <div style={{ fontSize: 12.2, fontWeight: 800, color: '#9c7a12', marginBottom: 6 }}>
                  {pathMsg.lead || 'En tu mejor estado'}
                </div>
                <p style={{ margin: 0, fontSize: 12.8, color: '#002d44', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                  {pathMsg.rest}
                </p>
              </div>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Eneagrama Eneatipo {type}</span>
            <span>Página 2 de {totalPages}</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 3 DE 4: 5. PATRÓN AUTOMÁTICO + 6. IMPACTO EN EL CUERPO
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow={`ENEATIPO ${type} · REACCIÓN AUTOMÁTICA`}
            title="Tu patrón automático e impacto corporal"
          />

          <div className="t360-pdf-body" style={{ padding: '32px 44px 22px', gap: 34 }}>
            {details.automaticPattern && (
              <div>
                <PdfSectionHead icon={Zap} title="Tu patrón automático en 5 pasos" />
                <div className="t360-pdf-grid-2" style={{ gap: 20 }}>
                  <div
                    className="t360-pdf-card"
                    style={{ padding: '22px 24px', borderTop: '3px solid #a64d4d', background: '#fdf6f6' }}
                  >
                    <h3 style={{ margin: '0 0 14px', fontSize: 13.5, fontWeight: 800, color: '#8a3434' }}>
                      Lo que más te activa
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                      {(details.automaticPattern.activators || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: '#a64d4d',
                              flexShrink: 0,
                              marginTop: 7,
                            }}
                          />
                          <span style={{ fontSize: 12.8, color: '#1e293b', lineHeight: 1.54 }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className="t360-pdf-card"
                    style={{ padding: '22px 24px', borderTop: '3px solid #2f5b7a', background: '#f5f8fb' }}
                  >
                    <h3 style={{ margin: '0 0 14px', fontSize: 13.5, fontWeight: 800, color: '#1e4766' }}>
                      Ante lo inesperado, sueles
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                      {(details.automaticPattern.responses || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: '#2f5b7a',
                              flexShrink: 0,
                              marginTop: 7,
                            }}
                          />
                          <span style={{ fontSize: 12.8, color: '#1e293b', lineHeight: 1.54 }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {details.bodyImpact && (
              <div>
                <PdfSectionHead icon={Wind} title="Impacto en el cuerpo" />
                <p style={{ margin: '0 0 14px', fontSize: 12.8, color: '#475569', lineHeight: 1.58 }}>
                  {details.bodyImpact.intro}
                </p>
                <div className="t360-pdf-card" style={{ padding: '22px 26px', borderLeft: '4px solid #ddbe3d' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {(details.bodyImpact.items || []).map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            background: '#c9a227',
                            flexShrink: 0,
                            marginTop: 6,
                          }}
                        />
                        <span style={{ fontSize: 13, color: '#0f172a', lineHeight: 1.54 }}>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="t360-pdf-ref-item" style={{ marginTop: 'auto', padding: '16px 20px' }}>
              <strong style={{ fontSize: 12.2 }}>Clave práctica</strong>
              <p style={{ fontSize: 11.8, lineHeight: 1.54, marginTop: 4 }}>
                Reconocer la señal física antes de responder te da un segundo de pausa para elegir una acción consciente en lugar de repetir el hábito automático.
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Eneagrama Eneatipo {type}</span>
            <span>Página 3 de {totalPages}</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 4 DE 4: 7. LIDERAZGO + 8. CONSEJOS + 9. DIFERENCIACIÓN
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow={`ENEATIPO ${type} · LIDERAZGO Y DIFERENCIACIÓN`}
            title="Estilo de liderazgo, consejos y diferenciación"
          />

          <div className="t360-pdf-body" style={{ padding: '22px 44px 16px', gap: 20 }}>
            {details.leadershipStyle && (
              <div>
                <PdfSectionHead icon={Shield} title="Tu estilo de liderazgo" marginBottom={11} />
                <div className="t360-pdf-grid-2" style={{ gap: 16, marginBottom: 12 }}>
                  <div
                    className="t360-pdf-card"
                    style={{ padding: '15px 18px', borderTop: '3px solid #2b7a62', background: '#f4faf7' }}
                  >
                    <h3 style={{ margin: '0 0 10px', fontSize: 12.4, fontWeight: 800, color: '#1f5c4d' }}>
                      Fortalezas
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(details.leadershipStyle.strengths || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          <span style={{ color: '#2b7a62', fontWeight: 800, fontSize: 12.4, lineHeight: 1.4 }}>✓</span>
                          <span style={{ fontSize: 11.8, color: '#1e293b', lineHeight: 1.44 }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className="t360-pdf-card"
                    style={{ padding: '15px 18px', borderTop: '3px solid #a64d4d', background: '#fdf6f6' }}
                  >
                    <h3 style={{ margin: '0 0 10px', fontSize: 12.4, fontWeight: 800, color: '#8a3434' }}>
                      Riesgos
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(details.leadershipStyle.risks || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          <span style={{ color: '#a64d4d', fontWeight: 800, fontSize: 12.4, lineHeight: 1.4 }}>!</span>
                          <span style={{ fontSize: 11.8, color: '#1e293b', lineHeight: 1.44 }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {details.leadershipStyle.footer && (
                  <div className="t360-pdf-b411" style={{ padding: '12px 17px' }}>
                    <p style={{ margin: 0, fontSize: 11.6, fontStyle: 'italic', color: '#002d44', lineHeight: 1.5 }}>
                      {details.leadershipStyle.footer}
                    </p>
                  </div>
                )}
              </div>
            )}

            {details.leadership && (
              <div>
                <PdfSectionHead icon={Lightbulb} title="Consejos para el liderazgo" marginBottom={11} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {details.leadership.map((item, idx) => (
                    <div
                      key={idx}
                      className="t360-pdf-card"
                      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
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
                        {idx + 1}
                      </span>
                      <p style={{ margin: 0, fontSize: 11.8, color: '#1e293b', lineHeight: 1.46 }}>
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hasDiff && (
              <div>
                <PdfSectionHead icon={HelpCircle} title="Análisis de diferenciación" marginBottom={11} />
                <p style={{ margin: '0 0 12px', fontSize: 11.5, color: '#475569', lineHeight: 1.48 }}>
                  Es común que tu perfil muestre rasgos de otros eneatipos. Aquí te explicamos por qué <strong>no</strong> eres los otros dos tipos que estuvieron cerca en tu puntaje:
                </p>

                <div className="t360-pdf-grid-2" style={{ gap: 14 }}>
                  {rivals.map((rival) => (
                    <div
                      key={rival.type}
                      className="t360-pdf-card"
                      style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 15px',
                          background: '#f1f5f9',
                          borderBottom: '1px solid #e2e8f0',
                        }}
                      >
                        <span
                          style={{
                            padding: '2.5px 10px',
                            borderRadius: 999,
                            background: '#002d44',
                            color: '#ddbe3d',
                            fontSize: 10.4,
                            fontWeight: 800,
                          }}
                        >
                          T{type}
                        </span>
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>VS</span>
                        <span
                          style={{
                            padding: '2.5px 10px',
                            borderRadius: 999,
                            background: '#ffffff',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            fontSize: 10.4,
                            fontWeight: 800,
                          }}
                        >
                          T{rival.type}
                        </span>
                      </div>
                      <div style={{ padding: '14px 16px' }}>
                        <h3 style={{ margin: '0 0 6px', fontSize: 12.5, fontWeight: 800, color: '#002d44' }}>
                          ¿Por qué no Eneatipo {rival.type}?
                        </h3>
                        <p style={{ margin: 0, fontSize: 11.6, color: '#334155', lineHeight: 1.52 }}>
                          {differentiationInfo[type]?.[rival.type] ||
                            `Aunque compartes rasgos con el tipo ${rival.type}, tu motivación profunda de ${winner.name} prevalece.`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <PdfContactFooterBox />
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Eneagrama Eneatipo {type}</span>
            <span>Página 4 de {totalPages}</span>
          </footer>
        </section>
      </div>
    );
  }
);

EneagramaReportTemplate.displayName = 'EneagramaReportTemplate';

export default EneagramaReportTemplate;
