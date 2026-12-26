import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, AlertTriangle } from 'lucide-react';
import { FAMILIAS_T360, COMPONENT_SHORT_LABELS, formatScore1, formatScore2 } from '../utils/test360Utils';
import { TEXTO_PERCEPCIONES_DIVIDIDAS } from '../utils/test360Engine';

/**
 * Mapa de puntos de las 23 filas (17 competencias + 6 componentes) agrupadas por familia.
 * Soporta mode="espejo" (solo Líder) y mode="360" (Líder, Jefe, Laboral, Personal + rango mín-máx).
 * - Diseñado para celular y escala de grises (T24: cada serie tiene forma + color distintos):
 *   Líder = rombo sólido, Jefe = triángulo, Laboral = círculo, Personal = cuadrado hueco.
 * - En fila muestra 1 decimal; al expandir muestra detalle a 2 decimales.
 */
const Test360DotMap = ({ filas = [], mode = 'espejo' }) => {
  const [expandedRow, setExpandedRow] = useState(null);
  const is360 = mode === '360';

  const toggleRow = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const toPercent = (val) => {
    if (val === null || val === undefined) return 0;
    const clamped = Math.max(1, Math.min(5, Number(val)));
    return ((clamped - 1) / 4) * 100;
  };

  // Promedios macro por Bloque (vista ejecutiva de barras horizontales arriba del mapa)
  const blockSummaries = [1, 2, 3, 4]
    .map((bloqueId) => {
      const fRows = filas.filter((f) => f.bloque === bloqueId);
      if (fRows.length === 0) return null;
      const liderVals = fRows.map((r) => r.pLider).filter((v) => v !== null && v !== undefined);
      const tercerosVals = is360
        ? fRows
            .filter((r) => !r.evidenciaInsuficiente && r.pTerceros !== null && r.pTerceros !== undefined)
            .map((r) => r.pTerceros)
        : [];
      const avgL = liderVals.length
        ? liderVals.reduce((a, b) => a + Number(b), 0) / liderVals.length
        : null;
      const avgT = tercerosVals.length
        ? tercerosVals.reduce((a, b) => a + Number(b), 0) / tercerosVals.length
        : null;
      return {
        bloqueId,
        nombre: FAMILIAS_T360[bloqueId]?.nombre || `Bloque ${bloqueId}`,
        avgL,
        avgT,
      };
    })
    .filter(Boolean);

  return (
    <div className="t360-dotmap">
      {/* Vista macro ejecutiva de los 4 Bloques (barras horizontales limpias) */}
      {blockSummaries.length > 0 && (
        <div className="t360-blocks-summary-grid" aria-label="Resumen por bloque">
          {blockSummaries.map((b) => (
            <div key={b.bloqueId} className="t360-block-summary-card">
              <div className="t360-bs-head">
                <span className="t360-bs-tag">Bloque {b.bloqueId}</span>
                <span className="t360-bs-scores">
                  {b.avgL !== null && (
                    <span className="t360-bs-score-l">
                      {is360 ? 'L: ' : ''}{formatScore1(b.avgL)}
                    </span>
                  )}
                  {is360 && b.avgT !== null && (
                    <span className="t360-bs-score-t">· T: {formatScore1(b.avgT)}</span>
                  )}
                </span>
              </div>
              <p className="t360-bs-title">{b.nombre}</p>
              <div className="t360-bs-bars">
                <div className="t360-bs-bar-track" title={`Tu mirada: ${formatScore1(b.avgL)} / 5`}>
                  <span
                    className="t360-bs-bar-fill t360-bs-fill-gold"
                    style={{ width: `${b.avgL !== null ? (Math.min(5, Math.max(0, b.avgL)) / 5) * 100 : 0}%` }}
                  />
                </div>
                {is360 && b.avgT !== null && (
                  <div className="t360-bs-bar-track" title={`Entorno (Terceros): ${formatScore1(b.avgT)} / 5`}>
                    <span
                      className="t360-bs-bar-fill t360-bs-fill-navy"
                      style={{ width: `${(Math.min(5, Math.max(0, b.avgT)) / 5) * 100}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="t360-dotmap-legend">
        <div className="t360-legend-series">
          <span className="t360-legend-item">
            <span className="t360-marker t360-marker-lider" aria-hidden="true" />
            <span>Líder</span>
          </span>
          {is360 && (
            <>
              <span className="t360-legend-item">
                <span className="t360-marker t360-marker-jefe" aria-hidden="true" />
                <span>Jefe (no anónimo)</span>
              </span>
              <span className="t360-legend-item">
                <span className="t360-marker t360-marker-laboral" aria-hidden="true" />
                <span>Laboral</span>
              </span>
              <span className="t360-legend-item">
                <span className="t360-marker t360-marker-personal" aria-hidden="true" />
                <span>Personal</span>
              </span>
              <span className="t360-legend-item">
                <span className="t360-legend-range-line" aria-hidden="true" />
                <span>Rango mín–máx</span>
              </span>
            </>
          )}
        </div>
        <span className="t360-legend-hint">Toca una fila para ver detalle</span>
      </div>

      {[1, 2, 3, 4].map((bloqueId) => {
        const familyRows = filas.filter((f) => f.bloque === bloqueId);
        if (familyRows.length === 0) return null;

        return (
          <div key={bloqueId} className="t360-family-group">
            <div className="t360-family-header">
              <span className="t360-family-tag">Bloque {bloqueId}</span>
              <h4 className="t360-family-title">{FAMILIAS_T360[bloqueId]?.nombre}</h4>
            </div>

            <div className="t360-block-sheet">
              <div className="t360-scale-bar-row" aria-hidden="true">
                <span className="t360-scale-col-label">Conducta</span>
                <div className="t360-scale-header">
                  <span>1</span>
                  <span>2</span>
                  <span>3</span>
                  <span>4</span>
                  <span>5</span>
                </div>
                <span className="t360-scale-col-score">{is360 ? 'Puntaje' : 'Nota'}</span>
              </div>

              <div className="t360-rows-list">
                {familyRows.map((row) => {
                  const isExpanded = expandedRow === row.id;
                  const jefeVal = row.seriesGrupos?.J?.valor ?? null;
                  const hasRange =
                    is360 &&
                    !row.evidenciaInsuficiente &&
                    row.minTerceros !== null &&
                    row.maxTerceros !== null &&
                    row.minTerceros !== undefined;
                  const hasGapBar =
                    is360 &&
                    !row.evidenciaInsuficiente &&
                    row.pLider !== null &&
                    row.pLider !== undefined &&
                    row.pTerceros !== null &&
                    row.pTerceros !== undefined;

                  return (
                    <div
                      key={row.id}
                      className={`t360-row-card ${isExpanded ? 'is-expanded' : ''}`}
                    >
                      <button
                        type="button"
                        className="t360-row-trigger"
                        onClick={() => toggleRow(row.id)}
                        aria-expanded={isExpanded}
                      >
                        <div className="t360-row-name-col">
                          <div className="t360-row-name-wrap">
                            <span className="t360-row-code">{row.id}</span>
                            <span className="t360-row-name">
                              {COMPONENT_SHORT_LABELS[row.id] || row.nombre}
                            </span>
                          </div>
                          {is360 && (row.etiqueta || row.percepcionesDivididas) && (
                            <div className="t360-row-pills">
                              {row.etiqueta && (
                                <span className={`t360-cat-pill t360-cat-${row.categoria}`}>
                                  {row.etiqueta}
                                </span>
                              )}
                              {row.percepcionesDivididas && (
                                <span className="t360-div-pill">Percepciones divididas</span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="t360-track-wrap">
                          <div className="t360-track">
                            {[0, 25, 50, 75, 100].map((tick) => (
                              <span
                                key={tick}
                                className="t360-track-tick"
                                style={{ left: `${tick}%` }}
                              />
                            ))}

                            {/* Barra dorada en modo espejo */}
                            {!is360 && row.pLider !== null && row.pLider !== undefined && (
                              <span
                                className="t360-track-fill-gold"
                                style={{ width: `${toPercent(row.pLider)}%` }}
                              />
                            )}

                            {/* Línea de rango mín–máx entre evaluadores */}
                            {hasRange && (
                              <span
                                className="t360-range-bar"
                                style={{
                                  left: `${toPercent(row.minTerceros)}%`,
                                  width: `${Math.max(1, toPercent(row.maxTerceros) - toPercent(row.minTerceros))}%`,
                                }}
                                title={`Rango evaluadores: ${formatScore2(row.minTerceros)} a ${formatScore2(row.maxTerceros)}`}
                              />
                            )}

                            {/* Barra conectora de brecha (mancuerna Líder ↔ Terceros) */}
                            {hasGapBar && (
                              <span
                                className="t360-gap-connector"
                                style={{
                                  left: `${Math.min(toPercent(row.pLider), toPercent(row.pTerceros))}%`,
                                  width: `${Math.max(1, Math.abs(toPercent(row.pLider) - toPercent(row.pTerceros)))}%`,
                                }}
                              />
                            )}

                            {/* Serie Personal (cuadrado hueco) */}
                            {is360 && row.pPersonal !== null && row.pPersonal !== undefined && (
                              <span
                                className="t360-marker t360-marker-personal t360-track-dot"
                                style={{ left: `${toPercent(row.pPersonal)}%` }}
                                title={`Personal: ${formatScore2(row.pPersonal)}`}
                              />
                            )}

                            {/* Serie Laboral (círculo sólido) */}
                            {is360 && row.pLaboral !== null && row.pLaboral !== undefined && (
                              <span
                                className="t360-marker t360-marker-laboral t360-track-dot"
                                style={{ left: `${toPercent(row.pLaboral)}%` }}
                                title={`Laboral: ${formatScore2(row.pLaboral)}`}
                              />
                            )}

                            {/* Serie Jefe (triángulo) */}
                            {is360 && jefeVal !== null && (
                              <span
                                className="t360-marker t360-marker-jefe t360-track-dot"
                                style={{ left: `${toPercent(jefeVal)}%` }}
                                title={`Jefe: ${formatScore2(jefeVal)}`}
                              />
                            )}

                            {/* Serie Líder (rombo sólido dorado) */}
                            {row.pLider !== null && row.pLider !== undefined && (
                              <span
                                className="t360-marker t360-marker-lider t360-track-dot"
                                style={{ left: `${toPercent(row.pLider)}%` }}
                                title={`Tu mirada: ${formatScore2(row.pLider)}`}
                              />
                            )}
                          </div>
                        </div>

                        <div className="t360-row-score-wrap">
                          {is360 ? (
                            row.evidenciaInsuficiente ? (
                              <span className="t360-row-score-muted">
                                L: {row.pLider !== null && row.pLider !== undefined ? formatScore1(row.pLider) : '—'}
                              </span>
                            ) : (
                              <span className="t360-row-score-pair">
                                L:{formatScore1(row.pLider)} · T:{formatScore1(row.pTerceros)}
                              </span>
                            )
                          ) : row.evidenciaInsuficiente ? (
                            <span className="t360-badge-muted">N/P</span>
                          ) : (
                            <span className="t360-row-score">{formatScore1(row.pLider)}</span>
                          )}
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </div>
                      </button>

                    {isExpanded && (
                      <div className="t360-row-detail">
                        <div className="t360-detail-exact">
                          <span>Líder: <strong>{formatScore2(row.pLider)}</strong></span>
                          {is360 && !row.evidenciaInsuficiente && (
                            <>
                              {' · '}<span>Terceros: <strong>{formatScore2(row.pTerceros)}</strong></span>
                              {jefeVal !== null && <>{' · '}<span>Jefe: <strong>{formatScore2(jefeVal)}</strong></span></>}
                              {row.pLaboral !== null && <>{' · '}<span>Laboral: <strong>{formatScore2(row.pLaboral)}</strong></span></>}
                              {row.pPersonal !== null && <>{' · '}<span>Personal: <strong>{formatScore2(row.pPersonal)}</strong></span></>}
                              {row.dispersion !== null && <>{' · '}<span>Dispersión D: <strong>{formatScore2(row.dispersion)}</strong></span></>}
                            </>
                          )}
                        </div>

                        {is360 && row.percepcionesDivididas && (
                          <div className="t360-detail-note">
                            <AlertTriangle size={15} />
                            <span><strong>Percepciones divididas:</strong> {TEXTO_PERCEPCIONES_DIVIDIDAS}</span>
                          </div>
                        )}

                        <ul className="t360-detail-items">
                          {(row.items || []).map((it) => {
                            const valL = it.valorLider !== undefined ? it.valorLider : it.valor;
                            return (
                              <li key={it.id} className="t360-detail-item">
                                <div className="t360-detail-item-text">
                                  <span className="t360-item-id-pill">{it.id}</span>
                                  <span>{it.textoLider}</span>
                                </div>
                                <div className="t360-detail-item-vals">
                                  <span className="t360-detail-item-val">
                                    L: {valL === null ? 'N/P' : formatScore2(valL)}
                                  </span>
                                  {is360 && it.porGrupo && Object.entries(it.porGrupo).map(([gName, gObj]) => (
                                    <span key={gName} className="t360-detail-item-subval">
                                      {gName}: {gObj.pocoObservable ? 'Poco observable para este grupo' : formatScore2(gObj.valor)}
                                    </span>
                                  ))}
                                </div>
                              </li>
                            );
                          })}
                        </ul>

                        {row.notaContexto && (
                          <div className="t360-detail-note">
                            <Info size={15} />
                            <span><strong>Brecha de contexto:</strong> {row.notaContexto}</span>
                          </div>
                        )}

                        {row.notaDesbalance && (
                          <div className="t360-detail-note">
                            <Info size={15} />
                            <span><strong>Desbalance entre componentes:</strong> {row.notaDesbalance}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Test360DotMap;
