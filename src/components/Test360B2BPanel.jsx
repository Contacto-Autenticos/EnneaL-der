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
  const [rawB2B, setRawB2B] = useState(null);
  const [agg, setAgg] = useState(null);

  const handleConsultar = async (e) => {
    e.preventDefault();
    if (!org.trim()) return;
    try {
      setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="t360-fac-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Building2 size={21} color="#c9a227" />
        <h2 style={{ margin: 0 }}>Reporte B2B Agregado y Medición M0 / M1</h2>
      </div>
      <p className="t360-fac-sub" style={{ marginBottom: 14 }}>
        Consulta el reporte organizacional agregado (mínimo 5 líderes con 360 completo; sin nombres ni rankings individuales).
      </p>

      <form onSubmit={handleConsultar} className="t360-invite-row" style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Organización (obligatorio)"
          value={org}
          onChange={(e) => setOrg(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Programa (opcional)"
          value={programa}
          onChange={(e) => setPrograma(e.target.value)}
        />
        <input
          type="text"
          placeholder="Cohorte (opcional)"
          value={cohorte}
          onChange={(e) => setCohorte(e.target.value)}
        />
        <button type="submit" className="t360-fac-btn-action" disabled={loading}>
          {loading ? <Loader2 size={15} className="t360-spin" /> : <Search size={15} />} Consultar
        </button>
      </form>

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
