import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  HeartHandshake,
  MessageCircle,
  BookOpen,
  ClipboardCheck,
  CheckCircle2,
  Loader2,
  Users,
  Sparkles,
  EyeOff,
  Award,
  Target,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import Test360DotMap from './Test360DotMap';
import Test360PdfTemplate from './Test360PdfTemplate';
import { exportTest360Pdf } from '../utils/test360PdfExport';
import { formatScore1, formatScore2, FAMILIAS_T360, COMPONENT_SHORT_LABELS } from '../utils/test360Utils';
import { CATEGORIAS_BRECHA } from '../utils/test360Engine';
import './Test360EspejoReport.css';
import './Test360FullReport.css';

const PREGUNTAS_REFLEXION = [
  {
    titulo: '1. Conciencia',
    texto: '¿Qué diferencia entre tu mirada y la de los demás te sorprendió más, y qué situación reciente podría explicarla?',
  },
  {
    titulo: '2. Apalancamiento',
    texto: '¿Qué conducta que ya se nota, o que no te reconocías, puedes usar esta semana en un reto real?',
  },
  {
    titulo: '3. Compromiso',
    texto: 'Elige una competencia y dos conductas concretas para practicar durante los próximos 30 días. ¿En qué situaciones reales las vas a practicar y a quién le vas a pedir que te cuente lo que ve?',
  },
];

/**
 * Reporte Individual 360 completo (9 secciones exactas de la spec v2.0, págs. 22-24).
 * - Sin puntaje total, sin ranking, sin promedio por familia.
 * - Compatible con impresión/PDF en escala de grises (T24).
 */
const Test360FullReport = ({ reporte, lider, token = null, readOnly = false }) => {
  const [recursos, setRecursos] = useState([]);
  const [plan, setPlan] = useState({
    competencia_codigo: '',
    item_1_id: '',
    item_2_id: '',
    desafio_resultado: '',
    situacion_fecha: '',
    autoridad_recursos: '',
    que_ocurrio: '',
    evidencia_disponible: '',
    perspectiva_contraparte: '',
    aprendizaje_ajuste: '',
  });
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSaved, setPlanSaved] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const pdfRef = useRef(null);

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || downloadingPdf) return;
    try {
      setDownloadingPdf(true);
      const namePart = `${lider?.nombre || 'Lider'}-${lider?.apellido || ''}`.replace(/-+$/, '');
      await exportTest360Pdf(pdfRef.current, `Reporte-360-${namePart}.pdf`);
    } catch (err) {
      console.error('Error generando PDF del Reporte 360:', err);
      alert('No pudimos generar el PDF en este momento. Intenta de nuevo.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    const loadExtras = async () => {
      const { data: recData } = await supabase
        .from('t360_recurso')
        .select('*')
        .eq('activo', true)
        .order('competencia_codigo')
        .order('orden');
      if (recData) setRecursos(recData);

      if (token && !readOnly) {
        const { data: savedPlan } = await supabase.rpc('t360_obtener_plan_practica', {
          p_token: token,
        });
        if (savedPlan) {
          setPlan((prev) => ({ ...prev, ...savedPlan }));
        }
      }
    };
    loadExtras();
  }, [token, readOnly]);

  if (!reporte) return null;

  const fecha = new Date(reporte.calculadoEn || Date.now()).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const grupos = reporte.gruposVisibles || {};
  const gruposResumen = [
    grupos.J ? `Jefe: ${grupos.J}` : null,
    grupos.P ? `Pares: ${grupos.P}` : null,
    grupos.E ? `Equipo directo: ${grupos.E}` : null,
    grupos.A ? `Aliados: ${grupos.A}` : null,
    grupos.F ? `Personal: ${grupos.F}` : null,
  ].filter(Boolean);

  // Filas para bloque 5: "Cómo sostienes tu forma de liderar" (C16, C17, C18)
  const filasSostenibilidad = (reporte.filas || []).filter((f) =>
    ['C16', 'C17', 'C18'].includes(f.competenciaCodigo)
  );

  // Ítems disponibles para elegir en el plan de práctica según la fila elegida
  const filaSeleccionada = (reporte.filas || []).find((f) => f.id === plan.competencia_codigo);
  const itemsPlan = filaSeleccionada?.items || [];

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (!token || !plan.competencia_codigo || !plan.item_1_id) return;
    try {
      setSavingPlan(true);
      setPlanSaved(false);
      const { error } = await supabase.rpc('t360_guardar_plan_practica', {
        p_token: token,
        p_competencia_codigo: plan.competencia_codigo,
        p_item_1_id: plan.item_1_id,
        p_item_2_id: plan.item_2_id || plan.item_1_id,
        p_desafio_resultado: plan.desafio_resultado || null,
        p_situacion_fecha: plan.situacion_fecha || null,
        p_autoridad_recursos: plan.autoridad_recursos || null,
        p_que_ocurrio: plan.que_ocurrio || null,
        p_evidencia_disponible: plan.evidencia_disponible || null,
        p_perspectiva_contraparte: plan.perspectiva_contraparte || null,
        p_aprendizaje_ajuste: plan.aprendizaje_ajuste || null,
      });
      if (error) throw error;
      setPlanSaved(true);
    } catch (err) {
      console.error('Error guardando plan de práctica:', err);
    } finally {
      setSavingPlan(false);
    }
  };

  const listasMeta = [
    { key: 'FORTALEZA_VISIBLE', icon: <Sparkles size={17} />, css: 't360-list-fv' },
    { key: 'PUNTO_CIEGO', icon: <EyeOff size={17} />, css: 't360-list-pc' },
    { key: 'FORTALEZA_OCULTA', icon: <Award size={17} />, css: 't360-list-fo' },
    { key: 'AREA_PRIORITARIA', icon: <Target size={17} />, css: 't360-list-ap' },
  ];

  const condicionesList = [1, 2, 3, 4]
    .map((b) => ({
      bloque: b,
      familia: FAMILIAS_T360[b].nombre,
      comentarios: reporte.comentariosCondiciones?.[`CB-${b}`] || null,
    }))
    .filter((c) => Array.isArray(c.comentarios) && c.comentarios.length > 0);

  const ab01 = reporte.comentariosVozEntorno?.['AB-01'];
  const ab02 = reporte.comentariosVozEntorno?.['AB-02'];

  const quickNavItems = [
    { id: 'sec-mapa', label: 'Mapa' },
    reporte.tieneMatrizBrechas ? { id: 'sec-conversar', label: 'Conversar' } : null,
    { id: 'sec-sostener', label: 'Sostener' },
    condicionesList.length > 0 || ab01 || ab02 ? { id: 'sec-entorno', label: 'Entorno' } : null,
    { id: 'sec-recursos', label: 'Recursos' },
    { id: 'sec-plan', label: 'Plan 30d' },
  ].filter(Boolean);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="t360-report-page t360-full-report">
      {/* 1. PORTADA Y CÓMO LEER */}
      <header className="t360-report-header">
        <div className="t360-report-header-inner">
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">REPORTE INDIVIDUAL · TEST 360</span>
          <h1>
            {lider?.nombre} {lider?.apellido || ''}
          </h1>
          <p className="t360-report-date">{fecha}</p>

          <div className="t360-portada-grupos">
            <span>
              <Users size={14} /> Evaluadores totales: <strong>{grupos.totalTerceros ?? 0}</strong>
            </span>
            {gruposResumen.map((g) => (
              <span key={g} className="t360-portada-chip">{g}</span>
            ))}
          </div>

          <button
            type="button"
            className="t360-print-btn no-print"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
          >
            {downloadingPdf ? (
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
        {/* Navegación rápida por secciones (especialmente útil en móvil) */}
        <nav className="t360-quick-nav no-print" aria-label="Navegación rápida del reporte">
          {quickNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="t360-quick-nav-btn"
              onClick={() => scrollToSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Cómo leer (texto exacto pág. 22) */}
        <section className="t360-espejo-banner">
          <div>
            <p className="t360-banner-title">Cómo leer este reporte</p>
            <p className="t360-banner-sub">
              Este reporte describe cómo se vieron tus conductas en los últimos tres meses. No mide tu capacidad ni tu valor como persona. Es un punto de partida para conversar.
            </p>
          </div>
        </section>

        {/* 2. MAPA DE LAS 23 FILAS + 4. DETALLE POR COMPETENCIA */}
        <section id="sec-mapa" className="t360-section-card">
          <div className="t360-section-head">
            <h2>Mapa de tus 23 competencias y componentes</h2>
            <p>
              Compara tu autoevaluación con las series visibles de tu entorno. Cada serie tiene una forma distinta para que puedas leerlo incluso impreso en blanco y negro.
            </p>
          </div>
          <Test360DotMap filas={reporte.filas} mode="360" />
        </section>

        {/* 3. LO QUE CONVIENE CONVERSAR (4 listas de hasta TOP_N) */}
        {reporte.tieneMatrizBrechas && (
          <section id="sec-conversar" className="t360-section-card">
            <div className="t360-section-head">
              <h2>Lo que conviene conversar</h2>
              <p>Las conductas más relevantes organizadas para guiar tu conversación de devolución.</p>
            </div>
            <div className="t360-conv-grid">
              {listasMeta.map(({ key, icon, css }) => {
                const meta = CATEGORIAS_BRECHA[key];
                const rows = reporte.listasConversacion?.[key] || [];
                if (rows.length === 0) return null;
                return (
                  <div key={key} className="t360-conv-card">
                    <div className="t360-conv-head">
                      <span className={`t360-conv-pill ${css}`}>
                        {icon}
                        <span>{meta.etiqueta}</span>
                      </span>
                    </div>
                    <p className="t360-conv-desc">{meta.texto}</p>
                    <ul className="t360-highlight-list">
                      {rows.map((r) => (
                        <li key={r.id}>
                          <div>
                            <span className="t360-hl-name">{COMPONENT_SHORT_LABELS[r.id] || r.nombre}</span>
                            <span className="t360-hl-family">{r.familia}</span>
                          </div>
                          <strong className="t360-hl-score">
                            L:{formatScore1(r.pLider)} · T:{formatScore1(r.pTerceros)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. CÓMO SOSTIENES TU FORMA DE LIDERAR (C16, C17, C18 + B4-11) */}
        <section id="sec-sostener" className="t360-section-card t360-sustain-card">
          <div className="t360-card-head">
            <HeartHandshake size={19} />
            <h3>Cómo sostienes tu forma de liderar</h3>
          </div>
          <p className="t360-sustain-intro">
            Lo que los demás ven de estas conductas es solo una parte. Lo que te cuesta y lo que necesitas para sostenerlo no se ve desde fuera.
          </p>

          <div className="t360-sustain-rows">
            {filasSostenibilidad.map((f) => (
              <div key={f.id} className="t360-sustain-pill">
                <span>{COMPONENT_SHORT_LABELS[f.id] || f.nombre}</span>
                <strong>
                  L: {formatScore1(f.pLider)}
                  {!f.evidenciaInsuficiente ? ` · T: ${formatScore1(f.pTerceros)}` : ''}
                </strong>
              </div>
            ))}
          </div>

          {reporte.autopercepcionB411 && (
            <div className="t360-b411-box" style={{ marginTop: 12 }}>
              <span className="t360-condicion-tag">Reconocimiento de lo que siento (autopercepción · solo Líder)</span>
              <p className="t360-b411-text">«{reporte.autopercepcionB411.textoLider}»</p>
              <span className="t360-b411-val">
                {reporte.autopercepcionB411.valor === null
                  ? 'No se me ha presentado'
                  : `Tu respuesta: ${formatScore2(reporte.autopercepcionB411.valor)} / 5`}
              </span>
            </div>
          )}
        </section>

        {/* 6. CONDICIONES (CB-1..4) */}
        {condicionesList.length > 0 && (
          <section id="sec-entorno" className="t360-section-card">
            <div className="t360-card-head">
              <MessageCircle size={18} />
              <h3>Condiciones del entorno</h3>
            </div>
            <div className="t360-condiciones-list">
              {condicionesList.map((c) => (
                <div key={c.bloque} className="t360-condicion-item">
                  <span className="t360-condicion-tag">{c.familia}</span>
                  <ul className="t360-comments-ul">
                    {c.comentarios.map((txt, idx) => (
                      <li key={idx}>«{txt}»</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. VOZ DEL ENTORNO (AB-01 y AB-02) */}
        {(ab01 || ab02) && (
          <section id={condicionesList.length === 0 ? 'sec-entorno' : undefined} className="t360-section-card">
            <div className="t360-card-head">
              <MessageCircle size={18} />
              <h3>Voz del entorno</h3>
            </div>
            {ab01 && (
              <div className="t360-condicion-item" style={{ marginBottom: 12 }}>
                <span className="t360-condicion-tag">Lo que haces muy bien y deberías seguir haciendo</span>
                <ul className="t360-comments-ul">
                  {ab01.map((txt, idx) => (
                    <li key={idx}>«{txt}»</li>
                  ))}
                </ul>
              </div>
            )}
            {ab02 && (
              <div className="t360-condicion-item">
                <span className="t360-condicion-tag">Consejos prácticos para potenciar tu liderazgo este año</span>
                <ul className="t360-comments-ul">
                  {ab02.map((txt, idx) => (
                    <li key={idx}>«{txt}»</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* 8. RECURSOS POR COMPETENCIA */}
        <section id="sec-recursos" className="t360-section-card">
          <div className="t360-card-head">
            <BookOpen size={18} />
            <h3>Recursos recomendados</h3>
          </div>
          {recursos.length > 0 ? (
            <ul className="t360-highlight-list">
              {recursos.map((rec) => (
                <li key={rec.id}>
                  <div>
                    <span className="t360-hl-name">{rec.titulo}</span>
                    <span className="t360-hl-family">{rec.competencia_codigo} · {rec.tipo}</span>
                  </div>
                  {rec.url && (
                    <a href={rec.url} target="_blank" rel="noreferrer" className="t360-rec-link">
                      Abrir
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="t360-empty-note">
              Auténticos cargará aquí los capítulos del libro, ejercicios y cursos recomendados para cada competencia.
            </p>
          )}
        </section>

        {/* 9. GUÍA DE ACCIÓN Y PLAN DE PRÁCTICA DE 30 DÍAS */}
        <section id="sec-plan" className="t360-section-card">
          <div className="t360-card-head">
            <ClipboardCheck size={18} />
            <h3>Guía de acción y plan de práctica (30 días)</h3>
          </div>

          <div className="t360-reflexion-list">
            {PREGUNTAS_REFLEXION.map((p) => (
              <div key={p.titulo} className="t360-reflexion-item">
                <strong>{p.titulo}</strong>
                <p>{p.texto}</p>
              </div>
            ))}
          </div>

          {!readOnly && token && (
            <form onSubmit={handleSavePlan} className="t360-form no-print" style={{ marginTop: 18 }}>
              <div className="t360-field">
                <label>Competencia o componente elegido (de las 23 filas) *</label>
                <select
                  className="t360-select-input"
                  value={plan.competencia_codigo}
                  onChange={(e) =>
                    setPlan((p) => ({
                      ...p,
                      competencia_codigo: e.target.value,
                      item_1_id: '',
                      item_2_id: '',
                    }))
                  }
                  required
                >
                  <option value="">Selecciona una fila...</option>
                  {(reporte.filas || []).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id} — {f.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {itemsPlan.length > 0 && (
                <div className="t360-form-grid">
                  <div className="t360-field">
                    <label>Conducta 1 a practicar *</label>
                    <select
                      className="t360-select-input"
                      value={plan.item_1_id}
                      onChange={(e) => setPlan((p) => ({ ...p, item_1_id: e.target.value }))}
                      required
                    >
                      <option value="">Elige conducta 1...</option>
                      {itemsPlan.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.id}: {it.textoLider.slice(0, 75)}...
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="t360-field">
                    <label>Conducta 2 a practicar</label>
                    <select
                      className="t360-select-input"
                      value={plan.item_2_id}
                      onChange={(e) => setPlan((p) => ({ ...p, item_2_id: e.target.value }))}
                    >
                      <option value="">Elige conducta 2 (opcional)...</option>
                      {itemsPlan.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.id}: {it.textoLider.slice(0, 75)}...
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="t360-field">
                <label>Desafío y resultado a observar</label>
                <input
                  type="text"
                  placeholder="Una situación concreta y quién resulta afectado"
                  value={plan.desafio_resultado || ''}
                  onChange={(e) => setPlan((p) => ({ ...p, desafio_resultado: e.target.value }))}
                />
              </div>

              <div className="t360-form-grid">
                <div className="t360-field">
                  <label>Situación y fecha</label>
                  <input
                    type="text"
                    placeholder="Dónde y cuándo se practicará"
                    value={plan.situacion_fecha || ''}
                    onChange={(e) => setPlan((p) => ({ ...p, situacion_fecha: e.target.value }))}
                  />
                </div>
                <div className="t360-field">
                  <label>Autoridad, recursos y apoyos</label>
                  <input
                    type="text"
                    placeholder="Qué puedes decidir y con qué cuentas"
                    value={plan.autoridad_recursos || ''}
                    onChange={(e) => setPlan((p) => ({ ...p, autoridad_recursos: e.target.value }))}
                  />
                </div>
              </div>

              {planSaved && (
                <div className="t360-alert-success">
                  <CheckCircle2 size={16} />
                  <span>Plan de práctica guardado. Se usará para tu seguimiento a 30 días.</span>
                </div>
              )}

              <button type="submit" className="t360-btn-primary" disabled={savingPlan}>
                {savingPlan ? (
                  <>
                    <Loader2 size={16} className="t360-spin" /> Guardando plan...
                  </>
                ) : (
                  'Guardar plan de práctica (30 días)'
                )}
              </button>
            </form>
          )}
        </section>
      </main>

      {/* Plantilla A4 dedicada fuera de pantalla para generar el PDF descargable */}
      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <Test360PdfTemplate
          ref={pdfRef}
          mode="360"
          reporte={reporte}
          lider={lider}
          recursos={recursos}
          plan={plan}
        />
      </div>
    </div>
  );
};

export default Test360FullReport;
