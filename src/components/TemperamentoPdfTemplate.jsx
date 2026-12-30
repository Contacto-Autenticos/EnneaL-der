import React, { forwardRef } from 'react';
import './Test360PdfTemplate.css';

const TemperamentoPdfTemplate = forwardRef(
  ({ data, userName = '', counts = null, dateStr = '' }, ref) => {
    if (!data) return null;

    const coinGlowRgb = data.coinGlowRgb || '236, 178, 52';

    const totalCount = counts
      ? Object.values(counts).reduce((sum, n) => sum + Number(n || 0), 0)
      : 0;
    const orderedDist = counts && totalCount > 0
      ? Object.entries(counts)
          .map(([label, value]) => ({
            label,
            value: Number(value || 0),
            pct: Math.round((Number(value || 0) / totalCount) * 100),
          }))
          .sort((a, b) => b.value - a.value)
      : [];

    const fecha =
      dateStr ||
      new Date().toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

    return (
      <div ref={ref} className="t360-pdf-root">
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
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 7,
              }}
            >
              <img
                src="/marca/Logo-Blanco.png"
                alt="Auténticos"
                className="t360-pdf-hero-logo"
                style={{ height: 30, marginBottom: 2 }}
              />
              <span className="t360-pdf-eyebrow">TEST DE TEMPERAMENTO</span>
              <h1 className="t360-pdf-hero-title">
                Tu perfil es <span>{data.title}</span>
              </h1>
              <p className="t360-pdf-hero-date">
                {userName ? `${userName} · ` : ''}{fecha}
              </p>
            </div>

            {data.coinImage && (
              <div
                style={{
                  flexShrink: 0,
                  width: 128,
                  height: 128,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: `radial-gradient(circle, rgba(${coinGlowRgb}, 0.32) 0%, rgba(${coinGlowRgb}, 0.08) 60%, transparent 74%)`,
                }}
              >
                <img
                  src={data.coinImage}
                  alt={`Moneda conmemorativa temperamento ${data.title}`}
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
            )}
          </header>

          <div className="t360-pdf-body" style={{ gap: 20 }}>
            <div className="t360-pdf-callout">
              <p className="t360-pdf-callout-title">
                Rasgo natural: {data.tagline}
              </p>
              <p className="t360-pdf-callout-sub">
                Tu temperamento describe la forma natural en que tiendes a responder, comunicarte y tomar decisiones. No es una etiqueta rígida: es una herramienta para liderarte con mayor conciencia.
              </p>
            </div>

            {orderedDist.length > 0 && (
              <div>
                <h2 className="t360-pdf-sec-title">Distribución de tus respuestas</h2>
                <p className="t360-pdf-sec-sub">
                  Porcentaje de afinidad observado en tus 9 respuestas iniciales.
                </p>
                <div className="t360-pdf-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {orderedDist.map((item) => {
                    const isDominant = item.label === data.title;
                    return (
                      <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#0f172a' }}>
                          <strong style={{ color: isDominant ? '#002d44' : '#334155', fontWeight: isDominant ? 800 : 600 }}>
                            {item.label}{isDominant ? ' · Predominante' : ''}
                          </strong>
                          <span style={{ fontWeight: 700, color: '#002d44' }}>
                            {item.pct}% ({item.value}/{totalCount})
                          </span>
                        </div>
                        <div style={{ width: '100%', height: 10, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                          <span
                            style={{
                              display: 'block',
                              height: '100%',
                              width: `${Math.max(4, item.pct)}%`,
                              borderRadius: 999,
                              background: isDominant
                                ? 'linear-gradient(90deg, #9c7a12 0%, #c9a227 52%, #f0d562 100%)'
                                : '#335c75',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="t360-pdf-grid-2">
              <div className="t360-pdf-card t360-pdf-card-navy" style={{ padding: '18px 20px' }}>
                <h3 className="t360-pdf-card-title">¿Cómo comunicarte contigo?</h3>
                <p style={{ margin: 0, fontSize: 12, color: '#334155', lineHeight: 1.6 }}>
                  {data.description}
                </p>
              </div>

              <div className="t360-pdf-card t360-pdf-card-gold" style={{ padding: '18px 20px' }}>
                <h3 className="t360-pdf-card-title">¿Cómo liderar este perfil?</h3>
                <p style={{ margin: 0, fontSize: 12, color: '#334155', lineHeight: 1.6 }}>
                  {data.leadThemPlain}
                </p>
              </div>
            </div>

            <div className="t360-pdf-b411" style={{ padding: '18px 20px' }}>
              <h3 className="t360-pdf-card-title" style={{ marginBottom: 8 }}>
                Consejos prácticos para tu liderazgo
              </h3>
              <p style={{ margin: 0, fontSize: 12.2, color: '#0f172a', lineHeight: 1.62 }}>
                {data.leadership}
              </p>
            </div>

            <div className="t360-pdf-ref-item" style={{ marginTop: 'auto' }}>
              <strong>Siguiente paso sugerido</strong>
              <p>
                Comparte este perfil con tu equipo o revisa tu avance completo en tu cuenta de la Academia Auténticos (academia.autenticos.co/perfil).
              </p>
            </div>
          </div>

          <footer className="t360-pdf-footer">
            <span>Auténticos · Test de Temperamento</span>
            <span>Página 1 de 1</span>
          </footer>
        </section>
      </div>
    );
  }
);

TemperamentoPdfTemplate.displayName = 'TemperamentoPdfTemplate';

export default TemperamentoPdfTemplate;
