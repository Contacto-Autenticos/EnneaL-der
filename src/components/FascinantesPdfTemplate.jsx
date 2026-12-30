import React, { forwardRef } from 'react';
import {
  getBienestarLevel,
  BIENESTAR_LEVELS,
  LEVEL_READINGS,
  WHAT_YOU_SEE_PARAGRAPHS,
  WHAT_TO_DO_PARAGRAPHS,
  ACTION_STEPS,
  CLOSING_QUOTE,
} from '../data/fascinantesReportContent';
import './Test360PdfTemplate.css';

const PDF_DOMAIN_ORDER = [
  { id: 'corporal', label: 'CORPORAL', color: '#cc0000', angleDeg: -90 },
  { id: 'mental', label: 'MENTAL', color: '#ff9100', angleDeg: -30 },
  { id: 'emocional', label: 'EMOCIONAL', color: '#c9a227', angleDeg: 30 },
  { id: 'social', label: 'SOCIAL', color: '#16a34a', angleDeg: 90 },
  { id: 'espiritual', label: 'ESPIRITUAL', color: '#0284c7', angleDeg: 150 },
  { id: 'financiero', label: 'FINANCIERO', color: '#9333ea', angleDeg: 210 },
];

const DOT_COLORS = {
  corporal: '#cc0000',
  mental: '#ff9100',
  emocional: '#c9a227',
  social: '#16a34a',
  espiritual: '#0284c7',
  financiero: '#9333ea',
};

const toRad = (deg) => (deg * Math.PI) / 180;

const PdfHexRadar = ({ domainScores = [] }) => {
  const cx = 180;
  const cy = 148;
  const maxR = 88;
  const byId = Object.fromEntries(domainScores.map((d) => [d.id, d]));

  const pt = (r, deg) => ({
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  });

  const polygonStr = (ratios) =>
    PDF_DOMAIN_ORDER.map((meta, idx) => {
      const p = pt(maxR * ratios[idx], meta.angleDeg);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  const rings = [1, 0.75, 0.5, 0.25];
  const ringFills = ['#f8fafc', '#f1f5f9', '#e8eef5', '#e2e8f0'];

  const scoreRatios = PDF_DOMAIN_ORDER.map((meta) => {
    const score = Number(byId[meta.id]?.score || 0);
    return Math.max(0.06, Math.min(1, score / 70));
  });

  return (
    <svg
      width={316}
      height={260}
      viewBox="0 0 360 296"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', margin: '0 auto', overflow: 'visible' }}
    >
      {rings.map((ratio, i) => (
        <polygon
          key={`ring-${ratio}`}
          points={polygonStr(PDF_DOMAIN_ORDER.map(() => ratio))}
          fill={ringFills[i]}
          stroke="#94a3b8"
          strokeWidth={ratio === 1 ? 1.5 : 1.1}
          strokeOpacity={ratio === 1 ? 0.95 : 0.75}
        />
      ))}

      {PDF_DOMAIN_ORDER.map((meta) => {
        const outer = pt(maxR, meta.angleDeg);
        return (
          <line
            key={`spoke-${meta.id}`}
            x1={cx}
            y1={cy}
            x2={outer.x.toFixed(1)}
            y2={outer.y.toFixed(1)}
            stroke="#94a3b8"
            strokeWidth={1.1}
            strokeOpacity={0.75}
          />
        );
      })}

      <polygon
        points={polygonStr(scoreRatios)}
        fill="rgba(221, 190, 61, 0.42)"
        stroke="#b89217"
        strokeWidth={2.6}
        strokeLinejoin="round"
      />

      {PDF_DOMAIN_ORDER.map((meta, idx) => {
        const score = Number(byId[meta.id]?.score || 0);
        const pct = Math.round((score / 70) * 100);
        const node = pt(maxR * scoreRatios[idx], meta.angleDeg);
        const pill = pt(Math.max(24, maxR * scoreRatios[idx]), meta.angleDeg);

        return (
          <g key={`val-${meta.id}`}>
            <circle
              cx={node.x.toFixed(1)}
              cy={node.y.toFixed(1)}
              r={4.2}
              fill="#ffffff"
              stroke="#b89217"
              strokeWidth={2.1}
            />
            <rect
              x={(pill.x - 16).toFixed(1)}
              y={(pill.y - 9).toFixed(1)}
              width={32}
              height={18}
              rx={4}
              fill="#1e293b"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={0.8}
            />
            <text
              x={pill.x.toFixed(1)}
              y={(pill.y + 3.6).toFixed(1)}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="9.4"
              fontWeight="700"
              fontFamily="Poppins, Arial, sans-serif"
            >
              {pct}%
            </text>
          </g>
        );
      })}

      {PDF_DOMAIN_ORDER.map((meta) => {
        if (meta.id === 'corporal') {
          return (
            <g key={`lbl-${meta.id}`}>
              <text
                x={cx}
                y={22}
                textAnchor="middle"
                fill="#64748b"
                fontSize="8"
                fontWeight="700"
                fontFamily="Poppins, Arial, sans-serif"
                letterSpacing="0.8"
              >
                DOMINIO
              </text>
              <circle cx={cx - 33} cy={35} r={3.5} fill={meta.color} />
              <text
                x={cx + 3}
                y={38}
                textAnchor="middle"
                fill="#002d44"
                fontSize="9.4"
                fontWeight="800"
                fontFamily="Poppins, Arial, sans-serif"
              >
                {meta.label}
              </text>
            </g>
          );
        }

        if (meta.id === 'social') {
          return (
            <g key={`lbl-${meta.id}`}>
              <circle cx={cx - 26} cy={262} r={3.5} fill={meta.color} />
              <text
                x={cx + 4}
                y={265}
                textAnchor="middle"
                fill="#002d44"
                fontSize="9.4"
                fontWeight="800"
                fontFamily="Poppins, Arial, sans-serif"
              >
                {meta.label}
              </text>
              <text
                x={cx}
                y={279}
                textAnchor="middle"
                fill="#64748b"
                fontSize="8"
                fontWeight="700"
                fontFamily="Poppins, Arial, sans-serif"
                letterSpacing="0.8"
              >
                DOMINIO
              </text>
            </g>
          );
        }

        const outer = pt(maxR, meta.angleDeg);
        const isRight = meta.angleDeg === -30 || meta.angleDeg === 30;
        const textX = isRight ? outer.x + 21 : outer.x - 21;
        const dotX = isRight ? outer.x + 13 : outer.x - 13;
        const anchor = isRight ? 'start' : 'end';

        return (
          <g key={`lbl-${meta.id}`}>
            <circle cx={dotX.toFixed(1)} cy={(outer.y + 1).toFixed(1)} r={3.5} fill={meta.color} />
            <text
              x={textX.toFixed(1)}
              y={(outer.y - 5).toFixed(1)}
              textAnchor={anchor}
              fill="#64748b"
              fontSize="7.8"
              fontWeight="700"
              fontFamily="Poppins, Arial, sans-serif"
              letterSpacing="0.7"
            >
              DOMINIO
            </text>
            <text
              x={textX.toFixed(1)}
              y={(outer.y + 8).toFixed(1)}
              textAnchor={anchor}
              fill="#002d44"
              fontSize="9.2"
              fontWeight="800"
              fontFamily="Poppins, Arial, sans-serif"
            >
              {meta.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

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
          fontSize: 9.5,
          fontWeight: 700,
          letterSpacing: '0.12em',
          color: '#f0d878',
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
        {title}
      </div>
    </div>
    <img
      src="/marca/Logo-Blanco.png"
      alt="Auténticos"
      crossOrigin="anonymous"
      style={{ height: 24, width: 'auto' }}
    />
  </header>
);

const PdfActionStepCard = ({ step }) => (
  <div
    className="t360-pdf-card"
    style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: 14,
      padding: '15px 18px',
    }}
  >
    <div
      style={{
        width: 30,
        height: 30,
        borderRadius: '50%',
        background: '#002d44',
        color: '#ddbe3d',
        fontSize: 13,
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 2,
      }}
    >
      {step.num}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <h3 style={{ margin: '0 0 5px', fontSize: 13, fontWeight: 700, color: '#002d44' }}>
        {step.num}. {step.title}
      </h3>
      <p style={{ margin: '0 0 9px', fontSize: 11, color: '#334155', lineHeight: 1.52 }}>
        {step.text}
      </p>
      <div
        style={{
          padding: '8px 12px',
          borderRadius: 6,
          background: '#fffbeb',
          borderLeft: '3px solid #ddbe3d',
        }}
      >
        <p style={{ margin: 0, fontSize: 10.6, fontWeight: 700, color: '#002d44', lineHeight: 1.4 }}>
          {step.insight}
        </p>
      </div>
    </div>
  </div>
);

const FascinantesPdfTemplate = forwardRef(
  ({ domainScores = [], analysis = null, userName = '', dateStr = '' }, ref) => {
    if (!analysis || domainScores.length === 0) return null;

    const fecha =
      dateStr ||
      new Date().toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

    const totalScore = domainScores.reduce((sum, s) => sum + Number(s.score || 0), 0);
    const userLevel = getBienestarLevel(totalScore);
    const levelObj = BIENESTAR_LEVELS.find((l) => l.level === userLevel) || BIENESTAR_LEVELS[2];
    const currentReading = LEVEL_READINGS[userLevel] || LEVEL_READINGS[3];

    const getScore = (id) => domainScores.find((d) => d.id === id)?.score || 0;
    const orderedDomains = [...domainScores].sort((a, b) => b.score - a.score);
    const topDomainId = orderedDomains[0]?.id;
    const minScore = Math.min(...domainScores.map((d) => d.score));
    const maxScore = Math.max(...domainScores.map((d) => d.score));
    const metaParts = [userName, fecha].filter(Boolean);

    return (
      <div ref={ref} className="t360-pdf-root">
        {/* ══════════════════════════════════════════════════════════
            PÁGINA 1 DE 5: PORTADA, RADAR + TABLA BIENESTAR INTEGRAL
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
              padding: '20px 44px 18px',
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 5,
              }}
            >
              <img
                src="/marca/Logo-Blanco.png"
                alt="Auténticos"
                className="t360-pdf-hero-logo"
                crossOrigin="anonymous"
                style={{ height: 26, marginBottom: 2 }}
              />
              <span className="t360-pdf-eyebrow">TEST DE 6 DOMINIOS</span>
              <h1 className="t360-pdf-hero-title">
                Tu estado es <span>{analysis.name}</span>
              </h1>
              <p className="t360-pdf-hero-date">
                <strong style={{ color: '#f0d878', fontWeight: 700 }}>
                  Puntaje {totalScore} / 420 · Nivel {userLevel}: {levelObj.name}
                </strong>
                {metaParts.length > 0 ? ` · ${metaParts.join(' · ')}` : ''}
              </p>
            </div>

            <div
              style={{
                flexShrink: 0,
                width: 118,
                height: 118,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background:
                  'radial-gradient(circle, rgba(226, 200, 255, 0.28) 0%, rgba(216, 180, 254, 0.08) 58%, transparent 74%)',
              }}
            >
              <img
                src="/test-6-dominios/Autodiagnostico_6_dominios.webp"
                alt="Moneda conmemorativa Test de 6 Dominios"
                crossOrigin="anonymous"
                width={108}
                height={108}
                style={{
                  width: 108,
                  height: 108,
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </header>

          <div className="t360-pdf-body" style={{ padding: '16px 44px 14px', gap: 14 }}>
            {/* Radar + 6 barras */}
            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 2 }}>
                Mapa de los 6 dominios
              </h2>
              <p className="t360-pdf-sec-sub" style={{ marginBottom: 8 }}>
                En las siguientes tablas encontrarás tu resultado y la escala de bienestar integral en la que te encuentras.
              </p>
              <div
                className="t360-pdf-card"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '320px minmax(0, 1fr)',
                  gap: 16,
                  alignItems: 'center',
                  padding: '12px 16px',
                }}
              >
                <div style={{ width: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <PdfHexRadar domainScores={domainScores} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {orderedDomains.map((d) => {
                    const pct = Math.round((d.score / 70) * 100);
                    const isTop = d.id === topDomainId;
                    const isLow = minScore < maxScore && d.score === minScore;
                    return (
                      <div key={d.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 10.6,
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              color: '#002d44',
                              fontWeight: isTop ? 800 : 700,
                            }}
                          >
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                background: DOT_COLORS[d.id] || '#335c75',
                                display: 'inline-block',
                              }}
                            />
                            {d.domain}
                          </span>
                          <span style={{ color: isLow ? '#8a3434' : '#002d44', fontWeight: 700 }}>
                            {d.score}/70 ({pct}%)
                          </span>
                        </div>
                        <div
                          style={{
                            width: '100%',
                            height: 8,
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
                                : isLow
                                ? '#a64d4d'
                                : '#335c75',
                            }}
                          />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 9.2,
                            color: '#64748b',
                          }}
                        >
                          <span>{d.interpretation}</span>
                          <span>{isTop ? 'Fortaleza principal' : isLow ? 'Atención prioritaria' : ''}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tabla resumen de puntajes */}
            <div style={{ borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 10.6 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', color: '#002d44' }}>
                    {['Corporal', 'Mental', 'Emocional', 'Social', 'Espiritual', 'Financiero', 'Total'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '9px 6px',
                          borderBottom: '1px solid #e2e8f0',
                          fontWeight: 700,
                          textAlign: 'center',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ background: '#ffffff', color: '#0f172a' }}>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('corporal')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('mental')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('emocional')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('social')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('espiritual')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center' }}>{getScore('financiero')}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'center', fontWeight: 800, color: '#002d44', background: '#fef0b3', borderLeft: '2px solid #c9a227' }}>
                      {totalScore}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Tabla Estado de Bienestar Integral */}
            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 6 }}>
                Estado de Bienestar Integral
              </h2>
              <div style={{ borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.4 }}>
                  <thead>
                    <tr style={{ background: '#002d44', color: '#ffffff' }}>
                      <th style={{ padding: '9px 8px', width: 48, textAlign: 'center', fontWeight: 700 }}>Luz</th>
                      <th style={{ padding: '9px 8px', width: 54, textAlign: 'center', fontWeight: 700 }}>Nivel</th>
                      <th style={{ padding: '9px 10px', width: 92, textAlign: 'center', fontWeight: 700 }}>Rango</th>
                      <th style={{ padding: '9px 12px', textAlign: 'left', fontWeight: 700 }}>Estado de Bienestar Integral</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BIENESTAR_LEVELS.map((l) => {
                      const isActive = l.level === userLevel;
                      const activeBorderY = isActive
                        ? { borderTop: '2px solid #c9a227', borderBottom: '2px solid #c9a227' }
                        : { borderTop: '1px solid #e2e8f0' };
                      return (
                        <tr
                          key={l.level}
                          style={{
                            background: isActive ? '#fef0b3' : '#ffffff',
                          }}
                        >
                          <td
                            style={{
                              padding: '9px 8px',
                              textAlign: 'center',
                              ...activeBorderY,
                              ...(isActive ? { borderLeft: '4px solid #c9a227' } : {}),
                            }}
                          >
                            <span
                              style={{
                                display: 'inline-block',
                                width: 13,
                                height: 13,
                                borderRadius: '50%',
                                background: l.color,
                                verticalAlign: 'middle',
                              }}
                            />
                          </td>
                          <td
                            style={{
                              padding: '9px 8px',
                              textAlign: 'center',
                              fontWeight: isActive ? 800 : 600,
                              color: '#002d44',
                              ...activeBorderY,
                            }}
                          >
                            {l.level}
                          </td>
                          <td
                            style={{
                              padding: '9px 10px',
                              textAlign: 'center',
                              fontWeight: isActive ? 700 : 500,
                              whiteSpace: 'nowrap',
                              color: isActive ? '#002d44' : '#334155',
                              ...activeBorderY,
                            }}
                          >
                            {l.range}
                          </td>
                          <td
                            style={{
                              padding: '9px 12px',
                              color: isActive ? '#002d44' : '#475569',
                              fontWeight: isActive ? 700 : 400,
                              lineHeight: 1.4,
                              ...activeBorderY,
                              ...(isActive ? { borderRight: '2px solid #c9a227' } : {}),
                            }}
                          >
                            {l.status}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="t360-pdf-ref-item" style={{ marginTop: 'auto', padding: '10px 14px' }}>
              <strong>Escala por dominio (14 preguntas cada uno)</strong>
              <p style={{ fontSize: 9.8, lineHeight: 1.4 }}>
                Crítico: 14–25 pts · Bajo: 26–36 pts · Medio: 37–47 pts · Alto: 48–58 pts · Óptimo: 59–70 pts · Total general: 84–420 pts.
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de 6 Dominios</span>
            <span>Página 1 de 5</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 2 DE 5: LO QUE ESTÁS VIENDO + LECTURA DEL RESULTADO
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow="TEST DE 6 DOMINIOS · REFLEXIÓN Y LECTURA"
            title="Lo que estás viendo y tu nivel actual"
          />

          <div className="t360-pdf-body" style={{ padding: '24px 44px 18px', gap: 20 }}>
            <div className="t360-pdf-card" style={{ padding: '20px 24px', borderLeft: '4px solid #002d44' }}>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 10 }}>
                Lo que estás viendo
              </h2>
              <p style={{ margin: '0 0 10px', fontSize: 11.4, color: '#0f172a', lineHeight: 1.56 }}>
                <strong>{userName || 'Usuario'}</strong>, lo que aparece aquí no es una verdad absoluta, pero tampoco es casualidad.
              </p>
              {WHAT_YOU_SEE_PARAGRAPHS.map((p, idx) => (
                <p
                  key={idx}
                  style={{
                    margin: idx === WHAT_YOU_SEE_PARAGRAPHS.length - 1 ? 0 : '0 0 10px',
                    fontSize: 11.2,
                    color: '#334155',
                    lineHeight: 1.56,
                  }}
                >
                  {p}
                </p>
              ))}
            </div>

            <div className="t360-pdf-card" style={{ padding: '22px 24px', borderTop: `4px solid ${currentReading.color}` }}>
              <div style={{ fontSize: 9.8, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
                Lectura del resultado
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: currentReading.color,
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#002d44' }}>
                  {currentReading.title}
                </h2>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 13, fontStyle: 'italic', fontWeight: 600, color: '#475569' }}>
                {currentReading.subtitle}
              </p>

              {currentReading.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  style={{
                    margin: idx === currentReading.paragraphs.length - 1 ? '0 0 14px' : '0 0 9px',
                    fontSize: 11.2,
                    color: '#334155',
                    lineHeight: 1.56,
                  }}
                >
                  {p}
                </p>
              ))}

              <div className="t360-pdf-b411" style={{ padding: '12px 16px' }}>
                <p style={{ margin: 0, fontSize: 11, fontWeight: 600, color: '#002d44', lineHeight: 1.48 }}>
                  {currentReading.step}
                </p>
              </div>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de 6 Dominios</span>
            <span>Página 2 de 5</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 3 DE 5: ANÁLISIS, DOMINIOS Y ¿QUÉ HACES CON ESTO?
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow="TEST DE 6 DOMINIOS · ANÁLISIS INTEGRAL"
            title={`Patrón actual: ${analysis.name}`}
          />

          <div className="t360-pdf-body" style={{ padding: '20px 44px 16px', gap: 15 }}>
            <div className="t360-pdf-grid-2" style={{ gap: 14 }}>
              <div className="t360-pdf-card t360-pdf-card-navy" style={{ padding: '14px 16px' }}>
                <h3 className="t360-pdf-card-title" style={{ marginBottom: 6 }}>
                  Explicación breve
                </h3>
                <p style={{ margin: 0, fontSize: 10.8, color: '#334155', lineHeight: 1.5 }}>
                  {analysis.explanation}
                </p>
              </div>

              <div className="t360-pdf-card t360-pdf-card-gold" style={{ padding: '14px 16px' }}>
                <h3 className="t360-pdf-card-title" style={{ marginBottom: 6 }}>
                  Requiere atención
                </h3>
                <p style={{ margin: 0, fontSize: 10.8, color: '#334155', lineHeight: 1.5 }}>
                  {analysis.critical}
                </p>
              </div>
            </div>

            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 7 }}>
                Recomendaciones prioritarias
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {(analysis.recommendations || []).map((rec, i) => (
                  <div
                    key={i}
                    className="t360-pdf-card"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px' }}
                  >
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: '#002d44',
                        color: '#ddbe3d',
                        fontSize: 11,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {i + 1}
                    </span>
                    <p style={{ margin: 0, fontSize: 10.9, color: '#1e293b', lineHeight: 1.44 }}>
                      {rec}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 7 }}>
                Lectura por dominio
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {orderedDomains.map((d) => {
                  const isLow = minScore < maxScore && d.score === minScore;
                  return (
                    <div
                      key={`def-${d.id}`}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 9,
                        background: isLow ? '#fffcf5' : '#f8fafc',
                        border: `1px solid ${isLow ? '#ead5b7' : '#e2e8f0'}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, fontSize: 10.4 }}>
                        <strong style={{ color: '#002d44' }}>{d.domain}</strong>
                        <span style={{ color: isLow ? '#8a3434' : '#335c75', fontWeight: 700, fontSize: 9.8 }}>
                          {d.interpretation} · {d.score}/70
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: 9.4, color: '#475569', lineHeight: 1.38 }}>
                        {d.definition}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="t360-pdf-card" style={{ padding: '16px 20px', borderLeft: '4px solid #ddbe3d', background: '#fffdf7' }}>
              <h2 className="t360-pdf-sec-title" style={{ marginBottom: 8, color: '#9c7a12' }}>
                ¿Qué haces con esto?
              </h2>
              {WHAT_TO_DO_PARAGRAPHS.map((p, idx) => (
                <p
                  key={idx}
                  style={{
                    margin: idx === WHAT_TO_DO_PARAGRAPHS.length - 1 ? 0 : '0 0 8px',
                    fontSize: 10.6,
                    color: '#334155',
                    lineHeight: 1.5,
                  }}
                >
                  {p}
                </p>
              ))}
            </div>

            <div
              style={{
                marginTop: 'auto',
                padding: '10px 14px',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderLeft: '4px solid #64748b',
              }}
            >
              <p style={{ margin: 0, fontSize: 9.9, color: '#475569', lineHeight: 1.44 }}>
                <strong style={{ color: '#0f172a' }}>Nota importante:</strong> si atraviesas una crisis intensa o síntomas severos, este autodiagnóstico no reemplaza el acompañamiento profesional. Pide ayuda oportunamente.
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de 6 Dominios</span>
            <span>Página 3 de 5</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 4 DE 5: LO QUE SIGUE DESPUÉS DE VERLO (PASOS 1 AL 4)
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow="TEST DE 6 DOMINIOS · PLAN DE ACCIÓN"
            title="Lo que sigue después de verlo (pasos 1 al 4)"
          />

          <div className="t360-pdf-body" style={{ padding: '24px 44px 18px', gap: 16 }}>
            <p style={{ margin: 0, fontSize: 11.4, color: '#475569', lineHeight: 1.5 }}>
              Convierte lo que acabas de ver en acciones pequeñas y sostenibles. Sigue esta secuencia paso a paso:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {ACTION_STEPS.slice(0, 4).map((step) => (
                <PdfActionStepCard key={step.num} step={step} />
              ))}
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de 6 Dominios</span>
            <span>Página 4 de 5</span>
          </footer>
        </section>

        {/* ══════════════════════════════════════════════════════════
            PÁGINA 5 DE 5: PASOS 5 AL 8 + FRASE DE CIERRE + CONTACTO
        ══════════════════════════════════════════════════════════ */}
        <section className="t360-pdf-page">
          <PdfRunHead
            eyebrow="TEST DE 6 DOMINIOS · PLAN DE ACCIÓN"
            title="Lo que sigue después de verlo (pasos 5 al 8)"
          />

          <div className="t360-pdf-body" style={{ padding: '24px 44px 18px', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {ACTION_STEPS.slice(4, 8).map((step) => (
                <PdfActionStepCard key={step.num} step={step} />
              ))}
            </div>

            <div className="t360-pdf-b411" style={{ marginTop: 'auto', padding: '16px 24px', textAlign: 'center' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.6,
                  fontStyle: 'italic',
                  fontWeight: 600,
                  color: '#002d44',
                  lineHeight: 1.55,
                }}
              >
                “{CLOSING_QUOTE}”
              </p>
            </div>

            <div
              style={{
                padding: '14px 18px',
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                textAlign: 'center',
              }}
            >
              <p style={{ margin: 0, fontSize: 11, color: '#475569', lineHeight: 1.55 }}>
                Si necesitas más información, acompañamiento o un proceso personalizado, escríbenos a{' '}
                <strong style={{ color: '#002d44' }}>contacto@autenticos.co</strong> o ingresa a{' '}
                <span
                  data-pdf-link="https://www.autenticos.co/"
                  style={{ fontWeight: 700, color: '#002d44', textDecoration: 'underline' }}
                >
                  www.autenticos.co
                </span>
                .
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de 6 Dominios</span>
            <span>Página 5 de 5</span>
          </footer>
        </section>
      </div>
    );
  }
);

FascinantesPdfTemplate.displayName = 'FascinantesPdfTemplate';

export default FascinantesPdfTemplate;
