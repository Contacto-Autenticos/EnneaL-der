import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  LogOut,
  RefreshCw,
  Download,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Clock,
  Loader2,
  ArrowLeft,
  Save,
  Mail,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Search,
  Users,
  MessageSquareWarning,
  Building2,
  ClipboardList,
  X,
  Trash2,
  Phone,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { parseParametros, DEFAULT_PARAMETROS } from '../utils/test360Utils';
import { calculate360Report } from '../utils/test360Engine';
import Test360FullReport from '../components/Test360FullReport';
import Test360B2BPanel from '../components/Test360B2BPanel';
import './Test360Espejo.css';
import './Test360Facilitador.css';

const Test360Facilitador = ({ embedded = false }) => {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [params, setParams] = useState(DEFAULT_PARAMETROS);
  const [items, setItems] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  // Vista de detalle de un proceso seleccionado
  const [selectedProcesoId, setSelectedProcesoId] = useState(null);
  const [insumos, setInsumos] = useState(null);
  const [previewReporte, setPreviewReporte] = useState(null);
  const [abiertasEdit, setAbiertasEdit] = useState({});
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [exportingPiloto, setExportingPiloto] = useState(false);

  // Registro cualitativo del Marco y cambios de contexto (Fase 5)
  const [estadoMarco, setEstadoMarco] = useState('');
  const [tipoEvidencia, setTipoEvidencia] = useState('');
  const [cambiosContexto, setCambiosContexto] = useState('');

  // Navegación por pestañas y filtros del listado
  const [activeTab, setActiveTab] = useState('procesos'); // 'procesos' | 'b2b'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos'); // 'todos' | 'activos_360' | 'por_moderar' | 'espejo' | 'liberados'
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const stats = useMemo(() => {
    const total = procesos.length;
    const activos360 = procesos.filter((p) => p.tipo === '360' && p.estado === 'abierto').length;
    const porModerar = procesos.reduce((acc, p) => acc + Number(p.abiertas_pendientes || 0), 0);
    const liberados = procesos.filter((p) => p.reporte_liberado).length;
    return { total, activos360, porModerar, liberados };
  }, [procesos]);

  const filteredProcesos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return procesos.filter((p) => {
      if (statusFilter === 'activos_360' && !(p.tipo === '360' && p.estado === 'abierto')) return false;
      if (statusFilter === 'por_moderar' && !(Number(p.abiertas_pendientes || 0) > 0)) return false;
      if (statusFilter === 'espejo' && p.tipo !== 'espejo') return false;
      if (statusFilter === 'liberados' && !p.reporte_liberado) return false;
      if (!q) return true;
      const haystack = `${p.lider_nombre || ''} ${p.lider_apellido || ''} ${p.lider_email || ''} ${p.lider_telefono || ''} ${p.organizacion || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [procesos, searchQuery, statusFilter]);

  const buildWhatsAppUrl = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) return null;
    const normalized = digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
    return `https://wa.me/${normalized}`;
  };

  const getEstadoBadge = (p) => {
    if (p.reporte_liberado || p.estado === 'liberado') {
      return { label: 'Reporte liberado', cls: 't360-status-liberado' };
    }
    if (p.tipo === '360' && p.estado === 'abierto') {
      return { label: '360 Abierto', cls: 't360-status-abierto' };
    }
    if (p.tipo === '360' && p.estado === 'cerrado') {
      return { label: '360 Cerrado', cls: 't360-status-cerrado' };
    }
    if (p.estado === 'espejo_completado') {
      return { label: 'Espejo completado', cls: 't360-status-espejo' };
    }
    if (p.estado === 'borrador') {
      return { label: 'En borrador', cls: 't360-status-borrador' };
    }
    return { label: `${p.tipo} · ${p.estado}`, cls: 't360-status-borrador' };
  };

  useEffect(() => {
    document.title = 'Panel Facilitador · Test 360 | Auténticos';

    let mounted = true;

    const verifyAndSetSession = async (candidateSession) => {
      if (!candidateSession) {
        if (mounted) {
          setSession(null);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const { data: isAllowed, error } = await supabase.rpc('t360_es_facilitador');
        if (error || isAllowed !== true) {
          const rejectedEmail = candidateSession.user?.email || 'esta cuenta';
          await supabase.auth.signOut();
          if (mounted) {
            setSession(null);
            setLoginError(
              `Acceso denegado: la cuenta ${rejectedEmail} no está autorizada como facilitador de Auténticos.`
            );
            setAuthLoading(false);
          }
          return;
        }

        if (mounted) {
          setLoginError('');
          setSession(candidateSession);
          setAuthLoading(false);
        }
      } catch {
        await supabase.auth.signOut();
        if (mounted) {
          setSession(null);
          setLoginError('No se pudo verificar tu autorización de facilitador.');
          setAuthLoading(false);
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      verifyAndSetSession(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      verifyAndSetSession(newSession);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!session) return;
    try {
      setLoadingList(true);
      const [paramRes, itemRes, procRes] = await Promise.all([
        supabase.from('t360_parametro').select('nombre, valor, tipo'),
        supabase.from('t360_item').select('*').eq('activo', true).order('bloque').order('orden'),
        supabase.rpc('t360_facilitador_listar_procesos'),
      ]);

      if (!paramRes.error) setParams(parseParametros(paramRes.data || []));
      if (!itemRes.error) setItems(itemRes.data || []);
      if (!procRes.error) setProcesos(procRes.data || []);
    } catch (err) {
      console.error('Error cargando panel facilitador:', err);
    } finally {
      setLoadingList(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) loadDashboard();
  }, [session, loadDashboard]);

  const handleGoogleLogin = async () => {
    setLoginError('');
    try {
      setLoggingIn(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/test-360/facilitador`,
        },
      });
      if (error) throw error;
    } catch (err) {
      setLoginError(err.message || 'No se pudo iniciar sesión con Google.');
      setLoggingIn(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      setLoggingIn(true);
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPass,
      });
      if (error) throw error;
    } catch (err) {
      setLoginError(err.message || 'Credenciales inválidas.');
    } finally {
      setLoggingIn(false);
    }
  };

  const openProceso = async (procesoId) => {
    try {
      setSelectedProcesoId(procesoId);
      setLoadingDetail(true);
      setActionMsg('');

      const { data, error } = await supabase.rpc('t360_facilitador_insumos_proceso', {
        p_proceso_id: procesoId,
      });
      if (error) throw error;

      setInsumos(data);
      setCambiosContexto(data?.proceso?.cambios_contexto || '');
      const mapAb = {};
      for (const ab of data.abiertas || []) {
        mapAb[ab.abierta_id] = ab.texto_moderado ?? ab.texto;
      }
      setAbiertasEdit(mapAb);

      const calc = calculate360Report({
        items,
        sesiones: data.sesiones || [],
        params,
      });
      setPreviewReporte(calc);
    } catch (err) {
      console.error('Error cargando proceso:', err);
      setActionMsg('No se pudo cargar el detalle del proceso.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveModeration = async (abiertaId) => {
    try {
      const { error } = await supabase.rpc('t360_facilitador_moderar_abierta', {
        p_abierta_id: abiertaId,
        p_texto_moderado: abiertasEdit[abiertaId] || '',
      });
      if (error) throw error;
      setActionMsg('Comentario moderado y guardado.');
      await openProceso(selectedProcesoId);
    } catch (err) {
      console.error('Error moderando comentario:', err);
    }
  };

  const handleVentana = async (accion) => {
    try {
      const { error } = await supabase.rpc('t360_facilitador_actualizar_ventana', {
        p_proceso_id: selectedProcesoId,
        p_accion: accion,
        p_dias_extra: 5,
      });
      if (error) throw error;
      setActionMsg(accion === 'cerrar' ? 'Ventana cerrada.' : 'Ventana extendida 5 días.');
      await openProceso(selectedProcesoId);
      await loadDashboard();
    } catch (err) {
      console.error('Error actualizando ventana:', err);
    }
  };

  const handleSaveSeguimientoMarco = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.rpc('t360_facilitador_actualizar_seguimiento', {
        p_proceso_id: selectedProcesoId,
        p_estado_marco: estadoMarco || null,
        p_razon_evidencia: null,
        p_tipo_evidencia: tipoEvidencia || null,
        p_proxima_revision: null,
        p_cambios_contexto: cambiosContexto,
      });
      if (error) throw error;
      setActionMsg('Registro cualitativo del Marco y cambios de contexto guardados.');
    } catch (err) {
      console.error('Error guardando seguimiento del marco:', err);
    }
  };

  const handleLiberarReporte = async () => {
    if (!previewReporte || !selectedProcesoId) return;
    try {
      const { error } = await supabase.rpc('t360_facilitador_liberar_reporte', {
        p_proceso_id: selectedProcesoId,
        p_payload: previewReporte,
        p_parametros_usados: params,
        p_liberado_por: session?.user?.email || 'facilitador',
      });
      if (error) throw error;
      setActionMsg('¡Reporte 360 guardado como snapshot inmutable y liberado al líder!');
      await openProceso(selectedProcesoId);
      await loadDashboard();
    } catch (err) {
      console.error('Error liberando reporte:', err);
      setActionMsg('Error al liberar el reporte.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeletingId(deleteTarget.id);
      const { data, error } = await supabase.rpc('t360_facilitador_eliminar_proceso', {
        p_proceso_id: deleteTarget.id,
      });
      if (error) throw error;
      if (data?.deleted) {
        setProcesos((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        if (selectedProcesoId === deleteTarget.id) {
          setSelectedProcesoId(null);
          setInsumos(null);
          setPreviewReporte(null);
        }
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error('Error eliminando proceso:', err);
      alert(err?.message || 'No se pudo eliminar el proceso.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportPiloto = async () => {
    try {
      setExportingPiloto(true);
      const { data, error } = await supabase.rpc('t360_facilitador_export_piloto');
      if (error) throw error;

      const wb = XLSX.utils.book_new();
      const wsItems = XLSX.utils.json_to_sheet(data?.por_item_grupo || []);
      const wsSesiones = XLSX.utils.json_to_sheet(
        (data?.sesiones || []).map((s) => ({
          ...s,
          tiempos_bloque: JSON.stringify(s.tiempos_bloque || {}),
        }))
      );

      XLSX.utils.book_append_sheet(wb, wsItems, 'Items_por_Grupo');
      XLSX.utils.book_append_sheet(wb, wsSesiones, 'Sesiones_Tiempos');
      XLSX.writeFile(wb, `Test360_Piloto_Calibracion_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      console.error('Error exportando piloto:', err);
    } finally {
      setExportingPiloto(false);
    }
  };

  if (authLoading) {
    return (
      <div className={`t360-fac-shell t360-fac-center ${embedded ? 't360-fac-embedded' : ''}`} style={embedded ? { padding: '48px' } : undefined}>
        <Loader2 size={28} className="t360-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="t360-shell">
        <div className="t360-topbar">
          <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        </div>

        <main className="t360-main t360-main-wide">
          <div className="t360-split-card">
            <aside className="t360-split-aside">
              <div className="t360-aside-top">
                <img src="/test-360/isotipo-test-360.webp" alt="Isotipo Test 360" className="t360-aside-faro" />
                <div className="t360-brand-lockup">
                  <h2 className="t360-aside-title">
                    TEST <span>360</span>
                  </h2>
                  <span className="t360-brand-rule" aria-hidden="true" />
                  <p className="t360-aside-subtitle">COMPETENCIAS DE LIDERAZGO</p>
                </div>
                <p className="t360-aside-desc">
                  Espacio privado para facilitadores y mentores de Auténticos.
                </p>
              </div>

              <div className="t360-aside-pillars">
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>Moderación confidencial</strong>
                    <span>Revisa comentarios sin exponer identidades</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><Unlock size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>Control de liberación</strong>
                    <span>Libera reportes 360 inmutables al líder</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><BarChart3 size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>B2B y Calibración Piloto</strong>
                    <span>Reportes agregados M0/M1 y exportable Excel</span>
                  </div>
                </div>
              </div>
            </aside>

            <div className="t360-split-content">
              <h1 className="t360-title">
                Panel de <span className="t360-title-gold">Facilitador</span>
              </h1>
              <p className="t360-welcome-copy" style={{ marginBottom: 22 }}>
                Ingresa con tu cuenta de facilitador de Auténticos para gestionar procesos, moderar comentarios abiertos y liberar reportes.
              </p>

              {loginError && (
                <div className="t360-alert-error" role="alert">
                  <AlertTriangle size={16} />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="button"
                className="t360-google-btn"
                onClick={handleGoogleLogin}
                disabled={loggingIn}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.86z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z" />
                  <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z" />
                </svg>
                <span>Continuar con Google</span>
              </button>

              <div className="t360-null-divider" style={{ margin: '18px 0' }}>
                <span>O ingresa con correo y contraseña</span>
              </div>

              <form onSubmit={handleLogin} className="t360-form">
                <div className="t360-float-field">
                  <span className="t360-float-icon"><Mail size={18} /></span>
                  <input
                    id="fac-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    enterKeyHint="next"
                    className="t360-float-input"
                    placeholder=" "
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        document.getElementById('fac-pass')?.focus();
                      }
                    }}
                    required
                  />
                  <label htmlFor="fac-email" className="t360-float-label">
                    Correo de facilitador
                  </label>
                  <button
                    type="button"
                    className="t360-field-next-btn"
                    onClick={() => document.getElementById('fac-pass')?.focus()}
                    title="Pasar a contraseña"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>

                <div className="t360-float-field">
                  <span className="t360-float-icon"><Lock size={18} /></span>
                  <input
                    id="fac-pass"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="go"
                    className="t360-float-input"
                    placeholder=" "
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    required
                  />
                  <label htmlFor="fac-pass" className="t360-float-label">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    className="t360-field-next-btn"
                    onClick={() => setShowPass((v) => !v)}
                    title={showPass ? 'Ocultar contraseña' : 'Ver contraseña'}
                    aria-label={showPass ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <button type="submit" className="t360-btn-primary t360-btn-full" disabled={loggingIn}>
                  {loggingIn ? (
                    <>
                      <Loader2 size={17} className="t360-spin" /> Ingresando...
                    </>
                  ) : (
                    'Ingresar'
                  )}
                </button>
              </form>
            </div>
          </div>
        </main>

        <footer className="t360-micro-footer">
          © {new Date().getFullYear()} Auténticos ·{' '}
          <a href="/politica-privacidad" style={{ color: 'inherit', textDecoration: 'underline' }}>Privacidad</a> ·{' '}
          <a href="/terminos-y-condiciones" style={{ color: 'inherit', textDecoration: 'underline' }}>Términos</a>
        </footer>
      </div>
    );
  }

  return (
    <div className={`t360-fac-shell ${embedded ? 't360-fac-embedded' : ''}`}>
      {embedded ? (
        <div className="t360-fac-embedded-bar">
          <div className="t360-fac-embedded-title">
            <img
              src="/test-360/isotipo-test-360.webp"
              alt="Test 360"
              className="t360-fac-header-logo"
            />
            <div>
              <h2>Panel de Facilitador · Test 360</h2>
              <p>Gestión de procesos 360°, moderación de comentarios abiertos, reportes B2B y calibración</p>
            </div>
          </div>
          <div className="t360-fac-header-actions">
            <button
              type="button"
              className="t360-fac-btn-gold"
              onClick={handleExportPiloto}
              disabled={exportingPiloto}
              title="Exportar reporte de calibración (.xlsx)"
            >
              <Download size={14} /> {exportingPiloto ? 'Exportando...' : 'Excel'}
            </button>
            <button
              type="button"
              className="btn-refresh-boxed"
              onClick={loadDashboard}
              title="Actualizar listado"
              aria-label="Actualizar listado"
            >
              <RefreshCw size={15} className={loadingList ? 't360-spin' : ''} />
            </button>
          </div>
        </div>
      ) : (
        <header className="t360-fac-header">
          <div className="t360-fac-header-inner">
            <div className="t360-fac-header-left">
              <img
                src="/test-360/isotipo-test-360.webp"
                alt="Test 360"
                className="t360-fac-header-logo"
              />
              <div>
                <h1>Panel de Facilitador · Test 360</h1>
                <span>{session.user.email}</span>
              </div>
            </div>
            <div className="t360-fac-header-actions">
              <button
                type="button"
                className="t360-fac-btn-light"
                onClick={() => navigate('/admin')}
                title="Volver al Panel Administrativo"
              >
                <ArrowLeft size={14} /> Admin
              </button>
              <button
                type="button"
                className="t360-fac-btn-gold"
                onClick={handleExportPiloto}
                disabled={exportingPiloto}
                title="Exportar reporte de calibración (.xlsx)"
              >
                <Download size={14} /> {exportingPiloto ? 'Exportando...' : 'Excel'}
              </button>
              <button
                type="button"
                className="t360-fac-btn-light"
                onClick={loadDashboard}
                title="Actualizar listado"
                aria-label="Actualizar listado"
              >
                <RefreshCw size={14} className={loadingList ? 't360-spin' : ''} />
              </button>
              <button
                type="button"
                className="t360-fac-btn-light t360-fac-btn-logout"
                onClick={() => supabase.auth.signOut()}
              >
                <LogOut size={14} /> Salir
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={`t360-fac-main ${embedded ? 't360-fac-main-embedded' : ''}`}>
        {!selectedProcesoId ? (
          <>
            {/* KPIs ejecutivos de resumen */}
            <section className="t360-fac-kpi-grid" aria-label="Resumen de procesos">
              <div className="t360-fac-kpi-card">
                <span className="t360-fac-kpi-icon">
                  <ClipboardList size={18} />
                </span>
                <div>
                  <span className="t360-fac-kpi-label">Total procesos</span>
                  <strong className="t360-fac-kpi-value">{stats.total}</strong>
                </div>
              </div>
              <div className="t360-fac-kpi-card">
                <span className="t360-fac-kpi-icon t360-kpi-icon-gold">
                  <Users size={18} />
                </span>
                <div>
                  <span className="t360-fac-kpi-label">Ventanas 360 activas</span>
                  <strong className="t360-fac-kpi-value">{stats.activos360}</strong>
                </div>
              </div>
              <div className={`t360-fac-kpi-card ${stats.porModerar > 0 ? 't360-kpi-card-alert' : ''}`}>
                <span className="t360-fac-kpi-icon t360-kpi-icon-amber">
                  <MessageSquareWarning size={18} />
                </span>
                <div>
                  <span className="t360-fac-kpi-label">Abiertas por moderar</span>
                  <strong className="t360-fac-kpi-value">{stats.porModerar}</strong>
                </div>
              </div>
              <div className="t360-fac-kpi-card">
                <span className="t360-fac-kpi-icon t360-kpi-icon-green">
                  <CheckCircle2 size={18} />
                </span>
                <div>
                  <span className="t360-fac-kpi-label">Reportes liberados</span>
                  <strong className="t360-fac-kpi-value">{stats.liberados}</strong>
                </div>
              </div>
            </section>

            {/* Pestañas principales */}
            <nav className="t360-fac-tabs" aria-label="Secciones del panel">
              <button
                type="button"
                className={`t360-fac-tab ${activeTab === 'procesos' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('procesos')}
              >
                <ClipboardList size={15} />
                <span>Procesos registrados</span>
                <span className="t360-fac-tab-count">{procesos.length}</span>
              </button>
              <button
                type="button"
                className={`t360-fac-tab ${activeTab === 'b2b' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('b2b')}
              >
                <Building2 size={15} />
                <span>Reporte B2B y M0 / M1</span>
              </button>
            </nav>

            {activeTab === 'b2b' ? (
              <Test360B2BPanel />
            ) : (
              <section className="t360-fac-card">
                <div className="t360-fac-list-toolbar">
                  <div className="t360-fac-search-box">
                    <Search size={15} className="t360-fac-search-icon" />
                    <input
                      type="text"
                      placeholder="Buscar por líder, correo, celular u organización..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="t360-fac-search-clear"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpiar búsqueda"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="t360-fac-filter-pills" role="group" aria-label="Filtrar por estado">
                    {[
                      { id: 'todos', label: 'Todos' },
                      { id: 'activos_360', label: '360 Activos' },
                      { id: 'por_moderar', label: 'Por moderar' },
                      { id: 'espejo', label: 'Solo espejo' },
                      { id: 'liberados', label: 'Liberados' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`t360-fac-filter-pill ${statusFilter === f.id ? 'is-active' : ''}`}
                        onClick={() => setStatusFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingList ? (
                  <div className="t360-fac-empty-state">
                    <Loader2 size={22} className="t360-spin" />
                    <span>Cargando procesos...</span>
                  </div>
                ) : filteredProcesos.length === 0 ? (
                  <div className="t360-fac-empty-state">
                    <span>
                      {procesos.length === 0
                        ? 'Aún no hay procesos de Test 360 registrados.'
                        : 'No hay procesos que coincidan con el filtro actual.'}
                    </span>
                  </div>
                ) : (
                  <div className="t360-fac-table-wrap">
                    <table className="t360-fac-table">
                      <thead>
                        <tr>
                          <th>Líder</th>
                          <th>Estado</th>
                          <th>Evaluadores</th>
                          <th>Moderación / Alertas</th>
                          <th>Reporte</th>
                          <th style={{ textAlign: 'right' }}>Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProcesos.map((p) => {
                          const badge = getEstadoBadge(p);
                          const totalInv = Number(p.total_invitados || 0);
                          const totalComp = Number(p.total_completados || 0);
                          const pct = totalInv > 0 ? Math.min(100, Math.round((totalComp / totalInv) * 100)) : 0;

                          return (
                            <tr key={p.id}>
                              <td>
                                <div className="t360-fac-leader-name">
                                  {p.lider_nombre} {p.lider_apellido || ''}
                                </div>
                                <div className="t360-fac-sub">{p.lider_email}</div>
                                {p.lider_telefono && (
                                  <a
                                    href={buildWhatsAppUrl(p.lider_telefono)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="t360-fac-phone-link"
                                    title="Escribir por WhatsApp"
                                  >
                                    <Phone size={12} /> {p.lider_telefono}
                                  </a>
                                )}
                                {p.organizacion && <span className="t360-fac-org">{p.organizacion}</span>}
                              </td>
                              <td>
                                <span className={`t360-fac-status-badge ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </td>
                              <td>
                                {totalInv === 0 ? (
                                  <span className="t360-fac-muted">Solo espejo</span>
                                ) : (
                                  <div className="t360-fac-eval-progress">
                                    <span className="t360-fac-eval-nums">
                                      <strong>{totalComp}</strong> / {totalInv}
                                    </span>
                                    <div className="t360-fac-eval-bar">
                                      <div className="t360-fac-eval-fill" style={{ width: `${pct}%` }} />
                                    </div>
                                  </div>
                                )}
                              </td>
                              <td>
                                <div className="t360-fac-alerts-cell">
                                  {p.alertas_patron_uniforme > 0 && (
                                    <span className="t360-fac-warn">
                                      <AlertTriangle size={12} /> {p.alertas_patron_uniforme} patrón uniforme
                                    </span>
                                  )}
                                  {p.abiertas_pendientes > 0 ? (
                                    <span className="t360-fac-pending">
                                      {p.abiertas_pendientes} abierta{p.abiertas_pendientes === 1 ? '' : 's'} por revisar
                                    </span>
                                  ) : (
                                    !p.alertas_patron_uniforme && <span className="t360-fac-muted">Al día</span>
                                  )}
                                </div>
                              </td>
                              <td>
                                {p.reporte_liberado ? (
                                  <span className="t360-fac-ok"><CheckCircle2 size={14} /> Liberado</span>
                                ) : (
                                  <span className="t360-fac-muted">Pendiente</span>
                                )}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="t360-fac-row-actions">
                                  <button
                                    type="button"
                                    className="t360-fac-btn-row"
                                    onClick={() => openProceso(p.id)}
                                  >
                                    <Eye size={14} /> Revisar
                                  </button>
                                  <button
                                    type="button"
                                    className="t360-fac-btn-delete"
                                    onClick={() => setDeleteTarget(p)}
                                    disabled={deletingId === p.id}
                                    title="Eliminar proceso"
                                    aria-label={`Eliminar proceso de ${p.lider_nombre}`}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <div className="t360-fac-detail">
            <button
              type="button"
              className="t360-fac-btn-secondary"
              onClick={() => {
                setSelectedProcesoId(null);
                setInsumos(null);
                setPreviewReporte(null);
              }}
            >
              <ArrowLeft size={15} /> Volver al listado
            </button>

            {loadingDetail || !insumos ? (
              <div className="t360-fac-card"><Loader2 size={24} className="t360-spin" /> Cargando insumos...</div>
            ) : (
              <>
                {actionMsg && <div className="t360-alert-success">{actionMsg}</div>}

                {/* Barra de control del Facilitador */}
                <section className="t360-fac-card">
                  <div className="t360-fac-control-row">
                    <div>
                      <h2>{insumos.lider?.nombre} {insumos.lider?.apellido || ''}</h2>
                      <p className="t360-fac-sub">
                        Estado: <strong>{insumos.proceso?.estado}</strong> · Sesiones completadas:{' '}
                        <strong>{(insumos.sesiones || []).length}</strong>
                      </p>
                    </div>
                    <div className="t360-fac-btn-group">
                      <button type="button" className="t360-fac-btn-secondary" onClick={() => handleVentana('extender')}>
                        <Clock size={14} /> Extender 5 días
                      </button>
                      <button type="button" className="t360-fac-btn-secondary" onClick={() => handleVentana('cerrar')}>
                        <Lock size={14} /> Cerrar ventana
                      </button>
                      <button type="button" className="t360-fac-btn-action" onClick={handleLiberarReporte}>
                        <Unlock size={14} /> Liberar reporte al líder
                      </button>
                    </div>
                  </div>
                </section>

                {/* Moderación de comentarios abiertos (sin identidad) */}
                <section className="t360-fac-card">
                  <h3>Moderación de comentarios abiertos ({(insumos.abiertas || []).length})</h3>
                  <p className="t360-fac-sub" style={{ marginBottom: 14 }}>
                    Retira nombres o situaciones que identifiquen a quien escribe sin cambiar el sentido del mensaje.
                  </p>
                  {(insumos.abiertas || []).length === 0 ? (
                    <p className="t360-empty-note">No hay comentarios abiertos en este proceso.</p>
                  ) : (
                    <div className="t360-fac-abiertas-list">
                      {insumos.abiertas.map((ab) => (
                        <div key={ab.abierta_id} className="t360-fac-abierta-box">
                          <div className="t360-fac-abierta-head">
                            <span className="t360-row-code">{ab.item_id}</span>
                            {ab.revisada_facilitador ? (
                              <span className="t360-fac-ok"><CheckCircle2 size={13} /> Revisado</span>
                            ) : (
                              <span className="t360-fac-pending">Pendiente de revisión</span>
                            )}
                          </div>
                          <textarea
                            className="t360-textarea"
                            rows={2}
                            value={abiertasEdit[ab.abierta_id] ?? ''}
                            onChange={(e) =>
                              setAbiertasEdit((prev) => ({ ...prev, [ab.abierta_id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="t360-fac-btn-secondary"
                            style={{ marginTop: 8 }}
                            onClick={() => handleSaveModeration(ab.abierta_id)}
                          >
                            <Save size={14} /> Guardar moderación
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Registro cualitativo del Marco y Cambios de contexto (Fase 5) */}
                <section className="t360-fac-card">
                  <h3>Seguimiento cualitativo (Escala del Marco) y cambios de contexto</h3>
                  <p className="t360-fac-sub" style={{ marginBottom: 12 }}>
                    El estado del Marco es siempre texto (nunca se convierte en número ni se promedia). Registra también cambios de equipo, reestructuraciones o nuevos jefes.
                  </p>
                  <form onSubmit={handleSaveSeguimientoMarco} className="t360-form">
                    <div className="t360-form-grid">
                      <div className="t360-field">
                        <label>Estado de conducta según el Marco</label>
                        <select
                          className="t360-select-input"
                          value={estadoMarco}
                          onChange={(e) => setEstadoMarco(e.target.value)}
                        >
                          <option value="">Sin registrar aún...</option>
                          <option value="Con apoyo">Con apoyo</option>
                          <option value="Con autonomía en situaciones habituales">Con autonomía en situaciones habituales</option>
                          <option value="Con autonomía en situaciones exigentes">Con autonomía en situaciones exigentes</option>
                          <option value="Evidencia insuficiente">Evidencia insuficiente</option>
                        </select>
                      </div>
                      <div className="t360-field">
                        <label>Tipo de evidencia observada</label>
                        <input
                          type="text"
                          placeholder="Qué hizo el líder, qué pasó en el equipo..."
                          value={tipoEvidencia}
                          onChange={(e) => setTipoEvidencia(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="t360-field">
                      <label>Cambios de contexto durante el programa (M0 → M1)</label>
                      <input
                        type="text"
                        placeholder="Ej. cambio de jefe, reestructuración de área..."
                        value={cambiosContexto}
                        onChange={(e) => setCambiosContexto(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="t360-fac-btn-action" style={{ alignSelf: 'flex-start' }}>
                      <Save size={14} /> Guardar registro cualitativo
                    </button>
                  </form>
                </section>

                {/* Previsualización exacta del Reporte 360 */}
                {previewReporte && (
                  <section className="t360-fac-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ padding: '14px 20px', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: '0.86rem', color: '#002d44' }}>
                      Previsualización del Reporte Individual 360 (vista previa antes/después de liberar)
                    </div>
                    <Test360FullReport reporte={previewReporte} lider={insumos.lider} readOnly={true} />
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Modal de confirmación para eliminar proceso */}
      {deleteTarget && (
        <div
          className="t360-fac-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="t360-del-title"
          onClick={() => !deletingId && setDeleteTarget(null)}
        >
          <div className="t360-fac-modal" onClick={(e) => e.stopPropagation()}>
            <div className="t360-fac-modal-icon">
              <Trash2 size={20} />
            </div>
            <h3 id="t360-del-title">¿Eliminar este proceso de Supabase?</h3>
            <p className="t360-fac-modal-desc">
              Se eliminará permanentemente el registro de{' '}
              <strong>
                {deleteTarget.lider_nombre} {deleteTarget.lider_apellido || ''}
              </strong>{' '}
              ({deleteTarget.lider_email}), junto con sus invitaciones, respuestas y reportes asociados. Esta acción no se puede deshacer.
            </p>
            <div className="t360-fac-modal-actions">
              <button
                type="button"
                className="t360-fac-btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(deletingId)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="t360-fac-btn-danger"
                onClick={handleConfirmDelete}
                disabled={Boolean(deletingId)}
              >
                {deletingId ? (
                  <>
                    <Loader2 size={14} className="t360-spin" /> Eliminando...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} /> Sí, eliminar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Test360Facilitador;
