import React, { useState } from 'react';
import { Building2, Search, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { formatScore1 } from '../utils/test360Utils';
import { aggregateB2BReport } from '../utils/test360Engine';

/**
 * Vista de Reporte B2B Agregado y Medición M0 vs M1 (págs. 26-27).
 * - Solo se genera si hay >= MIN_LIDERES_B2B (5) líderes con 360 completo.
 * - Sin nombres, sin ranking de líderes, sin comentarios abiertos.
 */
const Test360B2BPanel = () => {
  const [org, setOrg] = useState('');
  const [programa, setPrograma] = useState('');
  const [cohorte, setCohorte] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rawB2B, setRawB2B] = useState(null);
  const [agg, setAgg] = useState(null);

  const handleConsultar = async (e) => {
    e.preventDefault();
    if (!org.trim()) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const { data, error } = await supabase.rpc('t360_facilitador_reporte_b2b', {
        p_organizacion: org.trim(),
        p_programa: programa.trim() || null,
        p_cohorte: cohorte.trim() || null,
      });
      if (error) throw error;
      setRawB2B(data);
      if (data?.disponible) {
        setAgg(aggregateB2BReport(data.reportes_m0 || [], data.reportes_m1 || []));
      } else {
        setAgg(null);
      }
    } catch (err) {
      console.error('Error consultando reporte B2B:', err);
      setErrorMsg(err?.message || 'No se pudo consultar el reporte B2B.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="t360-fac-card t360-b2b-card">
      <div className="t360-fac-card-head">
        <div className="t360-fac-card-title">
          <span className="t360-fac-icon-badge">
            <Building2 size={18} />
          </span>
          <div>
            <h2>Reporte B2B Agregado y Medición M0 / M1</h2>
            <p className="t360-fac-sub">
              Consulta el reporte organizacional agregado (mínimo 5 líderes con 360 completo; sin nombres ni rankings individuales).
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleConsultar} className="t360-b2b-filter-bar">
        <div className="t360-float-field t360-b2b-float">
          <input
            id="b2b-org"
            type="text"
            className="t360-float-input"
            placeholder=" "
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            required
          />
          <label htmlFor="b2b-org" className="t360-float-label">
            Organización (obligatorio)
          </label>
        </div>

        <div className="t360-float-field t360-b2b-float">
          <input
            id="b2b-programa"
            type="text"
            className="t360-float-input"
            placeholder=" "
            value={programa}
            onChange={(e) => setPrograma(e.target.value)}
          />
          <label htmlFor="b2b-programa" className="t360-float-label">
            Programa (opcional)
          </label>
        </div>

        <div className="t360-float-field t360-b2b-float">
          <input
            id="b2b-cohorte"
            type="text"
            className="t360-float-input"
            placeholder=" "
            value={cohorte}
            onChange={(e) => setCohorte(e.target.value)}
          />
          <label htmlFor="b2b-cohorte" className="t360-float-label">
            Cohorte (opcional)
          </label>
        </div>

        <button type="submit" className="t360-b2b-submit-btn" disabled={loading || !org.trim()}>
          {loading ? <Loader2 size={15} className="t360-spin" /> : <Search size={15} />}
          <span>{loading ? 'Consultando...' : 'Consultar'}</span>
        </button>
      </form>

      {errorMsg && (
        <div className="t360-alert-error" style={{ marginBottom: 14 }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {rawB2B && !rawB2B.disponible && (
        <div className="t360-detail-note">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>
            {rawB2B.motivo} (Actualmente: <strong>{rawB2B.lideres_m0}</strong> de {rawB2B.min_requerido} requeridos).
          </span>
        </div>
      )}

      {rawB2B?.disponible && agg && (
        <div>
          <div className="t360-privacy-hint" style={{ marginBottom: 14 }}>
            <strong>Nota obligatoria:</strong> {rawB2B.nota_legal}
          </div>

          <div className="t360-group-counts-grid" style={{ marginBottom: 16 }}>
            <div className="t360-group-count-box">
              <span className="t360-gc-label">Organización</span>
              <strong className="t360-gc-nums">{rawB2B.organizacion}</strong>
            </div>
            <div className="t360-group-count-box">
              <span className="t360-gc-label">Líderes M0</span>
              <strong className="t360-gc-nums">{rawB2B.lideres_m0}</strong>
            </div>
            {rawB2B.tiene_comparativo_m1 && (
              <>
                <div className="t360-group-count-box">
                  <span className="t360-gc-label">Líderes M1</span>
                  <strong className="t360-gc-nums">{rawB2B.lideres_m1}</strong>
                </div>
                <div className="t360-group-count-box">
                  <span className="t360-gc-label">Pares emparejados M0–M1</span>
                  <strong className="t360-gc-nums">
                    {rawB2B.pares_emparejados} ({rawB2B.pct_pares_conservados}%)
                  </strong>
                </div>
              </>
            )}
          </div>

          <div className="t360-highlights-grid" style={{ marginBottom: 18 }}>
            <div className="t360-highlight-card t360-card-high">
              <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem', color: '#002d44' }}>
                Top 5 filas con mayor puntaje de terceros
              </h3>
              <ul className="t360-highlight-list">
                {agg.top5.map((f) => (
                  <li key={f.id}>
                    <span className="t360-hl-name">{f.id} · {f.nombre}</span>
                    <strong className="t360-hl-score">{formatScore1(f.pTercerosM0)}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="t360-highlight-card t360-card-low">
              <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem', color: '#002d44' }}>
                Top 5 filas con menor puntaje de terceros
              </h3>
              <ul className="t360-highlight-list">
                {agg.bottom5.map((f) => (
                  <li key={f.id}>
                    <span className="t360-hl-name">{f.id} · {f.nombre}</span>
                    <strong className="t360-hl-score">{formatScore1(f.pTercerosM0)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="t360-fac-table-wrap">
            <table className="t360-fac-table">
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>Prom. Líder (M0)</th>
                  <th>Prom. Terceros (M0)</th>
                  <th>% Lo que aún no ves</th>
                  <th>% No te reconoces</th>
                  {rawB2B.tiene_comparativo_m1 && <th>Cambio observado (M1 − M0)</th>}
                </tr>
              </thead>
              <tbody>
                {agg.filas.map((f) => (
                  <tr key={f.id}>
                    <td><strong>{f.id}</strong> · {f.nombre}</td>
                    <td>{formatScore1(f.pLiderM0)}</td>
                    <td>{formatScore1(f.pTercerosM0)}</td>
                    <td>{f.pctPuntoCiego}%</td>
                    <td>{f.pctFortalezaOculta}%</td>
                    {rawB2B.tiene_comparativo_m1 && (
                      <td>
                        <strong>
                          {f.cambioObservado === null
                            ? '—'
                            : `${f.cambioObservado >= 0 ? '+' : ''}${formatScore1(f.cambioObservado)}`}
                        </strong>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default Test360B2BPanel;
