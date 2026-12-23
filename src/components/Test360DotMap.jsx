import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, AlertTriangle } from 'lucide-react';
import { FAMILIAS_T360, formatScore1, formatScore2 } from '../utils/test360Utils';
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

  return (
    <div className="t360-dotmap">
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

            <div className="t360-scale-header" aria-hidden="true">
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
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
                      <div className="t360-row-top">
                        <div className="t360-row-name-wrap">
                          <span className="t360-row-code">{row.id}</span>
                          <span className="t360-row-name">{row.nombre}</span>
                          {is360 && row.etiqueta && (
                            <span className={`t360-cat-pill t360-cat-${row.categoria}`}>
                              {row.etiqueta}
                            </span>
                          )}
                          {is360 && row.percepcionesDivididas && (
                            <span className="t360-div-pill">Percepciones divididas</span>
                          )}
                        </div>
                        <div className="t360-row-score-wrap">
                          {is360 ? (
                            row.evidenciaInsuficiente ? (
                              <span className="t360-badge-muted">Evidencia insuficiente</span>
                            ) : (
                              <span className="t360-row-score-pair">
                                L:{formatScore1(row.pLider)} · T:{formatScore1(row.pTerceros)}
                              </span>
                            )
                          ) : row.evidenciaInsuficiente ? (
                            <span className="t360-badge-muted">Sin evidencia</span>
                          ) : (
                            <span className="t360-row-score">{formatScore1(row.pLider)}</span>
                          )}
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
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

                          {/* Barra dorada sutil en modo espejo para dar presencia visual Auténticos */}
                          {!is360 && row.pLider !== null && row.pLider !== undefined && (
                            <span
                              className="t360-track-fill-gold"
                              style={{ width: `${toPercent(row.pLider)}%` }}
                            />
                          )}

                          {/* Línea fina de rango mín–máx entre evaluadores */}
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

                          {/* Serie Líder (rombo sólido) */}
                          {row.pLider !== null && row.pLider !== undefined && (
                            <span
                              className="t360-marker t360-marker-lider t360-track-dot"
                              style={{ left: `${toPercent(row.pLider)}%` }}
                              title={`Tu mirada: ${formatScore2(row.pLider)}`}
                            />
                          )}
                        </div>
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
        );
      })}
    </div>
  );
};

export default Test360DotMap;
