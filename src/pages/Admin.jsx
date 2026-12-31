import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { getEnesenciaMediaUrl } from '../config/mediaConfig';
import { executiveKitData } from '../data/executiveKitInfo';
import { RefreshCw, Plus, Key, ChevronDown, ChevronUp, Download, CheckCircle2, LogOut, Link, Copy, ExternalLink, BarChart2, BarChart3, CreditCard, Calendar, Filter, Menu, User, Users, X, Eye, EyeOff, Lightbulb, HelpCircle, Ticket, Home, Bell, Mail, Phone, MapPin, Tag, Clock, Trash2, Edit, DollarSign, Award, Target, Building2, ShieldCheck, AlertTriangle, ArrowRight, Lock, Loader2, Search, Compass, Layers, UserPlus, Wallet, Radar, PanelLeftClose, PanelLeftOpen, LayoutDashboard, Info, Sparkles } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import ExecutiveKitTemplate from '../components/ExecutiveKitTemplate';
import FascinantesReportTemplate from '../components/FascinantesReportTemplate';
import BusinessReportTemplate from '../components/BusinessReportTemplate';
import {
    ResponsiveContainer, ComposedChart, Bar, Line,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import { questions as staticQuestions } from '../data/questions';
import { fascinantesInterpretations } from '../data/fascinantesData';
import { calculateDomainScores, getExpertAnalysis, DOMAIN_STYLES } from '../utils/fascinantesUtils';
import './Test360Espejo.css';
import './Test360Facilitador.css';
import './Admin.css';

const Test360Facilitador = React.lazy(() => import('./Test360Facilitador'));

const NAME_MINOR_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos']);

const formatPersonName = (raw, fallback = '') => {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean) return fallback;
    if (clean.includes('_')) return clean;
    return clean
        .split(' ')
        .map((word, index) =>
            word
                .toLocaleLowerCase('es-CO')
                .split('-')
                .map((seg, segIdx) => {
                    if (index > 0 && segIdx === 0 && NAME_MINOR_WORDS.has(seg)) return seg;
                    return seg ? seg.charAt(0).toLocaleUpperCase('es-CO') + seg.slice(1) : '';
                })
                .join('-')
        )
        .join(' ');
};

const Admin = () => {
    const navigate = useNavigate();
    
    // Auth State (Supabase Auth + lista blanca de administradores autorizados)
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authChecking, setAuthChecking] = useState(true);
    const [adminEmail, setAdminEmail] = useState('');
    const [usernameInput, setUsernameInput] = useState('');
    const [passwordInput, setPasswordInput] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loginError, setLoginError] = useState('');
    const [loggingIn, setLoggingIn] = useState(false);

    // Dashboard State
    const [activeSection, setActiveSection] = useState('dashboard');
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [openGroup, setOpenGroup] = useState(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
        try {
            return localStorage.getItem('admin_sidebar_collapsed') === 'true';
        } catch {
            return false;
        }
    });

    const toggleSidebarCollapsed = () => {
        setIsSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem('admin_sidebar_collapsed', String(next));
            } catch {
                // ignorar
            }
            if (next) setIsUserMenuOpen(false);
            return next;
        });
    };

    const selectSection = (id) => {
        setActiveSection(id);
        setIsMobileSidebarOpen(false);
    };

    const toggleAccordion = (group) => {
        if (isSidebarCollapsed && window.innerWidth > 1000) {
            setIsSidebarCollapsed(false);
            try {
                localStorage.setItem('admin_sidebar_collapsed', 'false');
            } catch {
                // ignorar
            }
            setOpenGroup(group);
        } else {
            setOpenGroup((prev) => (prev === group ? null : group));
        }
    };

    const handleUserBarClick = () => {
        if (isSidebarCollapsed && window.innerWidth > 1000) {
            setIsSidebarCollapsed(false);
            try {
                localStorage.setItem('admin_sidebar_collapsed', 'false');
            } catch {
                // ignorar
            }
            setIsUserMenuOpen(true);
        } else {
            setIsUserMenuOpen((prev) => !prev);
        }
    };

    const isDominiosActive = activeSection === 'fascinantes-registrados' || activeSection === 'fascinantes-anonimos';
    const isEneagramaActive = [
        'respuestas-inicial',
        'respuestas-avanzado',
        'preguntas-eneagrama',
        'plan',
    ].includes(activeSection);
    const isOperacionActive = activeSection === 'codigos' || activeSection === 'cupones' || activeSection === 'afiliados';
    const [codes, setCodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [expandedGroup, setExpandedGroup] = useState(null);
    const [expandedInitialGroup, setExpandedInitialGroup] = useState(null);
    const [selectedType, setSelectedType] = useState('1');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [pdfSuccess, setPdfSuccess] = useState(null);
    const [copiedPlanFile, setCopiedPlanFile] = useState('');
    const [copySuccess, setCopySuccess] = useState('');
    const [isTestModeActive, setIsTestModeActive] = useState(
        localStorage.getItem('hasPaidForKit') === 'true'
    );
    const [isProgramTestActive, setIsProgramTestActive] = useState(
        localStorage.getItem('hideAdvancedProgram') !== 'true'
    );

    // Questions State
    const [adminQuestions, setAdminQuestions] = useState([]);
    const [adminAdvancedQuestions, setAdminAdvancedQuestions] = useState([]);
    const [loadingQuestions, setLoadingQuestions] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editValue, setEditValue] = useState('');
    const [savingId, setSavingId] = useState(null);
    const [questionsTab, setQuestionsTab] = useState('base'); // 'base' | 'avanzado'
    const [filterQuestionsSearch, setFilterQuestionsSearch] = useState('');

    // Coupons State
    const [coupons, setCoupons] = useState([]);
    const [loadingCoupons, setLoadingCoupons] = useState(false);
    const [generatingCoupon, setGeneratingCoupon] = useState(false);

    // Fascinantes Results State
    const [fascinantesResults, setFascinantesResults] = useState([]);
    const [loadingFascinantes, setLoadingFascinantes] = useState(false);
    const [fascinantesDateFrom, setFascinantesDateFrom] = useState('');
    const [fascinantesDateTo, setFascinantesDateTo] = useState('');

    // Extraordinarios / Liderazgo State
    const [liderazgoResults, setLiderazgoResults] = useState([]);
    const [loadingLiderazgo, setLoadingLiderazgo] = useState(false);
    const [liderazgoDateFrom, setLiderazgoDateFrom] = useState('');
    const [liderazgoDateTo, setLiderazgoDateTo] = useState('');
    const [liderazgoFilterType, setLiderazgoFilterType] = useState('all');

    // Business Diagnostics State
    const [businessResults, setBusinessResults] = useState([]);
    const [loadingBusiness, setLoadingBusiness] = useState(false);
    const [isGeneratingBusinessPdf, setIsGeneratingBusinessPdf] = useState(null);
    const [selectedBusinessReport, setSelectedBusinessReport] = useState(null);
    const businessTemplateRef = React.useRef(null);

    // Finanzas Diagnostics State
    const [finanzasResults, setFinanzasResults] = useState([]);
    const [loadingFinanzas, setLoadingFinanzas] = useState(false);
    const [filterFinanzasSearch, setFilterFinanzasSearch] = useState('');
    const [selectedFinanzasReport, setSelectedFinanzasReport] = useState(null);

    // Fascinantes PDF Report State
    const [pdfReportUser, setPdfReportUser] = useState(null);
    const [isGeneratingFascinantesPdf, setIsGeneratingFascinantesPdf] = useState(null);
    const fascinantesTemplateRef = React.useRef(null);

    // Helper to generate a random string for coupons
    const generateRandomCoupon = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = 'EN'; // Prefix for Enesencia
        for (let i = 0; i < 4; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    };

    const [newCouponCode, setNewCouponCode] = useState(generateRandomCoupon());
    const [newCouponDiscount, setNewCouponDiscount] = useState('');

    // Affiliate Codes State
    const [affiliates, setAffiliates] = useState([]);
    const [loadingAffiliates, setLoadingAffiliates] = useState(false);
    const [generatingAffiliate, setGeneratingAffiliate] = useState(false);
    const [newAffiliateCode, setNewAffiliateCode] = useState(generateRandomCoupon());
    const [newAffiliateName, setNewAffiliateName] = useState('');
    const [newAffiliateDiscount, setNewAffiliateDiscount] = useState('');

    // Responses State
    const [testResponses, setTestResponses] = useState([]);
    const [initialResponses, setInitialResponses] = useState([]);
    const [loadingResponses, setLoadingResponses] = useState(false);
    const [selectedResponse, setSelectedResponse] = useState(null);
    const [selectedInitialResponse, setSelectedInitialResponse] = useState(null);
    const [loadingInitialDetails, setLoadingInitialDetails] = useState(false);
    const [initialResponseDetails, setInitialResponseDetails] = useState([]);

    // Response Filters
    const [filterName, setFilterName] = useState('');
    const [filterOrg, setFilterOrg] = useState('');
    const [filterEneatype, setFilterEneatype] = useState('');
    const [filterTestType, setFilterTestType] = useState('');
    const [filterCommercial, setFilterCommercial] = useState('');
    const [isMultiUse, setIsMultiUse] = useState(false);
    const [expirationDate, setExpirationDate] = useState('');

    // Transactions State
    const [transactions, setTransactions] = useState([]);
    const [loadingTransactions, setLoadingTransactions] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [filterTxSearch, setFilterTxSearch] = useState('');
    const [filterTxStatus, setFilterTxStatus] = useState('');
    const [filterTxProject, setFilterTxProject] = useState('');
    const [allCodeUsages, setAllCodeUsages] = useState([]);
    const [selectedCodeForUsages, setSelectedCodeForUsages] = useState(null);



    // Workshop registrations State
    const [workshopRegistrations, setWorkshopRegistrations] = useState([]);
    const [loadingWorkshop, setLoadingWorkshop] = useState(false);
    const [filterWorkshopName, setFilterWorkshopName] = useState('');
    const [filterWorkshopStatus, setFilterWorkshopStatus] = useState('');
    const [filterWorkshopSearch, setFilterWorkshopSearch] = useState('');
    const [filterSesionesSearch, setFilterSesionesSearch] = useState('');
    const [filterBusinessSearch, setFilterBusinessSearch] = useState('');
    const [filterCodesSearch, setFilterCodesSearch] = useState('');
    const [filterCodesStatus, setFilterCodesStatus] = useState('');
    const [filterCouponsSearch, setFilterCouponsSearch] = useState('');
    const [filterCouponsStatus, setFilterCouponsStatus] = useState('');
    const [filterAffiliatesSearch, setFilterAffiliatesSearch] = useState('');
    const [filterAffiliatesStatus, setFilterAffiliatesStatus] = useState('');
    const [filterFascinantesSearch, setFilterFascinantesSearch] = useState('');
    const [temperamentoResults, setTemperamentoResults] = useState([]);
    const [loadingTemperamento, setLoadingTemperamento] = useState(false);
    const [filterTemperamentoSearch, setFilterTemperamentoSearch] = useState('');
    const [filterTemperamentoType, setFilterTemperamentoType] = useState('all');
    const [unifiedContacts, setUnifiedContacts] = useState([]);
    const [loadingContacts, setLoadingContacts] = useState(false);
    const [filterContactsSearch, setFilterContactsSearch] = useState('');
    const [filterContactsType, setFilterContactsType] = useState('');
    const [filterContactsOrigin, setFilterContactsOrigin] = useState('');
    const [selectedContact, setSelectedContact] = useState(null);
    const [workshopToDelete, setWorkshopToDelete] = useState(null);
    const [deletingWorkshop, setDeletingWorkshop] = useState(false);
    const [duplicatesCleanupTarget, setDuplicatesCleanupTarget] = useState(null);
    const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
    const [workshopActionMsg, setWorkshopActionMsg] = useState('');
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deletingRecord, setDeletingRecord] = useState(false);
    const [adminToast, setAdminToast] = useState(null);
    const adminToastTimerRef = React.useRef(null);

    const showAdminToast = (text, type = 'success') => {
        if (adminToastTimerRef.current) clearTimeout(adminToastTimerRef.current);
        setAdminToast({ text, type });
        adminToastTimerRef.current = setTimeout(() => setAdminToast(null), 4500);
    };

    const handleConfirmDeleteRecord = async () => {
        if (!deleteTarget) return;
        if (!deleteTarget.rpcName && (!deleteTarget.table || !deleteTarget.matchCol)) return;
        setDeletingRecord(true);
        try {
            if (deleteTarget.rpcName) {
                const { data, error } = await supabase.rpc(deleteTarget.rpcName, deleteTarget.rpcParams || {});
                if (error) throw error;
                const deletedCount = Number(data?.deleted_total ?? 0);
                if (deletedCount <= 0) {
                    throw new Error('No se eliminó ningún registro en Supabase. Verifica tu sesión y permisos.');
                }
                if (typeof deleteTarget.onDeleted === 'function') {
                    deleteTarget.onDeleted(data);
                }
                const msg = typeof deleteTarget.formatSuccess === 'function'
                    ? deleteTarget.formatSuccess(data)
                    : (deleteTarget.successMessage || 'Registro eliminado en Supabase.');
                setDeleteTarget(null);
                showAdminToast(msg, 'success');
                return;
            }
            if (Array.isArray(deleteTarget.secondaryDeletes)) {
                for (const sec of deleteTarget.secondaryDeletes) {
                    const { error: secError } = await supabase
                        .from(sec.table)
                        .delete()
                        .eq(sec.matchCol, sec.matchVal);
                    if (secError) throw secError;
                }
            }
            const { data, error } = await supabase
                .from(deleteTarget.table)
                .delete()
                .eq(deleteTarget.matchCol, deleteTarget.matchVal)
                .select();
            if (error) throw error;
            if (!data || data.length === 0) {
                throw new Error('No se eliminó ningún registro en Supabase. Verifica tu sesión y permisos RLS.');
            }
            if (typeof deleteTarget.onDeleted === 'function') {
                deleteTarget.onDeleted();
            }
            const msg = deleteTarget.successMessage || 'Registro eliminado en Supabase.';
            setDeleteTarget(null);
            showAdminToast(msg, 'success');
        } catch (error) {
            console.error('Error deleting record:', error);
            showAdminToast(error?.message || 'No se pudo eliminar el registro en Supabase.', 'error');
        } finally {
            setDeletingRecord(false);
        }
    };

    // Dashboard State
    const [chartPeriod, setChartPeriod] = useState('month'); // 'days7' | 'days30' | 'month' | 'year'
    const [dashboardModule, setDashboardModule] = useState('all');
    const [loadingDashboard, setLoadingDashboard] = useState(false);

    useEffect(() => {
        let mounted = true;
        // Limpiar llaves heredadas inseguras si existían
        localStorage.removeItem('adminAuth');
        localStorage.removeItem('adminUser');

        const verifyAdminSession = async (candidateSession) => {
            if (!candidateSession) {
                if (mounted) {
                    setIsAuthenticated(false);
                    setAdminEmail('');
                    setAuthChecking(false);
                }
                return;
            }

            try {
                const { data: isAllowed, error } = await supabase.rpc('t360_es_facilitador');
                if (error || isAllowed !== true) {
                    const rejected = candidateSession.user?.email || 'esta cuenta';
                    await supabase.auth.signOut();
                    if (mounted) {
                        setIsAuthenticated(false);
                        setAdminEmail('');
                        setLoginError(`Acceso denegado: ${rejected} no está autorizado como administrador.`);
                        setAuthChecking(false);
                    }
                    return;
                }

                if (mounted) {
                    setLoginError('');
                    setAdminEmail(candidateSession.user?.email || '');
                    setIsAuthenticated(true);
                    setAuthChecking(false);
                }
            } catch {
                await supabase.auth.signOut();
                if (mounted) {
                    setIsAuthenticated(false);
                    setAdminEmail('');
                    setLoginError('No se pudo verificar tu autorización de administrador.');
                    setAuthChecking(false);
                }
            }
        };

        supabase.auth.getSession().then(({ data }) => {
            verifyAdminSession(data?.session || null);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            verifyAdminSession(newSession);
        });

        return () => {
            mounted = false;
            listener?.subscription?.unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            fetchCodes();
            fetchAllQuestions();
            fetchTestResponses();
            fetchInitialResponses();
            fetchTransactions();
            fetchCoupons();
            fetchAffiliates();
            if (activeSection === 'inscripciones' || activeSection === 'sesiones-info') {
                fetchWorkshopRegistrations();
            }
            if (activeSection === 'fascinantes-anonimos' || activeSection === 'fascinantes-registrados') {
                fetchFascinantesResults();
            }
            if (activeSection === 'extraordinarios-liderazgo') {
                fetchLiderazgoResults();
            }
            if (activeSection === 'diagnostico-empresarial') {
                fetchBusinessResults();
            }
            if (activeSection === 'diagnostico-financiero') {
                fetchFinanzasResults();
            }
            if (activeSection === 'temperamento') {
                fetchTemperamentoResults();
            }
            if (activeSection === 'clientes-leads') {
                fetchUnifiedContacts();
            }
            if (activeSection === 'dashboard') {
                fetchWorkshopRegistrations();
                fetchFascinantesResults();
                fetchLiderazgoResults();
                fetchBusinessResults();
                fetchFinanzasResults();
                fetchTemperamentoResults();
                fetchUnifiedContacts();
            }
        }
    }, [activeSection, isAuthenticated]);

    useEffect(() => {
        if (!selectedFinanzasReport && !selectedContact) return;
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setSelectedFinanzasReport(null);
                setSelectedContact(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedFinanzasReport, selectedContact]);

    const fetchUnifiedContacts = async () => {
        setLoadingContacts(true);
        try {
            const { data, error } = await supabase.rpc('admin_get_unified_contacts');
            if (error) throw error;
            setUnifiedContacts(data || []);
        } catch (error) {
            console.error('Error fetching unified contacts:', error);
            showAdminToast('No se pudo cargar el directorio de clientes y leads.', 'error');
        } finally {
            setLoadingContacts(false);
        }
    };

    const fetchFinanzasResults = async () => {
        setLoadingFinanzas(true);
        try {
            const { data, error } = await supabase
                .from('evaluaciones_finanzas')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setFinanzasResults(data || []);
        } catch (error) {
            console.error('Error fetching finanzas results:', error);
        } finally {
            setLoadingFinanzas(false);
        }
    };

    const fetchBusinessResults = async () => {
        setLoadingBusiness(true);
        try {
            const { data, error } = await supabase
                .from('business_diagnostics')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            setBusinessResults(data || []);
        } catch (error) {
            console.error('Error fetching business results:', error);
        } finally {
            setLoadingBusiness(false);
        }
    };

    const handleDownloadBusinessPdf = async (report) => {
        if (isGeneratingBusinessPdf) return;

        try {
            setIsGeneratingBusinessPdf(report.id);
            setSelectedBusinessReport(report);

            // Esperar a que React renderice el template
            await new Promise(resolve => setTimeout(resolve, 800));

            const kitRoot = businessTemplateRef.current;
            if (!kitRoot) throw new Error('Template ref not found');

            // Mostrar temporalmente para captura
            kitRoot.style.left = '0';
            kitRoot.style.opacity = '1';
            kitRoot.style.zIndex = '9999';

            await new Promise(resolve => setTimeout(resolve, 300));

            const canvas = await html2canvas(kitRoot.querySelector('.pdf-page'), {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const pdf = new jsPDF('p', 'mm', 'a4');
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

            // Ocultar de nuevo
            kitRoot.style.left = '-9999px';
            kitRoot.style.opacity = '0';

            const fileName = `Diagnostico_${report.company_name.replace(/\s+/g, '_')}_${new Date(report.created_at).toLocaleDateString()}.pdf`;
            pdf.save(fileName);

        } catch (error) {
            console.error('Error generating Business PDF:', error);
            alert('Error al generar el PDF.');
        } finally {
            setIsGeneratingBusinessPdf(null);
            setSelectedBusinessReport(null);
        }
    };

    const buildWhatsAppHref = (rawPhone) => {
        const digits = String(rawPhone || '').replace(/\D/g, '');
        if (!digits || digits.length < 7) return null;
        const normalized = digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
        return `https://wa.me/${normalized}`;
    };

    const handleDownloadWorkshopExcel = (rows, filename) => {
        if (!rows || rows.length === 0) return;
        const headers = ['Taller', 'Nombre', 'Correo', 'Celular', 'Ciudad', 'Fecha Registro', 'Estado', 'Valor Pagado'];
        const csvLines = [headers.join(',')];
        rows.forEach((r) => {
            const normStatus = (r.payment_status || 'PENDING').toUpperCase();
            const statusLabel = normStatus === 'APPROVED' ? 'PAGADO' : 'PENDIENTE';
            const dateStr = r.created_at
                ? new Date(r.created_at).toLocaleString('es-CO', {
                    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                })
                : '';
            const vals = [
                r.workshop_name || 'Taller Eneagrama',
                formatPersonName(r.full_name),
                r.email || '',
                r.phone || '',
                r.city || '',
                dateStr,
                statusLabel,
                normStatus === 'APPROVED' && r.amount ? r.amount : ''
            ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
            csvLines.push(vals.join(','));
        });
        const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    const resolveTxOrigin = (tr) => {
        const rawProj = String(tr?.project || '').trim().toLowerCase();
        const rawProd = String(tr?.product || '').trim();
        const ref = String(tr?.reference || '').toLowerCase();
        const txId = String(tr?.transaction_id || '').toLowerCase();
        const redirect = String(tr?.raw_data?.transaction?.redirect_url || '').toLowerCase();
        const pkgTitle = String(tr?.raw_data?.packageTitle || '').trim();

        let key = rawProj;
        if (!key) {
            if (ref.startsWith('mentoria') || txId.startsWith('mentoria')) key = 'mentorias';
            else if (ref.startsWith('hqs') || ref.startsWith('taller') || ref.startsWith('genuinos')) key = 'talleres';
            else if (ref.startsWith('academia') || ref.startsWith('sub-') || ref.startsWith('membresia')) key = 'academia';
            else if (ref.startsWith('mlt')) key = 'mlt';
            else if (ref.startsWith('ref-') || redirect.includes('enesencia.autenticos.co')) key = 'enesencia';
            else key = 'otro';
        }

        const META = {
            enesencia: { projectLabel: 'Enesencia', projectClass: 'proj-enesencia' },
            mentorias: { projectLabel: 'Mentorías', projectClass: 'proj-mentorias' },
            talleres: { projectLabel: 'Talleres', projectClass: 'proj-talleres' },
            academia: { projectLabel: 'Academia', projectClass: 'proj-academia' },
            mlt: { projectLabel: 'MLT', projectClass: 'proj-mlt' },
            otro: { projectLabel: 'Otro', projectClass: 'proj-otro' },
        };
        const chosen = META[key] || META.otro;

        let productLabel = rawProd;
        if (!productLabel) {
            if (key === 'mentorias') productLabel = pkgTitle || 'Mentoría';
            else if (ref.startsWith('ref-autodiag') || redirect.includes('dominios')) productLabel = '6 Dominios';
            else if (key === 'enesencia') productLabel = 'Eneagrama';
            else if (key === 'talleres') productLabel = 'Taller';
            else if (key === 'academia') productLabel = 'Academia';
            else if (key === 'mlt') productLabel = 'MLT';
            else productLabel = '';
        }

        return {
            projectKey: META[key] ? key : 'otro',
            projectLabel: chosen.projectLabel,
            projectClass: chosen.projectClass,
            productLabel,
        };
    };

    const handleDownloadTransactionsExcel = (rows) => {
        const headers = ['Estado', 'Proyecto', 'Producto', 'Moneda', 'Monto', 'Cliente', 'Correo', 'Medio / Pasarela', 'ID Transacción', 'Referencia', 'Fecha'];
        const csvLines = [headers.join(';')];
        rows.forEach((tr) => {
            const raw = (tr.status || '').toUpperCase();
            const statusLabel = (raw === 'APPROVED' || raw === 'PAID')
                ? 'Pagada'
                : (raw === 'PENDING' || raw === 'IN_PROCESS')
                    ? 'Pendiente'
                    : 'Rechazada';
            const origin = resolveTxOrigin(tr);
            const amount = Number(tr.amount_in_cents || 0) / 100;
            const dateStr = tr.created_at
                ? new Date(tr.created_at).toLocaleString('es-CO', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                })
                : '';
            const vals = [
                statusLabel,
                origin.projectLabel,
                origin.productLabel,
                tr.currency || 'COP',
                amount,
                formatPersonName(tr.customer_name),
                tr.customer_email || '',
                tr.payment_method_brand || tr.payment_method_type || '',
                tr.transaction_id || '',
                tr.reference || '',
                dateStr,
            ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
            csvLines.push(vals.join(';'));
        });
        const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Pagos_Transacciones_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    const formatWhatsAppUrl = (phone) => {
        const digits = String(phone || '').replace(/\D/g, '');
        if (!digits) return '';
        const normalized = digits.length === 10 ? `57${digits}` : digits;
        return `https://wa.me/${normalized}`;
    };

    const handleDownloadContactsExcel = (rows) => {
        const headers = [
            'Nombre',
            'Correo',
            'Teléfono',
            'Organización',
            'Tipo',
            'Total Pagado COP',
            'Actividades',
            'Participaciones',
            'Primer Registro',
            'Última Actividad',
        ];
        const csvLines = [headers.join(';')];
        const fmtDate = (iso) => (iso
            ? new Date(iso).toLocaleString('es-CO', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
            })
            : '');
        rows.forEach((c) => {
            const vals = [
                formatPersonName(c.full_name),
                c.email || '',
                c.phone || '',
                c.organization || '',
                c.is_customer ? 'Cliente' : 'Lead',
                Number(c.total_paid_cop || 0),
                Number(c.activities_count || 0),
                Array.isArray(c.tags) ? c.tags.join(', ') : '',
                fmtDate(c.first_seen_at),
                fmtDate(c.last_activity_at),
            ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
            csvLines.push(vals.join(';'));
        });
        const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Clientes_y_Leads_Autenticos_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    const fetchFascinantesResults = async (overrideFrom, overrideTo) => {
        setLoadingFascinantes(true);
        const fromVal = overrideFrom !== undefined ? overrideFrom : fascinantesDateFrom;
        const toVal = overrideTo !== undefined ? overrideTo : fascinantesDateTo;
        try {
            let query = supabase
                .from('fascinantes_results')
                .select('*')
                .order('created_at', { ascending: false });

            if (fromVal) {
                query = query.gte('created_at', `${fromVal}T00:00:00`);
            }
            if (toVal) {
                query = query.lte('created_at', `${toVal}T23:59:59`);
            }

            const { data, error } = await query;
            if (error) throw error;

            const uniqueResults = [];
            const seenEmails = new Set();
            
            if (data) {
                data.forEach(result => {
                    const userEmail = result.email?.toLowerCase().trim();
                    if (userEmail) {
                        if (!seenEmails.has(userEmail)) {
                            seenEmails.add(userEmail);
                            uniqueResults.push(result);
                        }
                    } else {
                        // For anonymous users (no email), keep all entries
                        uniqueResults.push(result);
                    }
                });
            }
            
            setFascinantesResults(uniqueResults);
        } catch (error) {
            console.error('Error fetching fascinantes results:', error);
        } finally {
            setLoadingFascinantes(false);
        }
    };

    const fetchLiderazgoResults = async (overrideFrom, overrideTo) => {
        setLoadingLiderazgo(true);
        const fromVal = overrideFrom !== undefined ? overrideFrom : liderazgoDateFrom;
        const toVal = overrideTo !== undefined ? overrideTo : liderazgoDateTo;
        try {
            let query = supabase
                .from('liderazgo_results')
                .select('*')
                .order('created_at', { ascending: false });

            if (fromVal) {
                query = query.gte('created_at', `${fromVal}T00:00:00`);
            }
            if (toVal) {
                query = query.lte('created_at', `${toVal}T23:59:59`);
            }

            const { data, error } = await query;
            if (error) throw error;
            setLiderazgoResults(data || []);
        } catch (error) {
            console.error('Error fetching liderazgo results:', error);
        } finally {
            setLoadingLiderazgo(false);
        }
    };

    const handleDownloadFascinantesPdf = async (r) => {
        if (isGeneratingFascinantesPdf) return;

        try {
            setIsGeneratingFascinantesPdf(r.id);
            
            // Reconstruct the data needed for the template
            let domainScores = [];
            let analysis = null;
            let userAnswers = r.user_answers || {};

            // If we have user_answers, calculate everything from them for accuracy
            if (Object.keys(userAnswers).length > 0) {
                domainScores = calculateDomainScores(userAnswers);
                analysis = getExpertAnalysis(domainScores);
            } else {
                // Fallback for old records without user_answers
                domainScores = [
                    { id: 'corporal', score: r.score_corporal, style: DOMAIN_STYLES.corporal, domain: 'Dominio Corporal' },
                    { id: 'mental', score: r.score_mental, style: DOMAIN_STYLES.mental, domain: 'Dominio Mental' },
                    { id: 'emocional', score: r.score_emocional, style: DOMAIN_STYLES.emocional, domain: 'Dominio Emocional' },
                    { id: 'social', score: r.score_social, style: DOMAIN_STYLES.social, domain: 'Dominio Social' },
                    { id: 'espiritual', score: r.score_espiritual, style: DOMAIN_STYLES.espiritual, domain: 'Dominio Espiritual' },
                    { id: 'financiero', score: r.score_financiero, style: DOMAIN_STYLES.financiero, domain: 'Dominio Financiero' }
                ].map(s => {
                    const interpretation = fascinantesInterpretations.find(interp => 
                        s.score >= interp.range[0] && s.score <= interp.range[1]
                    ) || fascinantesInterpretations[0];
                    return { ...s, interpretation: interpretation.name, definition: interpretation.definition, full: 70 };
                });
                analysis = getExpertAnalysis(domainScores);
            }

            // Set the state to render the hidden template
            setPdfReportUser({
                name: formatPersonName(r.full_name, 'Usuario Anónimo'),
                date: new Date(r.created_at).toLocaleDateString(),
                domainScores,
                analysis,
                userAnswers
            });

            // Wait for React to render the template
            await new Promise(resolve => setTimeout(resolve, 800));

            const kitRoot = fascinantesTemplateRef.current;
            if (!kitRoot) throw new Error('Template ref not found');

            // --- SINCRONIZACIÓN CON FascinantesResult.jsx ---
            // Mostrar temporalmente para que html2canvas capture los estilos y layouts correctamente
            kitRoot.style.left = '0';
            kitRoot.style.opacity = '1';
            kitRoot.style.zIndex = '9999';

            // Pequeña espera para asegurar que el navegador haya procesado el cambio de posicion
            await new Promise(resolve => setTimeout(resolve, 300));

            const pages = kitRoot.querySelectorAll('.pdf-page');
            const pdf = new jsPDF('p', 'mm', 'a4');

            for (let i = 0; i < pages.length; i++) {
                const canvas = await html2canvas(pages[i], {
                    scale: 2.5, // Optimizado para velocidad
                    useCORS: true,
                    backgroundColor: '#ffffff',
                    logging: false,
                    width: 800, 
                    height: 1131 
                });

                const imgData = canvas.toDataURL('image/jpeg', 0.92);
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
            }

            // Ocultar de nuevo el template
            kitRoot.style.left = '-9999px';
            kitRoot.style.opacity = '0';


            const fileName = `Reporte_Fascinantes_${(r.full_name?.trim() || 'Anonimo').replace(/\s+/g, '_')}.pdf`;
            pdf.save(fileName);

        } catch (error) {
            console.error('Error generating Fascinantes PDF:', error);
            alert('Error al generar el PDF. Revisa la consola.');
        } finally {
            setIsGeneratingFascinantesPdf(null);
            setPdfReportUser(null);
        }
    };

    const fetchTemperamentoResults = async () => {
        setLoadingTemperamento(true);
        try {
            const { data, error } = await supabase
                .from('temperamento_results')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setTemperamentoResults(data || []);
        } catch (err) {
            console.error('Error fetching temperamento results:', err);
        } finally {
            setLoadingTemperamento(false);
        }
    };

    const computeTemperamentoCounts = (userAnswers) => {
        const counts = { S: 0, F: 0, C: 0, M: 0 };
        if (userAnswers && typeof userAnswers === 'object') {
            for (let i = 1; i <= 9; i++) {
                const ans = userAnswers[String(i)];
                if (ans === 'A') counts.S++;
                else if (ans === 'B') counts.F++;
                else if (ans === 'C') counts.C++;
                else if (ans === 'D') counts.M++;
            }
        }
        return { ...counts, hadTieBreaker: Boolean(userAnswers?.['10']) };
    };

    const handleDownloadTemperamentoExcel = (rows) => {
        const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const headers = ['Nombre', 'Correo', 'Teléfono', 'Fecha de nacimiento', 'Temperamento', 'Sanguíneo', 'Flemático', 'Colérico', 'Melancólico', 'Desempate', 'Fecha'];
        const csvRows = [headers.map(esc).join(',')];
        rows.forEach((r) => {
            const c = computeTemperamentoCounts(r.user_answers);
            const dateTxt = r.created_at ? new Date(r.created_at).toLocaleString('es-CO') : '';
            csvRows.push([
                esc(formatPersonName(r.full_name, 'Sin nombre')),
                esc(r.email || ''),
                esc(r.phone || ''),
                esc(r.birth_date || ''),
                esc(r.temperamento || ''),
                c.S,
                c.F,
                c.C,
                c.M,
                esc(c.hadTieBreaker ? 'Sí' : 'No'),
                esc(dateTxt),
            ].join(','));
        });
        const blob = new Blob([`\uFEFF${csvRows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Reporte_Temperamento_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const refreshDashboardData = async () => {
        setLoadingDashboard(true);
        try {
            await Promise.all([
                fetchTestResponses(),
                fetchInitialResponses(),
                fetchTransactions(),
                fetchWorkshopRegistrations(),
                fetchFascinantesResults(),
                fetchLiderazgoResults(),
                fetchBusinessResults(),
                fetchFinanzasResults(),
                fetchTemperamentoResults(),
                fetchUnifiedContacts(),
            ]);
        } finally {
            setLoadingDashboard(false);
        }
    };

    const computeActivitySeries = (items, period) => {
        const now = new Date();
        const monthsShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        const daysShort = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        const buckets = new Map();

        if (period === 'days7') {
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() - i);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                buckets.set(key, { label: `${daysShort[d.getDay()]} ${d.getDate()}`, registros: 0 });
            }
            (items || []).forEach((r) => {
                if (!r?.created_at) return;
                const d = new Date(r.created_at);
                if (Number.isNaN(d.getTime())) return;
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                if (buckets.has(key)) buckets.get(key).registros += 1;
            });
            return Array.from(buckets.values());
        }

        if (period === 'days30') {
            const labels = [];
            for (let b = 5; b >= 0; b--) {
                const end = new Date(now);
                end.setHours(23, 59, 59, 999);
                end.setDate(end.getDate() - (b * 5));
                const start = new Date(end);
                start.setDate(start.getDate() - 4);
                start.setHours(0, 0, 0, 0);
                labels.push({
                    startMs: start.getTime(),
                    endMs: end.getTime(),
                    label: `${start.getDate()}/${start.getMonth() + 1}–${end.getDate()}/${end.getMonth() + 1}`,
                    registros: 0,
                });
            }
            (items || []).forEach((r) => {
                if (!r?.created_at) return;
                const ms = new Date(r.created_at).getTime();
                if (Number.isNaN(ms)) return;
                const hit = labels.find((bk) => ms >= bk.startMs && ms <= bk.endMs);
                if (hit) hit.registros += 1;
            });
            return labels.map(({ label, registros }) => ({ label, registros }));
        }

        if (period === 'month') {
            (items || []).forEach((r) => {
                if (!r?.created_at) return;
                const d = new Date(r.created_at);
                if (Number.isNaN(d.getTime())) return;
                const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                if (!buckets.has(sortKey)) {
                    buckets.set(sortKey, { label: `${monthsShort[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`, registros: 0 });
                }
                buckets.get(sortKey).registros += 1;
            });
            return Array.from(buckets.entries())
                .sort((a, b) => a[0].localeCompare(b[0]))
                .slice(-12)
                .map(([, val]) => val);
        }

        // year
        (items || []).forEach((r) => {
            if (!r?.created_at) return;
            const d = new Date(r.created_at);
            if (Number.isNaN(d.getTime())) return;
            const y = String(d.getFullYear());
            if (!buckets.has(y)) buckets.set(y, { label: y, registros: 0 });
            buckets.get(y).registros += 1;
        });
        return Array.from(buckets.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([, val]) => val);
    };

    const fetchAllQuestions = async () => {
        setLoadingQuestions(true);
        try {
            const { data: qData } = await supabase.from('questions').select('*').order('id', { ascending: true });
            const { data: advData } = await supabase.from('advanced_questions').select('*').order('id', { ascending: true });
            setAdminQuestions(qData || []);
            setAdminAdvancedQuestions(advData || []);
        } catch (error) {
            console.error('Error fetching questions:', error);
        } finally {
            setLoadingQuestions(false);
        }
    };

    const fetchTestResponses = async () => {
        setLoadingResponses(true);
        try {
            const { data, error } = await supabase
                .from('advanced_test_responses')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setTestResponses(data || []);
        } catch (error) {
            console.error('Error fetching responses:', error);
        } finally {
            setLoadingResponses(false);
        }
    };

    const fetchInitialResponses = async () => {
        try {
            // Since basic_test_responses has 20 rows per test, 
            // we fetch all but we'll filter by session_id in JS to be safe 
            // (or use a RPC if supported, but let's keep it simple for now)
            const { data, error } = await supabase
                .from('basic_test_responses')
                .select('session_id, created_at')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Extract unique sessions
            const uniqueSessions = [];
            const seen = new Set();
            (data || []).forEach(r => {
                if (!seen.has(r.session_id)) {
                    seen.add(r.session_id);
                    uniqueSessions.push(r);
                }
            });

            setInitialResponses(uniqueSessions);
        } catch (error) {
            console.error('Error fetching initial responses:', error);
        }
    };

    const fetchInitialResponseDetails = async (sessionId) => {
        setLoadingInitialDetails(true);
        try {
            const { data, error } = await supabase
                .from('basic_test_responses')
                .select('*')
                .eq('session_id', sessionId)
                .order('question_id', { ascending: true });

            if (error) throw error;
            setInitialResponseDetails(data || []);
            // Set a dummy selected object just to open the modal
            setSelectedInitialResponse({ session_id: sessionId });
        } catch (error) {
            console.error('Error fetching initial response details:', error);
        } finally {
            setLoadingInitialDetails(false);
        }
    };

    const fetchTransactions = async (overrideFrom, overrideTo) => {
        setLoadingTransactions(true);
        const fromVal = overrideFrom !== undefined ? overrideFrom : dateFrom;
        const toVal = overrideTo !== undefined ? overrideTo : dateTo;
        try {
            let query = supabase
                .from('transactions')
                .select('*')
                .order('created_at', { ascending: false });

            if (fromVal) {
                query = query.gte('created_at', `${fromVal}T00:00:00`);
            }
            if (toVal) {
                query = query.lte('created_at', `${toVal}T23:59:59`);
            }

            const { data, error } = await query;
            if (error) throw error;
            setTransactions(data || []);
        } catch (error) {
            console.error('Error fetching transactions:', error);
        } finally {
            setLoadingTransactions(false);
        }
    };

    const fetchCoupons = async () => {
        setLoadingCoupons(true);
        try {
            const { data, error } = await supabase
                .from('coupons')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setCoupons(data || []);
        } catch (error) {
            console.error('Error fetching coupons:', error);
        } finally {
            setLoadingCoupons(false);
        }
    };

    const handleCreateCoupon = async (e) => {
        e.preventDefault();
        if (!newCouponCode || !newCouponDiscount) return;
        setGeneratingCoupon(true);
        try {
            const { error } = await supabase
                .from('coupons')
                .insert([{
                    code: newCouponCode.trim().toUpperCase(),
                    discount_percentage: parseFloat(newCouponDiscount),
                    is_active: true
                }]);
            if (error) throw error;
            setNewCouponCode(generateRandomCoupon());
            setNewCouponDiscount('');
            fetchCoupons();
        } catch (error) {
            console.error('Error creating coupon:', error);
            alert('Error al crear el cupón. El código podría estar duplicado.');
        } finally {
            setGeneratingCoupon(false);
        }
    };

    const handleToggleCoupon = async (id, currentStatus) => {
        try {
            const { error } = await supabase
                .from('coupons')
                .update({ is_active: !currentStatus })
                .eq('id', id);
            if (error) throw error;
            fetchCoupons();
        } catch (error) {
            console.error('Error toggling coupon status:', error);
            alert('Error al actualizar el estado del cupón.');
        }
    };

    const fetchWorkshopRegistrations = async () => {
        setLoadingWorkshop(true);
        try {
            const { data: registrations, error: registrationsError } = await supabase
                .from('workshop_registrations')
                .select('*')
                .order('created_at', { ascending: false });

            if (registrationsError) throw registrationsError;
            setWorkshopRegistrations(registrations || []);
        } catch (error) {
            console.error('Error fetching workshop registrations:', error);
        } finally {
            setLoadingWorkshop(false);
        }
    };

    const isWorkshopRowPaid = (r) => {
        const s = (r?.payment_status || 'PENDING').toUpperCase();
        return s === 'APPROVED' || s === 'PAID';
    };

    const getWorkshopPersonKey = (r) => {
        const email = (r?.email || '').trim().toLowerCase();
        const phone = String(r?.phone || '').replace(/\D/g, '');
        const person = email || phone;
        if (!person) return null;
        const wName = (r?.workshop_name || 'Taller Eneagrama').trim().toLowerCase();
        return `${person}::${wName}`;
    };

    /**
     * Identifica registros duplicados SIN pago confirmado (mismo contacto + mismo taller).
     * - Nunca marca registros con pago confirmado (APPROVED/PAID).
     * - Si el contacto ya pagó ese taller, marca todos sus intentos pendientes de ese taller.
     * - Si no ha pagado, conserva el intento más reciente y marca los anteriores repetidos.
     */
    const findDuplicatePendingWorkshops = (rows) => {
        const ordered = [...(rows || [])].sort(
            (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );
        const paidKeys = new Set();
        ordered.forEach((r) => {
            if (isWorkshopRowPaid(r)) {
                const key = getWorkshopPersonKey(r);
                if (key) paidKeys.add(key);
            }
        });

        const keptLatestPending = new Set();
        const removable = [];

        ordered.forEach((r) => {
            if (isWorkshopRowPaid(r)) return;
            const key = getWorkshopPersonKey(r);
            if (!key) return;

            if (paidKeys.has(key)) {
                removable.push(r);
                return;
            }
            if (keptLatestPending.has(key)) {
                removable.push(r);
            } else {
                keptLatestPending.add(key);
            }
        });

        return removable;
    };

    const handleConfirmDeleteWorkshop = async () => {
        if (!workshopToDelete?.id) return;
        setDeletingWorkshop(true);
        try {
            const { data, error } = await supabase
                .from('workshop_registrations')
                .delete()
                .eq('id', workshopToDelete.id)
                .select();

            if (error) throw error;
            if (!data || data.length === 0) {
                throw new Error('No se eliminó ningún registro en Supabase. Verifica tu sesión y permisos RLS.');
            }
            setWorkshopRegistrations((prev) => prev.filter((item) => item.id !== workshopToDelete.id));
            showAdminToast(`Registro de "${workshopToDelete.full_name || workshopToDelete.email || 'participante'}" eliminado en Supabase.`, 'success');
            setWorkshopToDelete(null);
        } catch (error) {
            console.error('Error eliminando inscripción:', error);
            alert('No se pudo eliminar el registro en Supabase. Verifica tu sesión e intenta nuevamente.');
        } finally {
            setDeletingWorkshop(false);
        }
    };

    const handleConfirmCleanDuplicates = async () => {
        const rowsToDelete = duplicatesCleanupTarget?.rows || [];
        if (rowsToDelete.length === 0) return;
        setCleaningDuplicates(true);
        try {
            const ids = rowsToDelete.map((r) => r.id).filter(Boolean);
            // Borrado por lotes seguros de 50 en Supabase
            for (let i = 0; i < ids.length; i += 50) {
                const batch = ids.slice(i, i + 50);
                const { error } = await supabase
                    .from('workshop_registrations')
                    .delete()
                    .in('id', batch);
                if (error) throw error;
            }
            const idSet = new Set(ids);
            setWorkshopRegistrations((prev) => prev.filter((item) => !idSet.has(item.id)));
            setWorkshopActionMsg(`Se eliminaron ${ids.length} inscripciones duplicadas pendientes en Supabase.`);
            setTimeout(() => setWorkshopActionMsg(''), 5500);
            setDuplicatesCleanupTarget(null);
        } catch (error) {
            console.error('Error limpiando duplicados:', error);
            alert('Ocurrió un error al eliminar los duplicados en Supabase.');
        } finally {
            setCleaningDuplicates(false);
        }
    };

    const fetchAffiliates = async () => {
        setLoadingAffiliates(true);
        try {
            const { data, error } = await supabase
                .from('affiliate_codes')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setAffiliates(data || []);
        } catch (error) {
            console.error('Error fetching affiliates:', error);
        } finally {
            setLoadingAffiliates(false);
        }
    };

    const handleCreateAffiliate = async (e) => {
        e.preventDefault();
        if (!newAffiliateCode || !newAffiliateName || !newAffiliateDiscount) return;
        setGeneratingAffiliate(true);
        try {
            const { error } = await supabase
                .from('affiliate_codes')
                .insert([{
                    code: newAffiliateCode.trim().toUpperCase(),
                    commercial_name: newAffiliateName.trim(),
                    discount_percentage: parseFloat(newAffiliateDiscount),
                    is_active: true
                }]);
            if (error) throw error;
            setNewAffiliateCode(generateRandomCoupon());
            setNewAffiliateName('');
            setNewAffiliateDiscount('');
            fetchAffiliates();
        } catch (error) {
            console.error('Error creating affiliate:', error);
            alert(`Error al crear el código de afiliado: ${error.message || 'Código duplicado o tabla no encontrada.'}`);
        } finally {
            setGeneratingAffiliate(false);
        }
    };

    const handleToggleAffiliate = async (id, currentStatus) => {
        try {
            const { error } = await supabase
                .from('affiliate_codes')
                .update({ is_active: !currentStatus })
                .eq('id', id);
            if (error) throw error;
            fetchAffiliates();
        } catch (error) {
            console.error('Error toggling affiliate:', error);
        }
    };

    const handleEditStart = (id, currentText) => {
        setEditingId(id);
        setEditValue(currentText);
    };

    const handleSaveQuestion = async (id, isAdvanced = false) => {
        setSavingId(id);
        const table = isAdvanced ? 'advanced_questions' : 'questions';

        try {
            const { error } = await supabase
                .from(table)
                .update({ text: editValue })
                .eq('id', id);

            if (error) throw error;

            // Update local state
            if (isAdvanced) {
                setAdminAdvancedQuestions(prev => prev.map(q => q.id === id ? { ...q, text: editValue } : q));
            } else {
                setAdminQuestions(prev => prev.map(q => q.id === id ? { ...q, text: editValue } : q));
            }

            setEditingId(null);
            setEditValue('');
        } catch (error) {
            console.error('Error saving question:', error);
            alert('Error al guardar la pregunta.');
        } finally {
            setSavingId(null);
        }
    };

    const handleGoogleLogin = async () => {
        setLoginError('');
        try {
            setLoggingIn(true);
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/admin`,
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
                email: usernameInput.trim(),
                password: passwordInput,
            });
            if (error) throw error;
        } catch (err) {
            setLoginError(err.message || 'Correo o contraseña incorrectos. Inténtalo de nuevo.');
        } finally {
            setLoggingIn(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        setIsAuthenticated(false);
        setAdminEmail('');
        setUsernameInput('');
        setPasswordInput('');
    };

    const fetchCodes = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('access_codes')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setCodes(data || []);
            
            // También cargamos todos los usos para códigos multiuso
            const { data: usageData, error: usageError } = await supabase
                .from('access_code_usages')
                .select('*')
                .order('used_at', { ascending: false });
            
            if (!usageError) {
                setAllCodeUsages(usageData || []);
            }
        } catch (error) {
            console.error('Error fetching codes:', error);
        } finally {
            setLoading(false);
        }
    };

    const generateRandomCode = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = 'LIDER-';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    };

    const handleGenerateCode = async () => {
        setGenerating(true);
        const newCode = generateRandomCode();

        try {
            const insertData = { code: newCode };
            if (isMultiUse) {
                insertData.is_multi_use = true;
            }
            if (expirationDate) {
                insertData.expires_at = new Date(expirationDate).toISOString();
            }

            const { error } = await supabase
                .from('access_codes')
                .insert([insertData]);

            if (error) {
                console.error('Error insertando código:', error);
                alert('Hubo un error al generar el código. Intenta de nuevo.');
            } else {
                fetchCodes(); // Refresh list to show the new code at top
                showAdminToast(`Código "${newCode}" generado.`, 'success');
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setGenerating(false);
        }
    };

    const handleToggleMultiUseCode = async (code, currentlyActive) => {
        try {
            const newExpiresAt = currentlyActive ? '2020-01-01T00:00:00.000Z' : null;
            const { error } = await supabase
                .from('access_codes')
                .update({ expires_at: newExpiresAt })
                .eq('code', code);
            
            if (error) throw error;
            fetchCodes();
        } catch (error) {
            console.error('Error toggling code:', error);
            alert('Error al cambiar el estado del código.');
        }
    };

    const toggleGroup = (enneatype) => {
        if (expandedGroup === enneatype) {
            setExpandedGroup(null);
        } else {
            setExpandedGroup(enneatype);
        }
    };

    const toggleInitialGroup = (group) => {
        if (expandedInitialGroup === group) {
            setExpandedInitialGroup(null);
        } else {
            setExpandedInitialGroup(group);
        }
    };

    // Group advanced questions by enneatype
    const groupedAdvancedQuestions = adminAdvancedQuestions.reduce((acc, q) => {
        if (!acc[q.enneatype]) {
            acc[q.enneatype] = [];
        }
        acc[q.enneatype].push(q);
        return acc;
    }, {});

    // Group initial questions by type
    const groupedInitialQuestions = adminQuestions.reduce((acc, q) => {
        const type = q.type || 'A';
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(q);
        return acc;
    }, {});

    const initialGroupLabels = {
        'A': 'Grupo A',
        'B': 'Grupo B',
        'C': 'Grupo C',
        'X': 'Grupo X',
        'Y': 'Grupo Y',
        'Z': 'Grupo Z',
        'special': 'Tipo Especial'
    };

    const initialGroupsOrder = ['A', 'B', 'C', 'X', 'Y', 'Z', 'special'];

    const handleDownloadPdf = async (targetType) => {
        const kitRoot = document.getElementById('admin-hidden-kit-printable');
        if (!kitRoot || isGeneratingPdf) return;

        const typeStr = String(targetType || selectedType);

        try {
            setSelectedType(typeStr);
            setIsGeneratingPdf(true);
            setPdfSuccess(null);

            // Make it visible but off-screen for html2canvas to work properly
            kitRoot.style.display = 'block';
            kitRoot.style.position = 'absolute';
            kitRoot.style.left = '-9999px';
            kitRoot.style.top = '0';

            // Wait a moment for React to render the component fully with the new selectedType
            await new Promise(resolve => setTimeout(resolve, 550));

            const pages = kitRoot.querySelectorAll('.kit-page');
            const pdf = new jsPDF('p', 'mm', 'a4');

            for (let i = 0; i < pages.length; i++) {
                const canvas = await html2canvas(pages[i], {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: '#ffffff',
                    logging: false
                });

                const imgData = canvas.toDataURL('image/png');
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
            }

            pdf.save(`Plan-de-Accion-Eneatipo-${typeStr}.pdf`);
            setPdfSuccess(typeStr);

            setTimeout(() => setPdfSuccess(null), 3000);

        } catch (error) {
            console.error('Error generating Executive Kit PDF:', error);
            alert('Hubo un error al generar el Plan de Accion. Revisa la consola para más detalles.');
        } finally {
            setIsGeneratingPdf(false);
            if (kitRoot) kitRoot.style.display = 'none';
        }
    };

    const handleDownloadExcel = (response) => {
        const e = (val) => `"${String(val || '').replace(/"/g, '""')}"`;

        // ── Info block: each field in its own row (Label, Value)
        const org = response.organization_code && response.organization_code !== 'NO_CODE'
            ? response.organization_code : '-';
        const infoRows = [
            [e('Nombre'), e(formatPersonName(response.user_name, '-'))],
            [e('Correo electrónico'), e(response.user_email || '-')],
            [e('Eneatipo resultado final'), e(`Tipo ${response.enneatype}`)],
            [e('Tipo de test realizado'), e(`${response.test_type} preguntas`)],
            [e('Organización'), e(org)],
            [e('Código utilizado'), e(response.access_code || '-')],
            [],   // blank separator row
            // ── Q&A table header
            [e('Eneatipo'), e('N°'), e('Pregunta'), e('Respuesta')]
        ];

        // ── Q&A rows grouped by enneatype 1-9
        const answers = response.answers || [];
        const groups = {};
        answers.forEach(a => {
            const key = a.enneatype || 'Sin tipo';
            if (!groups[key]) groups[key] = [];
            groups[key].push(a);
        });
        const sortedKeys = Object.keys(groups).sort((a, b) => Number(a) - Number(b));
        const answerRows = [];
        sortedKeys.forEach(typeKey => {
            groups[typeKey].forEach((a, i) => {
                answerRows.push([
                    e(`Tipo ${typeKey}`),   // Col A: Tipo 1, Tipo 2 ...
                    i + 1,                  // Col B: 1 a 15 por eneatipo
                    e(a.text),              // Col C: enunciado
                    e(a.answer_label || '-') // Col D: respuesta
                ]);
            });
        });

        const allRows = [...infoRows, ...answerRows];
        // Semicolon separator (Spanish Excel locale) + UTF-8 BOM + \r\n for correct encoding
        const csvContent = '\uFEFF' + allRows.map(r => r.join(';')).join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const safeName = (response.user_name || 'usuario').replace(/\s+/g, '_');
        link.href = url;
        link.download = `Respuestas_${safeName}_Eneatipo${response.enneatype}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const calculateFascinantesLevel = (r) => {
        const total = (r.score_corporal || 0) + (r.score_mental || 0) + (r.score_emocional || 0) + 
                      (r.score_social || 0) + (r.score_espiritual || 0) + (r.score_financiero || 0);
        
        if (total >= 353) return "Nivel 5 Plenitud";
        if (total >= 286) return "Nivel 4 Desarrollo";
        if (total >= 219) return "Nivel 3 Funcional";
        if (total >= 152) return "Nivel 2 Inestabilidad";
        return "Nivel 1 Supervivencia";
    };

    const handleDownloadFascinantesExcel = (data, filename) => {

        const e = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
        
        // Headers
        const isAnon = filename.includes('Anonimos');
        const headers = isAnon 
            ? [e('Numero de usuario'), e('Fecha'), e('Nivel obtenido'), e('Corporal'), e('Mental'), e('Emocional'), e('Social'), e('Espiritual'), e('Financiero')]
            : [e('Nombre'), e('F. Nacimiento'), e('Email'), e('Fecha Realización'), e('Nivel obtenido'), e('Corporal'), e('Mental'), e('Emocional'), e('Social'), e('Espiritual'), e('Financiero')];


        const rows = data.map(r => {
            const dateStr = new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            if (isAnon) {
                return [
                    e(`#${r.id}`),
                    e(dateStr),
                    e(calculateFascinantesLevel(r)),

                    r.score_corporal,
                    r.score_mental,
                    r.score_emocional,
                    r.score_social,
                    r.score_espiritual,
                    r.score_financiero
                ];
            } else {
                return [
                    e(formatPersonName(r.full_name)),
                    e(r.birth_date),
                    e(r.email),
                    e(dateStr),
                    e(calculateFascinantesLevel(r)),

                    r.score_corporal,
                    r.score_mental,
                    r.score_emocional,
                    r.score_social,
                    r.score_espiritual,
                    r.score_financiero
                ];
            }
        });

        const allRows = [headers, ...rows];
        const csvContent = '\uFEFF' + allRows.map(r => r.join(';')).join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleDownloadLiderazgoExcel = (data, filename) => {
        const e = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
        
        const headers = [
            e('#'),
            e('Nombre'),
            e('F. Nacimiento'),
            e('Email'),
            e('Teléfono'),
            e('Organización'),
            e('Fecha Realización'),
            e('Nivel Obtenido'),
            e('Puntos Totales'),
            e('Personal'),
            e('Estratégico'),
            e('Relacional'),
            e('Multiplicador'),
            e('Trascendente')
        ];

        const rows = data.map((r, index) => {
            const dateStr = new Date(r.created_at).toLocaleDateString('es-CO', { 
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' 
            });
            const isAnon = r.is_anonymous || (!r.full_name && !r.email);
            return [
                e(`#${data.length - index}`),
                e(isAnon ? 'Anónimo' : formatPersonName(r.full_name, 'Anónimo')),
                e(r.birth_date || '-'),
                e(r.email || '-'),
                e(r.phone || '-'),
                e(r.organization || '-'),
                e(dateStr),
                e(r.level_label || 'Liderazgo sólido'),
                r.total_score || 0,
                r.score_personal ?? 0,
                r.score_estrategico ?? 0,
                r.score_relacional ?? 0,
                r.score_multiplicador ?? 0,
                r.score_trascendente ?? 0
            ];
        });

        const allRows = [headers, ...rows];
        const csvContent = '\uFEFF' + allRows.map(r => r.join(';')).join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleDownloadAllInitialExcel = async () => {
        try {
            let allData = [];
            let from = 0;
            const limit = 1000;
            let hasMore = true;

            // Pagination loop to fetch ALL records from basic_test_responses
            while (hasMore) {
                const { data, error } = await supabase
                    .from('basic_test_responses')
                    .select('*')
                    .order('created_at', { ascending: true })
                    .range(from, from + limit - 1);

                if (error) throw error;
                if (!data || data.length === 0) {
                    hasMore = false;
                } else {
                    allData = [...allData, ...data];
                    if (data.length < limit) {
                        hasMore = false;
                    } else {
                        from += limit;
                    }
                }
            }

            if (allData.length === 0) {
                alert('No hay datos para exportar.');
                return;
            }

            const sessionMap = new Map();
            allData.forEach(r => {
                if (!sessionMap.has(r.session_id)) {
                    sessionMap.set(r.session_id, r.created_at);
                }
            });

            const sortedSessions = Array.from(sessionMap.entries())
                .sort((a, b) => new Date(a[1]) - new Date(b[1]))
                .map(s => s[0]);

            const getSessionNumber = (sid) => sortedSessions.indexOf(sid) + 1;
            const e = (val) => `"${String(val || '').replace(/"/g, '""')}"`;

            const rows = [[
                e('Usuario #'),
                e('N° Pregunta'),
                e('Enunciado'),
                e('Respuesta'),
                e('Fecha')
            ]];

            // Group by session to sort consistently
            const groupedBySession = {};
            allData.forEach(r => {
                if (!groupedBySession[r.session_id]) groupedBySession[r.session_id] = [];
                groupedBySession[r.session_id].push(r);
            });

            sortedSessions.forEach(sid => {
                // IMPORTANT: Use (a, b) => Number(a.question_id) - Number(b.question_id) for numeric sort
                const sessionRows = groupedBySession[sid].sort((a, b) => Number(a.question_id) - Number(b.question_id));
                const userNum = getSessionNumber(sid);

                sessionRows.forEach(r => {
                    const qObj = adminQuestions.find(q => q.id === r.question_id) || staticQuestions.find(q => q.id === r.question_id);
                    let finalAnswer = r.answer;
                    if (qObj?.type === 'special' && qObj.options) {
                        const valNum = parseInt(r.answer);
                        if (!isNaN(valNum)) {
                            const opt = qObj.options.find(o => o.value === valNum);
                            if (opt) finalAnswer = opt.label;
                        } else {
                            const REVERSE_LABELS = { 'Muy poco': 1, 'Algo': 2, 'Mucho': 3, 'Totalmente': 4 };
                            const mappedValue = REVERSE_LABELS[r.answer];
                            if (mappedValue) {
                                const opt = qObj.options.find(o => o.value === mappedValue);
                                if (opt) finalAnswer = opt.label;
                            }
                        }
                    }
                    const dateStr = new Date(r.created_at).toLocaleString();
                    rows.push([
                        Number(userNum),
                        Number(r.question_id),
                        e(qObj?.text || staticQuestions.find(sq => sq.id === Number(r.question_id))?.text || `ID ${r.question_id}`),
                        e(finalAnswer),
                        e(dateStr)
                    ]);
                });
            });

            const csvContent = '\uFEFF' + rows.map(r => r.join(';')).join('\r\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Reporte_General_Test_Inicial_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            alert('Error al exportar.');
        }
    };

    const urlBase64ToUint8Array = (base64String) => {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    };

    const handleSubscribeToPush = async () => {
        try {
            if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
                alert('Las notificaciones Web Push no son compatibles con este navegador.');
                return;
            }

            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                alert('Debes conceder permisos de notificación en el navegador.');
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            const existingSubscription = await registration.pushManager.getSubscription();
            if (existingSubscription) {
                alert('Ya estás suscrito a las alertas en este dispositivo.');
                return;
            }

            const vapidPublicKey = 'BIpCShZ8ygDnIsLfwbp5eimMXpQeevqJ-RVU1Jffd12LtE_1M0tqSDYDNtG-o8KmJT92u603n-M6FgrXH3h-rNo';
            const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: convertedVapidKey
            });

            const { error } = await supabase.from('push_subscriptions').insert([{
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: btoa(String.fromCharCode.apply(null, new Uint8Array(subscription.getKey('p256dh')))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''),
                    auth: btoa(String.fromCharCode.apply(null, new Uint8Array(subscription.getKey('auth')))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
                }
            }]);

            if (error && error.code !== '23505') { 
                throw error;
            }

            alert('¡Te has suscrito exitosamente a las alertas en este dispositivo!');

        } catch (error) {
            console.error('Error al suscribirse:', error);
            alert('Ocurrió un error al intentar suscribirse a las alertas.');
        }
    };

    if (authChecking) {
        return (
            <div className="t360-fac-shell t360-fac-center">
                <Loader2 size={28} className="t360-spin" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="t360-shell">
                <div className="t360-topbar">
                    <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
                </div>

                <main className="t360-main t360-main-wide">
                    <div className="t360-split-card">
                        <aside className="t360-split-aside">
                            <div className="t360-aside-top">
                                <img
                                    src="/marca/logo-moneda.png"
                                    alt="Auténticos Global Leadership"
                                    className="t360-aside-faro"
                                />
                                <div className="t360-brand-lockup admin-login-lockup">
                                    <h2 className="t360-aside-title admin-login-aside-title">
                                        ENESENCIA <span>ADMIN</span>
                                    </h2>
                                    <span className="t360-brand-rule" aria-hidden="true" />
                                    <p className="t360-aside-subtitle admin-login-aside-subtitle">GESTIÓN DE PROGRAMAS</p>
                                </div>
                                <p className="t360-aside-desc">
                                    Espacio privado para el equipo administrador de Auténticos.
                                </p>
                            </div>

                            <div className="t360-aside-pillars">
                                <div className="t360-pillar-item">
                                    <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                                    <div className="t360-pillar-copy">
                                        <strong>Programas y diagnósticos</strong>
                                        <span>Gestiona Genuinos, Fascinantes, Liderazgo y Empresarial</span>
                                    </div>
                                </div>
                                <div className="t360-pillar-item">
                                    <span className="t360-pillar-icon"><CreditCard size={17} /></span>
                                    <div className="t360-pillar-copy">
                                        <strong>Códigos, cupones y pagos</strong>
                                        <span>Administra accesos, descuentos, afiliados y transacciones</span>
                                    </div>
                                </div>
                                <div className="t360-pillar-item">
                                    <span className="t360-pillar-icon"><BarChart3 size={17} /></span>
                                    <div className="t360-pillar-copy">
                                        <strong>Reportes y analítica</strong>
                                        <span>Consulta resultados, descarga PDFs y revisa métricas</span>
                                    </div>
                                </div>
                            </div>
                        </aside>

                        <div className="t360-split-content">
                            <h1 className="t360-title">
                                Acceso <span className="t360-title-gold">Administrativo</span>
                            </h1>
                            <p className="t360-welcome-copy" style={{ marginBottom: 22 }}>
                                Ingresa con tu cuenta autorizada de Auténticos para gestionar programas, diagnósticos, accesos y reportes.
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
                                        id="admin-email"
                                        type="email"
                                        inputMode="email"
                                        autoComplete="email"
                                        enterKeyHint="next"
                                        className="t360-float-input"
                                        placeholder=" "
                                        value={usernameInput}
                                        onChange={(e) => setUsernameInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === 'ArrowDown') {
                                                e.preventDefault();
                                                document.getElementById('admin-pass')?.focus();
                                            }
                                        }}
                                        required
                                    />
                                    <label htmlFor="admin-email" className="t360-float-label">
                                        Correo de administrador
                                    </label>
                                    <button
                                        type="button"
                                        className="t360-field-next-btn"
                                        onClick={() => document.getElementById('admin-pass')?.focus()}
                                        title="Pasar a contraseña"
                                    >
                                        <ArrowRight size={16} />
                                    </button>
                                </div>

                                <div className="t360-float-field">
                                    <span className="t360-float-icon"><Lock size={18} /></span>
                                    <input
                                        id="admin-pass"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        enterKeyHint="go"
                                        className="t360-float-input"
                                        placeholder=" "
                                        value={passwordInput}
                                        onChange={(e) => setPasswordInput(e.target.value)}
                                        required
                                    />
                                    <label htmlFor="admin-pass" className="t360-float-label">
                                        Contraseña
                                    </label>
                                    <button
                                        type="button"
                                        className="t360-field-next-btn"
                                        onClick={() => setShowPassword((v) => !v)}
                                        title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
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
    const getAdminLogo = () => {
        const emailLower = (adminEmail || '').toLowerCase();
        if (emailLower === 'felipebeltranh@gmail.com') return '/test-eneagrama/eneatipo-7.png';
        if (emailLower === 'carlose.orozcob@gmail.com') return '/test-eneagrama/eneatipo-9.png';
        if (emailLower === 'lorenaorozcob@gmail.com') return '/test-eneagrama/eneatipo-1.png';
        return '/test-eneagrama/Circulo_Eneagrama_Autenticos_01.jpg';
    };

    return (
        <div className="admin-shell">
            {/* ── MOBILE HEADER (Visible only on mobile via CSS) ── */}
            <div className="admin-mobile-header">
                <div className="admin-mobile-brand">
                    <img src={getAdminLogo()} alt="Logo" className="admin-mobile-logo" />
                    <span className="admin-mobile-brand-name">Enesencia Admin</span>
                </div>
                <button
                    className="admin-mobile-menu-btn"
                    onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                    aria-label={isMobileSidebarOpen ? "Cerrar menú" : "Abrir menú"}
                >
                    {isMobileSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {/* ── SIDEBAR OVERLAY (Mobile) ── */}
            <div
                className={`admin-sidebar-overlay ${isMobileSidebarOpen ? 'show' : ''}`}
                onClick={() => setIsMobileSidebarOpen(false)}
            />

            {/* ── SIDEBAR ── */}
            <aside className={`admin-sidebar ${isMobileSidebarOpen ? 'open' : ''} ${isSidebarCollapsed ? 'is-collapsed' : ''}`}>
                <div className="admin-sidebar-brand">
                    <img src="/marca/logo-moneda.png" alt="Auténticos" className="admin-sidebar-logo" />
                    <div className="admin-sidebar-brand-copy">
                        <span className="admin-sidebar-brand-name">ENESENCIA <span>ADMIN</span></span>
                        <span className="admin-sidebar-brand-sub">Gestión de programas</span>
                    </div>
                    <button
                        type="button"
                        className="admin-sidebar-collapse-btn"
                        onClick={toggleSidebarCollapsed}
                        title={isSidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
                        aria-label={isSidebarCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                    >
                        {isSidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                    </button>
                </div>

                <nav className="admin-sidebar-nav" aria-label="Menú principal">
                    <button
                        type="button"
                        title="Dashboard"
                        className={`admin-nav-item admin-nav-dashboard ${activeSection === 'dashboard' ? 'active' : ''}`}
                        onClick={() => selectSection('dashboard')}
                    >
                        <LayoutDashboard size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Dashboard</span>
                    </button>

                    <div className="admin-nav-group-label">Diagnósticos y tests</div>
                    <button
                        type="button"
                        title="Eneagrama"
                        className={`admin-nav-item ${isEneagramaActive ? 'has-active' : ''} ${openGroup === 'eneagrama' ? 'is-open' : ''}`}
                        aria-expanded={openGroup === 'eneagrama'}
                        onClick={() => toggleAccordion('eneagrama')}
                    >
                        <Compass size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Eneagrama</span>
                        <ChevronDown size={14} className="admin-nav-chevron" />
                    </button>
                    {(!isSidebarCollapsed || isMobileSidebarOpen) && openGroup === 'eneagrama' && (
                        <div className="admin-nav-subitems">
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'respuestas-inicial' ? 'active' : ''}`}
                                onClick={() => selectSection('respuestas-inicial')}
                            >
                                Resultados test base
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'respuestas-avanzado' ? 'active' : ''}`}
                                onClick={() => selectSection('respuestas-avanzado')}
                            >
                                Resultados avanzado
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'preguntas-eneagrama' ? 'active' : ''}`}
                                onClick={() => selectSection('preguntas-eneagrama')}
                            >
                                Preguntas
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'plan' ? 'active' : ''}`}
                                onClick={() => selectSection('plan')}
                            >
                                PDF Plan de acción
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        title="6 Dominios"
                        className={`admin-nav-item ${isDominiosActive ? 'has-active' : ''} ${openGroup === 'dominios' ? 'is-open' : ''}`}
                        aria-expanded={openGroup === 'dominios'}
                        onClick={() => toggleAccordion('dominios')}
                    >
                        <Layers size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">6 Dominios</span>
                        <ChevronDown size={14} className="admin-nav-chevron" />
                    </button>
                    {(!isSidebarCollapsed || isMobileSidebarOpen) && openGroup === 'dominios' && (
                        <div className="admin-nav-subitems">
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'fascinantes-registrados' ? 'active' : ''}`}
                                onClick={() => selectSection('fascinantes-registrados')}
                            >
                                Resultados con registro
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'fascinantes-anonimos' ? 'active' : ''}`}
                                onClick={() => selectSection('fascinantes-anonimos')}
                            >
                                Resultados anónimos
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        title="Test 360"
                        className={`admin-nav-item ${activeSection === 'test-360' ? 'active' : ''}`}
                        onClick={() => selectSection('test-360')}
                    >
                        <Radar size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Test 360</span>
                    </button>
                    <button
                        type="button"
                        title="Liderazgo"
                        className={`admin-nav-item ${activeSection === 'extraordinarios-liderazgo' ? 'active' : ''}`}
                        onClick={() => selectSection('extraordinarios-liderazgo')}
                    >
                        <Award size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Liderazgo</span>
                    </button>
                    <button
                        type="button"
                        title="Temperamento"
                        className={`admin-nav-item ${activeSection === 'temperamento' ? 'active' : ''}`}
                        onClick={() => selectSection('temperamento')}
                    >
                        <Sparkles size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Temperamento</span>
                    </button>
                    <button
                        type="button"
                        title="Financiero"
                        className={`admin-nav-item ${activeSection === 'diagnostico-financiero' ? 'active' : ''}`}
                        onClick={() => selectSection('diagnostico-financiero')}
                    >
                        <Wallet size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Financiero</span>
                    </button>
                    <button
                        type="button"
                        title="Empresarial"
                        className={`admin-nav-item ${activeSection === 'diagnostico-empresarial' ? 'active' : ''}`}
                        onClick={() => selectSection('diagnostico-empresarial')}
                    >
                        <Building2 size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Empresarial</span>
                    </button>

                    <div className="admin-nav-group-label">Operación</div>
                    <button
                        type="button"
                        title="Clientes y leads"
                        className={`admin-nav-item ${activeSection === 'clientes-leads' ? 'active' : ''}`}
                        onClick={() => selectSection('clientes-leads')}
                    >
                        <Users size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Clientes y leads</span>
                    </button>
                    <button
                        type="button"
                        title="Accesos y descuentos"
                        className={`admin-nav-item ${isOperacionActive ? 'has-active' : ''} ${openGroup === 'operacion' ? 'is-open' : ''}`}
                        aria-expanded={openGroup === 'operacion'}
                        onClick={() => toggleAccordion('operacion')}
                    >
                        <Key size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Accesos y descuentos</span>
                        <ChevronDown size={14} className="admin-nav-chevron" />
                    </button>
                    {(!isSidebarCollapsed || isMobileSidebarOpen) && openGroup === 'operacion' && (
                        <div className="admin-nav-subitems">
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'codigos' ? 'active' : ''}`}
                                onClick={() => selectSection('codigos')}
                            >
                                Códigos de acceso
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'cupones' ? 'active' : ''}`}
                                onClick={() => selectSection('cupones')}
                            >
                                Cupones · Eneagrama
                            </button>
                            <button
                                type="button"
                                className={`admin-nav-subitem ${activeSection === 'afiliados' ? 'active' : ''}`}
                                onClick={() => selectSection('afiliados')}
                            >
                                Afiliados · Eneagrama
                            </button>
                        </div>
                    )}

                    <div className="admin-nav-group-label">Eventos y sesiones</div>
                    <button
                        type="button"
                        title="Taller Haz que Suceda"
                        className={`admin-nav-item ${activeSection === 'inscripciones' ? 'active' : ''}`}
                        onClick={() => selectSection('inscripciones')}
                    >
                        <Calendar size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Taller Haz que Suceda</span>
                    </button>
                    <button
                        type="button"
                        title="Sesiones Info MLT"
                        className={`admin-nav-item ${activeSection === 'sesiones-info' ? 'active' : ''}`}
                        onClick={() => selectSection('sesiones-info')}
                    >
                        <Users size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Sesiones Info MLT</span>
                    </button>

                    <div className="admin-nav-group-label">Finanzas</div>
                    <button
                        type="button"
                        title="Pagos"
                        className={`admin-nav-item ${activeSection === 'transacciones' ? 'active' : ''}`}
                        onClick={() => selectSection('transacciones')}
                    >
                        <CreditCard size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Pagos</span>
                    </button>

                    <div className="admin-nav-group-label">Compartir</div>
                    <button
                        type="button"
                        title="Enlaces directos"
                        className={`admin-nav-item ${activeSection === 'compartir' ? 'active' : ''}`}
                        onClick={() => selectSection('compartir')}
                    >
                        <Link size={17} className="admin-nav-icon" />
                        <span className="admin-nav-label">Enlaces directos</span>
                    </button>
                </nav>

                <div className="admin-sidebar-footer">
                    {isUserMenuOpen && (!isSidebarCollapsed || isMobileSidebarOpen) && (
                        <div className="admin-sidebar-user-menu">
                            <button type="button" onClick={handleSubscribeToPush} className="admin-sidebar-logout admin-sidebar-action-alert">
                                <Bell size={15} /> Suscribirse a alertas
                            </button>
                            <button type="button" onClick={() => navigate('/')} className="admin-sidebar-logout admin-sidebar-action-home">
                                <Home size={15} /> Volver al portal
                            </button>
                            <button type="button" onClick={handleLogout} className="admin-sidebar-logout admin-sidebar-logout-danger">
                                <LogOut size={15} /> Cerrar sesión
                            </button>
                        </div>
                    )}

                    <div
                        className="admin-sidebar-user-info"
                        role="button"
                        tabIndex={0}
                        onClick={handleUserBarClick}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleUserBarClick();
                            }
                        }}
                        title={adminEmail || 'Administrador'}
                    >
                        <div className="admin-sidebar-avatar">
                            {adminEmail ? adminEmail.charAt(0).toUpperCase() : 'A'}
                        </div>
                        <div className="admin-sidebar-user-meta">
                            <div className="admin-sidebar-user-label">Administrador</div>
                            <div className="admin-sidebar-user-email">{adminEmail || 'Administrador'}</div>
                        </div>
                        <ChevronDown
                            size={15}
                            className={`admin-sidebar-user-chevron ${isUserMenuOpen ? 'is-open' : ''}`}
                        />
                    </div>
                </div>
            </aside>

            {/* ── MAIN CONTENT ── */}
            <main className="admin-main">

                {/* ── SECTION: Panel Test 360 (Embebido) ── */}
                {activeSection === 'test-360' && (
                    <React.Suspense
                        fallback={
                            <div className="admin-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '48px', color: '#002d44' }}>
                                <Loader2 size={20} className="t360-spin" /> Cargando Panel Test 360...
                            </div>
                        }
                    >
                        <Test360Facilitador embedded />
                    </React.Suspense>
                )}

                {/* ── SECTION: Diagnóstico Empresarial ── */}
                {activeSection === 'diagnostico-empresarial' && (() => {
                    const qBiz = filterBusinessSearch.trim().toLowerCase();
                    const filteredBiz = businessResults.filter((r) => {
                        if (!qBiz) return true;
                        const haystack = `${r.company_name || ''} ${r.resp_name || ''} ${r.resp_lastname || ''} ${r.resp_role || ''} ${r.email || ''} ${r.phone || ''}`.toLowerCase();
                        return haystack.includes(qBiz);
                    });

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <div>
                                <h2><BarChart2 size={20} /> Diagnósticos Empresariales</h2>
                                <p className="admin-section-subtitle">Empresas evaluadas y descarga de reportes ejecutivos PDF</p>
                            </div>
                            <div className="header-actions-group">
                                <span className="registros-badge">{filteredBiz.length} registros</span>
                                <button onClick={fetchBusinessResults} className="btn-refresh-boxed" disabled={loadingBusiness} title="Actualizar">
                                    <RefreshCw size={16} className={loadingBusiness ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar empresa, solicitante, cargo o correo..."
                                    value={filterBusinessSearch}
                                    onChange={(e) => setFilterBusinessSearch(e.target.value)}
                                />
                                {filterBusinessSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterBusinessSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view">
                            <table className="codes-table">
                                <thead>
                                    <tr>
                                        <th>Empresa</th>
                                        <th>Solicitante</th>
                                        <th>Cargo</th>
                                        <th>Correo</th>
                                        <th>Teléfono</th>
                                        <th style={{ textAlign: 'center' }}>Reporte</th>
                                        <th style={{ textAlign: 'center' }}>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingBusiness ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>Cargando diagnósticos...</td></tr>
                                    ) : filteredBiz.length === 0 ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>No se han encontrado registros.</td></tr>
                                    ) : (
                                        filteredBiz.map((r) => {
                                            const waHref = buildWhatsAppHref(r.phone);
                                            return (
                                            <tr key={r.id}>
                                                <td style={{ fontWeight: '700', color: '#002d44' }}>{r.company_name}</td>
                                                <td>{formatPersonName(`${r.resp_name || ''} ${r.resp_lastname || ''}`, '-')}</td>
                                                <td>{r.resp_role}</td>
                                                <td>
                                                    <div className="admin-email-cell">
                                                        <span>{r.email}</span>
                                                        {r.email && (
                                                            <button
                                                                type="button"
                                                                className="admin-copy-inline"
                                                                title="Copiar correo"
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(r.email);
                                                                    setCopySuccess(`biz-${r.id}`);
                                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                                }}
                                                            >
                                                                {copySuccess === `biz-${r.id}` ? <CheckCircle2 size={13} color="#10b981" /> : <Copy size={13} />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    {waHref ? (
                                                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Abrir WhatsApp">
                                                            <Phone size={13} /> {r.phone}
                                                        </a>
                                                    ) : (r.phone || '-')}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button 
                                                        onClick={() => handleDownloadBusinessPdf(r)}
                                                        className="admin-btn-gold-sm"
                                                        disabled={isGeneratingBusinessPdf === r.id}
                                                    >
                                                        {isGeneratingBusinessPdf === r.id ? <RefreshCw size={14} className="spinning" /> : <Download size={14} />} PDF
                                                    </button>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        title="Eliminar diagnóstico en Supabase"
                                                        aria-label={`Eliminar diagnóstico de ${r.company_name || r.email || 'empresa'}`}
                                                        onClick={() => setDeleteTarget({
                                                            table: 'business_diagnostics',
                                                            matchCol: 'id',
                                                            matchVal: r.id,
                                                            title: 'Eliminar diagnóstico empresarial',
                                                            details: [
                                                                { label: 'Empresa', value: r.company_name || '-' },
                                                                { label: 'Solicitante', value: formatPersonName(`${r.resp_name || ''} ${r.resp_lastname || ''}`, '-') },
                                                                { label: 'Correo', value: r.email || '-' },
                                                            ],
                                                            successMessage: `Diagnóstico de "${r.company_name || r.email}" eliminado en Supabase.`,
                                                            onDeleted: () => setBusinessResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                        })}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mobile-cards-list">
                            {loadingBusiness ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando diagnósticos...</div>
                            ) : filteredBiz.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No se han encontrado registros.</div>
                            ) : (
                                filteredBiz.map((r) => (
                                    <div className="mobile-card" key={r.id}>
                                        <div className="mobile-card-header">
                                            <span className="mobile-card-badge">{r.company_name}</span>
                                        </div>
                                        <h4 className="mobile-card-name">{formatPersonName(`${r.resp_name || ''} ${r.resp_lastname || ''}`, '-')}</h4>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Tag size={14}/> <span>{r.resp_role}</span></div>
                                        </div>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email}</span></div>
                                            <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.phone}</span></div>
                                        </div>
                                        <div className="mobile-card-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                            <button 
                                                onClick={() => handleDownloadBusinessPdf(r)}
                                                className="admin-btn-gold-sm"
                                                disabled={isGeneratingBusinessPdf === r.id}
                                                style={{ flex: 1, justifyContent: 'center', height: '38px' }}
                                            >
                                                {isGeneratingBusinessPdf === r.id ? <RefreshCw size={14} className="spinning" /> : <Download size={14} />} 
                                                Descargar PDF
                                            </button>
                                            <button
                                                type="button"
                                                className="admin-btn-delete-icon"
                                                style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                title="Eliminar diagnóstico en Supabase"
                                                aria-label={`Eliminar diagnóstico de ${r.company_name || r.email || 'empresa'}`}
                                                onClick={() => setDeleteTarget({
                                                    table: 'business_diagnostics',
                                                    matchCol: 'id',
                                                    matchVal: r.id,
                                                    title: 'Eliminar diagnóstico empresarial',
                                                    details: [
                                                        { label: 'Empresa', value: r.company_name || '-' },
                                                        { label: 'Solicitante', value: formatPersonName(`${r.resp_name || ''} ${r.resp_lastname || ''}`, '-') },
                                                        { label: 'Correo', value: r.email || '-' },
                                                    ],
                                                    successMessage: `Diagnóstico de "${r.company_name || r.email}" eliminado en Supabase.`,
                                                    onDeleted: () => setBusinessResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                })}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Diagnóstico Financiero ── */}
                {activeSection === 'diagnostico-financiero' && (() => {
                    const qFin = filterFinanzasSearch.trim().toLowerCase();
                    const filteredFin = finanzasResults.filter((r) => {
                        if (!qFin) return true;
                        const haystack = `${r.nombre || ''} ${r.email || ''} ${r.celular || ''}`.toLowerCase();
                        return haystack.includes(qFin);
                    });

                    const hasLevel = (levelData) => Array.isArray(levelData) && levelData.length > 0;
                    const getLevelDate = (levelData, fallbackDate) => {
                        if (Array.isArray(levelData)) {
                            const tsObj = levelData.find((item) => item.question === '_timestamp');
                            if (tsObj && tsObj.answer) return new Date(tsObj.answer).toLocaleDateString('es-CO');
                        }
                        if (fallbackDate) return new Date(fallbackDate).toLocaleDateString('es-CO');
                        return null;
                    };

                    const renderLevelCell = (levelData, fallbackDate) => {
                        const done = hasLevel(levelData);
                        const dateTxt = done ? getLevelDate(levelData, fallbackDate) : null;
                        return (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                                <span
                                    style={{
                                        display: 'inline-block',
                                        padding: '3px 9px',
                                        borderRadius: '999px',
                                        fontSize: '0.73rem',
                                        fontWeight: 700,
                                        background: done ? '#dcfce7' : '#f1f5f9',
                                        color: done ? '#166534' : '#64748b',
                                    }}
                                >
                                    {done ? 'Completado' : 'Pendiente'}
                                </span>
                                {dateTxt && <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{dateTxt}</span>}
                            </div>
                        );
                    };

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <div>
                                <h2><DollarSign size={20} /> Diagnósticos Financieros</h2>
                                <p className="admin-section-subtitle">Avance por niveles (1, 2 y 3) e informe integrado generado con IA</p>
                            </div>
                            <div className="header-actions-group">
                                <span className="registros-badge">{filteredFin.length} registros</span>
                                <button onClick={fetchFinanzasResults} className="btn-refresh-boxed" disabled={loadingFinanzas} title="Actualizar">
                                    <RefreshCw size={16} className={loadingFinanzas ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar por nombre, correo o teléfono..."
                                    value={filterFinanzasSearch}
                                    onChange={(e) => setFilterFinanzasSearch(e.target.value)}
                                />
                                {filterFinanzasSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterFinanzasSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view">
                            <table className="codes-table">
                                <thead>
                                    <tr>
                                        <th>Nombre</th>
                                        <th>Correo</th>
                                        <th>Teléfono</th>
                                        <th style={{ textAlign: 'center' }}>Nivel 1</th>
                                        <th style={{ textAlign: 'center' }}>Nivel 2</th>
                                        <th style={{ textAlign: 'center' }}>Nivel 3</th>
                                        <th style={{ textAlign: 'center' }}>Lectura IA</th>
                                        <th style={{ textAlign: 'center' }}>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingFinanzas ? (
                                        <tr><td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>Cargando diagnósticos financieros...</td></tr>
                                    ) : filteredFin.length === 0 ? (
                                        <tr><td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>No se han encontrado registros.</td></tr>
                                    ) : (
                                        filteredFin.map((r) => {
                                            const waHref = buildWhatsAppHref(r.celular);
                                            return (
                                            <tr key={r.email}>
                                                <td style={{ fontWeight: 700, color: '#002d44' }}>{formatPersonName(r.nombre, 'N/A')}</td>
                                                <td>
                                                    <div className="admin-email-cell">
                                                        <span>{r.email}</span>
                                                        {r.email && (
                                                            <button
                                                                type="button"
                                                                className="admin-copy-inline"
                                                                title="Copiar correo"
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(r.email);
                                                                    setCopySuccess(`fin-${r.email}`);
                                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                                }}
                                                            >
                                                                {copySuccess === `fin-${r.email}` ? <CheckCircle2 size={13} color="#10b981" /> : <Copy size={13} />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    {waHref ? (
                                                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Abrir WhatsApp">
                                                            <Phone size={13} /> {r.celular}
                                                        </a>
                                                    ) : (r.celular || '-')}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>{renderLevelCell(r.nivel1, r.created_at)}</td>
                                                <td style={{ textAlign: 'center' }}>{renderLevelCell(r.nivel2, null)}</td>
                                                <td style={{ textAlign: 'center' }}>{renderLevelCell(r.nivel3, null)}</td>
                                                <td style={{ textAlign: 'center' }}>
                                                    {r.informe_asesor ? (
                                                        <button
                                                            type="button"
                                                            className="admin-btn-gold-sm"
                                                            onClick={() => setSelectedFinanzasReport({ nombre: formatPersonName(r.nombre, r.email), email: r.email, text: r.informe_asesor })}
                                                        >
                                                            <Eye size={14} /> Ver informe
                                                        </button>
                                                    ) : (
                                                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>Pendiente</span>
                                                    )}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        title="Eliminar registro en Supabase"
                                                        aria-label={`Eliminar diagnóstico financiero de ${r.nombre || r.email}`}
                                                        onClick={() => setDeleteTarget({
                                                            table: 'evaluaciones_finanzas',
                                                            matchCol: r.id ? 'id' : 'email',
                                                            matchVal: r.id || r.email,
                                                            title: 'Eliminar diagnóstico financiero',
                                                            details: [
                                                                { label: 'Nombre', value: formatPersonName(r.nombre, 'Sin nombre') },
                                                                { label: 'Correo', value: r.email || '-' },
                                                            ],
                                                            successMessage: `Diagnóstico financiero de "${formatPersonName(r.nombre, r.email)}" eliminado en Supabase.`,
                                                            onDeleted: () => setFinanzasResults((prev) => prev.filter((item) => (r.id ? item.id !== r.id : item.email !== r.email))),
                                                        })}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="mobile-cards-list">
                            {loadingFinanzas ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando diagnósticos financieros...</div>
                            ) : filteredFin.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No se han encontrado registros.</div>
                            ) : (
                                filteredFin.map((r) => (
                                    <div className="mobile-card" key={r.email}>
                                        <div className="mobile-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span className="mobile-card-badge">Finanzas</span>
                                            <button
                                                type="button"
                                                className="admin-btn-delete-icon"
                                                title="Eliminar registro en Supabase"
                                                aria-label={`Eliminar diagnóstico financiero de ${r.nombre || r.email}`}
                                                onClick={() => setDeleteTarget({
                                                    table: 'evaluaciones_finanzas',
                                                    matchCol: r.id ? 'id' : 'email',
                                                    matchVal: r.id || r.email,
                                                    title: 'Eliminar diagnóstico financiero',
                                                    details: [
                                                        { label: 'Nombre', value: formatPersonName(r.nombre, 'Sin nombre') },
                                                        { label: 'Correo', value: r.email || '-' },
                                                    ],
                                                    successMessage: `Diagnóstico financiero de "${formatPersonName(r.nombre, r.email)}" eliminado en Supabase.`,
                                                    onDeleted: () => setFinanzasResults((prev) => prev.filter((item) => (r.id ? item.id !== r.id : item.email !== r.email))),
                                                })}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <h4 className="mobile-card-name">{formatPersonName(r.nombre, 'N/A')}</h4>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email}</span></div>
                                            {r.celular && <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.celular}</span></div>}
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, margin: '10px 0' }}>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: 4 }}>Nivel 1</div>
                                                {renderLevelCell(r.nivel1, r.created_at)}
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: 4 }}>Nivel 2</div>
                                                {renderLevelCell(r.nivel2, null)}
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: 4 }}>Nivel 3</div>
                                                {renderLevelCell(r.nivel3, null)}
                                            </div>
                                        </div>
                                        {r.informe_asesor && (
                                            <div className="mobile-card-actions">
                                                <button
                                                    type="button"
                                                    className="admin-btn-gold-sm"
                                                    style={{ width: '100%', justifyContent: 'center', height: '38px' }}
                                                    onClick={() => setSelectedFinanzasReport({ nombre: formatPersonName(r.nombre, r.email), email: r.email, text: r.informe_asesor })}
                                                >
                                                    <Eye size={14} /> Ver informe integrado
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Test de Temperamento ── */}
                {activeSection === 'temperamento' && (() => {
                    const normTemp = (val) => String(val || '')
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .trim();

                    const countsByType = {
                        sanguineo: 0,
                        colerico: 0,
                        melancolico: 0,
                        flematico: 0,
                    };
                    temperamentoResults.forEach((r) => {
                        const k = normTemp(r.temperamento);
                        if (countsByType[k] !== undefined) countsByType[k]++;
                    });

                    const qTemp = filterTemperamentoSearch.trim().toLowerCase();
                    const filteredTemp = temperamentoResults.filter((r) => {
                        if (filterTemperamentoType !== 'all' && normTemp(r.temperamento) !== filterTemperamentoType) {
                            return false;
                        }
                        if (!qTemp) return true;
                        const haystack = `${r.full_name || ''} ${r.email || ''} ${r.phone || ''} ${r.temperamento || ''}`.toLowerCase();
                        return haystack.includes(qTemp);
                    });

                    const getTempBadgeClass = (val) => {
                        const k = normTemp(val);
                        if (k === 'sanguineo') return 'temp-sanguineo';
                        if (k === 'colerico') return 'temp-colerico';
                        if (k === 'melancolico') return 'temp-melancolico';
                        if (k === 'flematico') return 'temp-flematico';
                        return '';
                    };

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <div>
                                <h2><Sparkles size={20} /> Resultados · Test de Temperamento</h2>
                                <p className="admin-section-subtitle">Perfil natural de temperamento y distribución de respuestas</p>
                            </div>
                            <div className="header-actions-group">
                                <button
                                    type="button"
                                    onClick={() => handleDownloadTemperamentoExcel(filteredTemp)}
                                    className="admin-btn-gold-sm"
                                    style={{ height: '38px' }}
                                    disabled={filteredTemp.length === 0}
                                >
                                    <Download size={16} /> Excel
                                </button>
                                <button
                                    type="button"
                                    onClick={fetchTemperamentoResults}
                                    className="btn-refresh-boxed"
                                    disabled={loadingTemperamento}
                                    title="Actualizar"
                                >
                                    <RefreshCw size={16} className={loadingTemperamento ? 'spinning' : ''} />
                                </button>
                                <span className="registros-badge">{filteredTemp.length} registros</span>
                            </div>
                        </div>

                        <div className="admin-toolbar" style={{ flexWrap: 'wrap', gap: '10px' }}>
                            <div className="admin-search-box" style={{ flex: '1 1 260px' }}>
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar por nombre, correo o teléfono..."
                                    value={filterTemperamentoSearch}
                                    onChange={(e) => setFilterTemperamentoSearch(e.target.value)}
                                />
                                {filterTemperamentoSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterTemperamentoSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                            <div className="admin-filter-pills" role="group" aria-label="Filtrar por temperamento">
                                {[
                                    { id: 'all', label: `Todos (${temperamentoResults.length})` },
                                    { id: 'sanguineo', label: `Sanguíneo (${countsByType.sanguineo})` },
                                    { id: 'colerico', label: `Colérico (${countsByType.colerico})` },
                                    { id: 'melancolico', label: `Melancólico (${countsByType.melancolico})` },
                                    { id: 'flematico', label: `Flemático (${countsByType.flematico})` },
                                ].map((pill) => (
                                    <button
                                        key={pill.id}
                                        type="button"
                                        className={`admin-filter-pill ${filterTemperamentoType === pill.id ? 'active' : ''}`}
                                        onClick={() => setFilterTemperamentoType(pill.id)}
                                    >
                                        {pill.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view admin-table-fullheight">
                            <table className="codes-table">
                                <thead>
                                    <tr>
                                        <th className="admin-num-col">#</th>
                                        <th>Participante</th>
                                        <th>Teléfono</th>
                                        <th style={{ textAlign: 'center' }}>Temperamento</th>
                                        <th style={{ textAlign: 'center' }}>Distribución</th>
                                        <th>Fecha</th>
                                        <th style={{ textAlign: 'center', width: '58px' }}>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingTemperamento ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>Cargando resultados de temperamento...</td></tr>
                                    ) : filteredTemp.length === 0 ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>No se han encontrado resultados.</td></tr>
                                    ) : (
                                        filteredTemp.map((r, index) => {
                                            const waHref = buildWhatsAppHref(r.phone);
                                            const dist = computeTemperamentoCounts(r.user_answers);
                                            const created = r.created_at ? new Date(r.created_at) : null;
                                            return (
                                            <tr key={r.id}>
                                                <td className="admin-num-col">#{filteredTemp.length - index}</td>
                                                <td>
                                                    <div className="admin-person-cell">
                                                        <span className="admin-person-name">{formatPersonName(r.full_name, 'Sin nombre')}</span>
                                                        <div className="admin-email-cell">
                                                            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{r.email || '-'}</span>
                                                            {r.email && (
                                                                <button
                                                                    type="button"
                                                                    className="admin-copy-inline"
                                                                    title="Copiar correo"
                                                                    onClick={() => {
                                                                        navigator.clipboard.writeText(r.email);
                                                                        setCopySuccess(`temp-${r.id}`);
                                                                        setTimeout(() => setCopySuccess(''), 1800);
                                                                    }}
                                                                >
                                                                    {copySuccess === `temp-${r.id}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    {waHref ? (
                                                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Abrir WhatsApp">
                                                            <Phone size={13} /> {r.phone}
                                                        </a>
                                                    ) : (r.phone || '-')}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <span className={`admin-temp-badge ${getTempBadgeClass(r.temperamento)}`}>
                                                        {r.temperamento || 'Sin dato'}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <div className="admin-temp-dist-wrap">
                                                        <span className="admin-temp-dist" title="Sanguíneo · Flemático · Colérico · Melancólico">
                                                            S:{dist.S} · F:{dist.F} · C:{dist.C} · M:{dist.M}
                                                        </span>
                                                        {dist.hadTieBreaker && (
                                                            <span className="admin-temp-tie" title="Incluyó pregunta 10 de desempate">Desempate</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#334155' }}>
                                                    {created ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                                                            <span>{created.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                                            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                                                {created.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        </div>
                                                    ) : '-'}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        title="Eliminar registro en Supabase"
                                                        aria-label={`Eliminar resultado de temperamento de ${r.full_name || r.email}`}
                                                        onClick={() => setDeleteTarget({
                                                            table: 'temperamento_results',
                                                            matchCol: 'id',
                                                            matchVal: r.id,
                                                            title: 'Eliminar resultado de temperamento',
                                                            details: [
                                                                { label: 'Nombre', value: formatPersonName(r.full_name, 'Sin nombre') },
                                                                { label: 'Correo', value: r.email || '-' },
                                                                { label: 'Temperamento', value: r.temperamento || '-' },
                                                            ],
                                                            successMessage: `Resultado de temperamento de "${formatPersonName(r.full_name, r.email)}" eliminado en Supabase.`,
                                                            onDeleted: () => setTemperamentoResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                        })}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="mobile-cards-list">
                            {loadingTemperamento ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando resultados...</div>
                            ) : filteredTemp.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No se han encontrado resultados.</div>
                            ) : (
                                filteredTemp.map((r) => {
                                    const dist = computeTemperamentoCounts(r.user_answers);
                                    const waHref = buildWhatsAppHref(r.phone);
                                    return (
                                    <div className="mobile-card" key={r.id}>
                                        <div className="mobile-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span className={`admin-temp-badge ${getTempBadgeClass(r.temperamento)}`}>
                                                {r.temperamento || 'Sin dato'}
                                            </span>
                                            <button
                                                type="button"
                                                className="admin-btn-delete-icon"
                                                title="Eliminar registro en Supabase"
                                                aria-label={`Eliminar resultado de temperamento de ${r.full_name || r.email}`}
                                                onClick={() => setDeleteTarget({
                                                    table: 'temperamento_results',
                                                    matchCol: 'id',
                                                    matchVal: r.id,
                                                    title: 'Eliminar resultado de temperamento',
                                                    details: [
                                                        { label: 'Nombre', value: formatPersonName(r.full_name, 'Sin nombre') },
                                                        { label: 'Correo', value: r.email || '-' },
                                                        { label: 'Temperamento', value: r.temperamento || '-' },
                                                    ],
                                                    successMessage: `Resultado de temperamento de "${formatPersonName(r.full_name, r.email)}" eliminado en Supabase.`,
                                                    onDeleted: () => setTemperamentoResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                })}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                        <div style={{ fontWeight: 700, color: '#002d44', marginTop: '8px' }}>
                                            {formatPersonName(r.full_name, 'Sin nombre')}
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '6px' }}>{r.email || '-'}</div>
                                        {waHref ? (
                                            <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" style={{ marginBottom: '8px', display: 'inline-flex' }}>
                                                <Phone size={13} /> {r.phone}
                                            </a>
                                        ) : r.phone ? (
                                            <div style={{ fontSize: '0.8rem', color: '#334155', marginBottom: '8px' }}>{r.phone}</div>
                                        ) : null}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                                            <div className="admin-temp-dist-wrap">
                                                <span className="admin-temp-dist">S:{dist.S} · F:{dist.F} · C:{dist.C} · M:{dist.M}</span>
                                                {dist.hadTieBreaker && <span className="admin-temp-tie">Desempate</span>}
                                            </div>
                                            <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                                                {r.created_at ? new Date(r.created_at).toLocaleDateString('es-CO') : '-'}
                                            </span>
                                        </div>
                                    </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Códigos de acceso ── */}
                {activeSection === 'codigos' && (() => {
                    const getCodeStatus = (item) => {
                        const isDeactivated = item.expires_at && item.expires_at.startsWith('2020-01-01');
                        const isExpired = item.expires_at && new Date(item.expires_at) < new Date() && !isDeactivated;
                        if (isDeactivated) return { status: 'expired', label: 'Inactivo', badgeClass: 'expired', isDeactivated, isExpired: true };
                        if (!item.is_multi_use && item.is_used) return { status: 'used', label: 'Usado', badgeClass: 'neutral', isDeactivated: false, isExpired };
                        if (isExpired) return { status: 'expired', label: 'Expirado', badgeClass: 'expired', isDeactivated: false, isExpired: true };
                        return { status: 'available', label: 'Disponible', badgeClass: 'approved', isDeactivated: false, isExpired: false };
                    };

                    const formatProgramLabel = (prog) => {
                        if (!prog) return null;
                        if (prog === 'Genuinos') return { label: 'Eneagrama', cls: 'eneagrama' };
                        if (prog === 'Fascinantes') return { label: '6 Dominios', cls: 'dominios' };
                        return { label: prog, cls: '' };
                    };

                    const enrichedCodes = codes.map((item) => ({
                        item,
                        meta: getCodeStatus(item),
                        progInfo: formatProgramLabel(item.used_in_program),
                        usages: allCodeUsages.filter((u) => u.code === item.code),
                    }));

                    const availableCount = enrichedCodes.filter((c) => c.meta.status === 'available').length;
                    const usedCount = enrichedCodes.filter((c) => c.meta.status === 'used').length;
                    const expiredCount = enrichedCodes.filter((c) => c.meta.status === 'expired').length;

                    const qCode = filterCodesSearch.trim().toLowerCase();
                    const filteredCodes = enrichedCodes.filter(({ item, meta, progInfo }) => {
                        if (filterCodesStatus && meta.status !== filterCodesStatus) return false;
                        if (!qCode) return true;
                        return `${item.code || ''} ${item.used_by || ''} ${item.used_in_program || ''} ${progInfo?.label || ''}`.toLowerCase().includes(qCode);
                    });

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <h2><Key size={20} /> Códigos de acceso · Eneagrama y 6 Dominios</h2>
                            <div className="header-actions-group">
                                <span className="registros-badge">
                                    {qCode || filterCodesStatus ? `${filteredCodes.length} / ${codes.length}` : `${codes.length}`} códigos
                                </span>
                                <button onClick={fetchCodes} className="btn-refresh-boxed" disabled={loading} title="Actualizar">
                                    <RefreshCw size={16} className={loading ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="admin-code-gen-bar">
                            <div className="admin-code-gen-controls">
                                <div className="admin-segmented-toggle" role="group" aria-label="Tipo de código">
                                    <button
                                        type="button"
                                        className={`admin-segmented-btn ${!isMultiUse ? 'active' : ''}`}
                                        onClick={() => setIsMultiUse(false)}
                                    >
                                        Uso único
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-segmented-btn ${isMultiUse ? 'active' : ''}`}
                                        onClick={() => setIsMultiUse(true)}
                                    >
                                        Multiuso (evento)
                                    </button>
                                </div>

                                <label className="admin-code-gen-expiry">
                                    <span>Caducidad (opcional):</span>
                                    <input
                                        type="datetime-local"
                                        value={expirationDate}
                                        onChange={(e) => setExpirationDate(e.target.value)}
                                        className="admin-code-date-input"
                                    />
                                </label>
                            </div>

                            <button
                                type="button"
                                onClick={handleGenerateCode}
                                disabled={generating}
                                className="admin-btn-gold-sm admin-code-gen-submit"
                                style={{ height: '38px', padding: '0 16px' }}
                            >
                                <Plus size={16} />
                                {generating ? 'Generando...' : 'Nuevo código'}
                            </button>
                        </div>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar código, correo o programa..."
                                    value={filterCodesSearch}
                                    onChange={(e) => setFilterCodesSearch(e.target.value)}
                                />
                                {filterCodesSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterCodesSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                            <div className="admin-filter-pills" role="group" aria-label="Filtrar por estado">
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCodesStatus === '' ? 'active' : ''}`}
                                    onClick={() => setFilterCodesStatus('')}
                                >
                                    Todos ({codes.length})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCodesStatus === 'available' ? 'active' : ''}`}
                                    onClick={() => setFilterCodesStatus('available')}
                                >
                                    Disponibles ({availableCount})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCodesStatus === 'used' ? 'active' : ''}`}
                                    onClick={() => setFilterCodesStatus('used')}
                                >
                                    Usados ({usedCount})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCodesStatus === 'expired' ? 'active' : ''}`}
                                    onClick={() => setFilterCodesStatus('expired')}
                                >
                                    Expirados ({expiredCount})
                                </button>
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view admin-table-codes-fullheight">
                            <table className="codes-table admin-table-codes">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Tipo</th>
                                        <th>Programa</th>
                                        <th>Estado</th>
                                        <th>Uso / Correo</th>
                                        <th>Fecha uso</th>
                                        <th style={{ textAlign: 'center' }}>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCodes.length === 0 ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                                            {loading ? 'Cargando...' : 'No hay códigos que coincidan.'}
                                        </td></tr>
                                    ) : (
                                        filteredCodes.slice(0, qCode || filterCodesStatus ? 100 : 50).map(({ item, meta, progInfo, usages }) => {
                                            const usedDate = item.used_at ? new Date(item.used_at) : null;
                                            return (
                                                <tr key={item.code}>
                                                    <td>
                                                        <div className="admin-code-inline">
                                                            <span>{item.code}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(item.code);
                                                                    setCopySuccess(item.code);
                                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                                }}
                                                                className="admin-copy-inline"
                                                                title="Copiar código"
                                                                aria-label={`Copiar código ${item.code}`}
                                                            >
                                                                {copySuccess === item.code ? <CheckCircle2 size={14} color="#10b981" /> : <Copy size={14} />}
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className={`admin-type-pill ${item.is_multi_use ? 'multi' : 'single'}`}>
                                                            {item.is_multi_use ? 'Multiuso' : 'Único'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {progInfo ? (
                                                            <span className={`admin-program-tag ${progInfo.cls}`}>{progInfo.label}</span>
                                                        ) : (
                                                            <span style={{ color: '#94a3b8' }}>-</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="admin-status-stack">
                                                            <span className={`admin-status-dot-badge ${meta.badgeClass}`}>
                                                                <span className="dot" aria-hidden="true" />
                                                                {meta.label}
                                                            </span>
                                                            {item.expires_at && !meta.isDeactivated && (
                                                                <span className={`admin-status-exp ${meta.isExpired ? 'expired' : ''}`}>
                                                                    Exp: {new Date(item.expires_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {item.is_multi_use ? (
                                                            usages.length > 0 ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedCodeForUsages(item)}
                                                                    className="admin-usages-btn"
                                                                >
                                                                    <User size={13} />
                                                                    {usages.length} {usages.length === 1 ? 'persona' : 'personas'}
                                                                </button>
                                                            ) : (
                                                                <span className="admin-usages-empty">Sin usos</span>
                                                            )
                                                        ) : item.used_by ? (
                                                            <div className="admin-email-cell">
                                                                <span>{item.used_by}</span>
                                                                <button
                                                                    type="button"
                                                                    className="admin-copy-inline"
                                                                    title="Copiar correo"
                                                                    onClick={() => {
                                                                        navigator.clipboard.writeText(item.used_by);
                                                                        setCopySuccess(`code-mail-${item.code}`);
                                                                        setTimeout(() => setCopySuccess(''), 1800);
                                                                    }}
                                                                >
                                                                    {copySuccess === `code-mail-${item.code}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span style={{ color: '#94a3b8' }}>-</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {usedDate ? (
                                                            <div className="admin-date-stack">
                                                                <span>{usedDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                                <span>{usedDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                                                            </div>
                                                        ) : (
                                                            <span style={{ color: '#94a3b8' }}>-</span>
                                                        )}
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <div className="admin-row-actions">
                                                            {item.is_multi_use && (!item.expires_at || meta.isDeactivated) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleMultiUseCode(item.code, !item.expires_at)}
                                                                    className="btn-action-admin"
                                                                    title={!item.expires_at ? 'Desactivar código' : 'Activar código'}
                                                                    style={{
                                                                        color: !item.expires_at ? '#ef4444' : '#10b981',
                                                                        background: !item.expires_at ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                                                        padding: '6px',
                                                                        borderRadius: '50%',
                                                                        border: 'none',
                                                                        cursor: 'pointer',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        transition: 'all 0.2s'
                                                                    }}
                                                                >
                                                                    {!item.expires_at ? <EyeOff size={16} /> : <Eye size={16} />}
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                className="admin-btn-delete-icon"
                                                                title="Eliminar código en Supabase"
                                                                aria-label={`Eliminar código ${item.code}`}
                                                                onClick={() => setDeleteTarget({
                                                                    table: 'access_codes',
                                                                    matchCol: 'code',
                                                                    matchVal: item.code,
                                                                    secondaryDeletes: [{ table: 'access_code_usages', matchCol: 'code', matchVal: item.code }],
                                                                    title: 'Eliminar código de acceso',
                                                                    details: [
                                                                        { label: 'Código', value: item.code },
                                                                        { label: 'Tipo', value: item.is_multi_use ? 'Multiuso' : 'Único' },
                                                                        { label: 'Usos registrados', value: String(usages.length) },
                                                                    ],
                                                                    warning: usages.length > 0 ? `También se eliminarán ${usages.length} registro(s) del historial de usos.` : undefined,
                                                                    successMessage: `Código "${item.code}" eliminado en Supabase.`,
                                                                    onDeleted: () => {
                                                                        setCodes((prev) => prev.filter((c) => c.code !== item.code));
                                                                        setAllCodeUsages((prev) => prev.filter((u) => u.code !== item.code));
                                                                    },
                                                                })}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mobile-cards-list">
                            {filteredCodes.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                    {loading ? 'Cargando...' : 'No hay códigos que coincidan.'}
                                </div>
                            ) : (
                                filteredCodes.slice(0, 50).map(({ item, meta, progInfo, usages }) => (
                                    <div className="mobile-card" key={item.code}>
                                        <div className="mobile-card-header">
                                            <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{item.code}</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(item.code);
                                                    setCopySuccess(item.code);
                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                }}
                                                className="btn-action-admin"
                                                title="Copiar código"
                                                style={{ color: copySuccess === item.code ? '#10b981' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                            >
                                                {copySuccess === item.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                            </button>
                                        </div>

                                        <div className="mobile-card-details-row">
                                            <span className={`admin-type-pill ${item.is_multi_use ? 'multi' : 'single'}`}>
                                                {item.is_multi_use ? 'Multiuso' : 'Único'}
                                            </span>
                                            <span className={`admin-status-dot-badge ${meta.badgeClass}`}>
                                                <span className="dot" aria-hidden="true" />
                                                {meta.label}
                                            </span>
                                        </div>

                                        <div className="mobile-card-details-row">
                                            {progInfo ? (
                                                <span className={`admin-program-tag ${progInfo.cls}`}>{progInfo.label}</span>
                                            ) : (
                                                <div className="mobile-card-detail-item"><Tag size={14} /> <span>Sin programa</span></div>
                                            )}
                                        </div>

                                        <div className="mobile-card-details-row">
                                            {item.is_multi_use ? (
                                                usages.length > 0 ? (
                                                    <button type="button" onClick={() => setSelectedCodeForUsages(item)} className="admin-usages-btn">
                                                        <User size={13} /> {usages.length} {usages.length === 1 ? 'persona' : 'personas'}
                                                    </button>
                                                ) : (
                                                    <span className="admin-usages-empty">Sin usos</span>
                                                )
                                            ) : (
                                                <div className="mobile-card-detail-item"><Mail size={14} /> <span>{item.used_by || 'Sin uso'}</span></div>
                                            )}
                                        </div>

                                        {item.used_at && (
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Calendar size={14} /> <span>Usado: {new Date(item.used_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                            </div>
                                        )}

                                        <div className="mobile-card-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                            {item.is_multi_use && (!item.expires_at || meta.isDeactivated) ? (
                                                <button type="button" onClick={() => handleToggleMultiUseCode(item.code, !item.expires_at)} className="btn-action-admin" style={{ color: !item.expires_at ? '#ef4444' : '#10b981', border: 'none', background: 'transparent', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                    {!item.expires_at ? <EyeOff size={18} /> : <Eye size={18} />} <span style={{ fontSize: '0.8rem', fontWeight: '500' }}>{!item.expires_at ? 'Desactivar' : 'Activar'}</span>
                                                </button>
                                            ) : <span />}
                                            <button
                                                type="button"
                                                className="admin-btn-delete-icon"
                                                title="Eliminar código en Supabase"
                                                aria-label={`Eliminar código ${item.code}`}
                                                onClick={() => setDeleteTarget({
                                                    table: 'access_codes',
                                                    matchCol: 'code',
                                                    matchVal: item.code,
                                                    secondaryDeletes: [{ table: 'access_code_usages', matchCol: 'code', matchVal: item.code }],
                                                    title: 'Eliminar código de acceso',
                                                    details: [
                                                        { label: 'Código', value: item.code },
                                                        { label: 'Tipo', value: item.is_multi_use ? 'Multiuso' : 'Único' },
                                                        { label: 'Usos registrados', value: String(usages.length) },
                                                    ],
                                                    warning: usages.length > 0 ? `También se eliminarán ${usages.length} registro(s) del historial de usos.` : undefined,
                                                    successMessage: `Código "${item.code}" eliminado en Supabase.`,
                                                    onDeleted: () => {
                                                        setCodes((prev) => prev.filter((c) => c.code !== item.code));
                                                        setAllCodeUsages((prev) => prev.filter((u) => u.code !== item.code));
                                                    },
                                                })}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Cupones de descuento ── */}
                {activeSection === 'cupones' && (() => {
                    const activeCouponsCount = coupons.filter((c) => c.is_active).length;
                    const inactiveCouponsCount = coupons.length - activeCouponsCount;
                    const qCup = filterCouponsSearch.trim().toLowerCase();
                    const filteredCoupons = coupons.filter((c) => {
                        if (filterCouponsStatus === 'active' && !c.is_active) return false;
                        if (filterCouponsStatus === 'inactive' && c.is_active) return false;
                        if (!qCup) return true;
                        return `${c.code || ''} ${c.discount_percentage ?? ''}`.toLowerCase().includes(qCup);
                    });

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <h2><Ticket size={20} /> Cupones de descuento · Eneagrama</h2>
                            <div className="header-actions-group">
                                <span className="registros-badge">
                                    {qCup || filterCouponsStatus ? `${filteredCoupons.length} / ${coupons.length}` : `${coupons.length}`} cupones
                                </span>
                                <button onClick={fetchCoupons} className="btn-refresh-boxed" disabled={loadingCoupons} title="Actualizar">
                                    <RefreshCw size={16} className={loadingCoupons ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleCreateCoupon} className="admin-code-gen-bar">
                            <div className="admin-code-gen-controls">
                                <label className="admin-inline-field">
                                    <span>Código:</span>
                                    <span className="admin-inline-input-wrap">
                                        <input
                                            type="text"
                                            value={newCouponCode}
                                            onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                                            placeholder="PROMO20"
                                            className="admin-inline-input is-code"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setNewCouponCode(generateRandomCoupon())}
                                            title="Generar otro código"
                                            className="admin-inline-regen"
                                        >
                                            <RefreshCw size={13} />
                                        </button>
                                    </span>
                                </label>
                                <label className="admin-inline-field">
                                    <span>% Desc.:</span>
                                    <input
                                        type="number"
                                        value={newCouponDiscount}
                                        onChange={(e) => setNewCouponDiscount(e.target.value)}
                                        placeholder="20"
                                        className="admin-inline-input is-pct"
                                        min="1"
                                        max="100"
                                        required
                                    />
                                </label>
                            </div>
                            <button
                                type="submit"
                                disabled={generatingCoupon}
                                className="admin-btn-gold-sm admin-code-gen-submit"
                                style={{ height: '38px', padding: '0 16px' }}
                            >
                                <Plus size={16} />
                                {generatingCoupon ? 'Creando...' : 'Nuevo cupón'}
                            </button>
                        </form>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar cupón o porcentaje..."
                                    value={filterCouponsSearch}
                                    onChange={(e) => setFilterCouponsSearch(e.target.value)}
                                />
                                {filterCouponsSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterCouponsSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                            <div className="admin-filter-pills" role="group" aria-label="Filtrar por estado">
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCouponsStatus === '' ? 'active' : ''}`}
                                    onClick={() => setFilterCouponsStatus('')}
                                >
                                    Todos ({coupons.length})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCouponsStatus === 'active' ? 'active' : ''}`}
                                    onClick={() => setFilterCouponsStatus('active')}
                                >
                                    Activos ({activeCouponsCount})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterCouponsStatus === 'inactive' ? 'active' : ''}`}
                                    onClick={() => setFilterCouponsStatus('inactive')}
                                >
                                    Inactivos ({inactiveCouponsCount})
                                </button>
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view admin-table-codes-fullheight">
                            <table className="codes-table admin-table-codes">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th style={{ textAlign: 'center' }}>Descuento</th>
                                        <th>Estado</th>
                                        <th style={{ textAlign: 'center' }}>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCoupons.length === 0 ? (
                                        <tr><td colSpan="4" style={{ textAlign: 'center', padding: '24px' }}>
                                            {loadingCoupons ? 'Cargando...' : 'No hay cupones que coincidan.'}
                                        </td></tr>
                                    ) : (
                                        filteredCoupons.map((c) => (
                                            <tr key={c.id}>
                                                <td>
                                                    <div className="admin-code-inline">
                                                        <span>{c.code}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(c.code);
                                                                setCopySuccess(c.code);
                                                                setTimeout(() => setCopySuccess(''), 1800);
                                                            }}
                                                            className="admin-copy-inline"
                                                            title="Copiar cupón"
                                                            aria-label={`Copiar cupón ${c.code}`}
                                                        >
                                                            {copySuccess === c.code ? <CheckCircle2 size={14} color="#10b981" /> : <Copy size={14} />}
                                                        </button>
                                                    </div>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <span className="admin-discount-val">{c.discount_percentage}%</span>
                                                </td>
                                                <td>
                                                    <span className={`admin-status-dot-badge ${c.is_active ? 'approved' : 'expired'}`}>
                                                        <span className="dot" aria-hidden="true" />
                                                        {c.is_active ? 'Activo' : 'Inactivo'}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <div className="admin-row-actions">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleCoupon(c.id, c.is_active)}
                                                            className="btn-action-admin refresh"
                                                            title={c.is_active ? 'Desactivar' : 'Activar'}
                                                        >
                                                            <RefreshCw size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget({
                                                                table: 'coupons',
                                                                matchCol: 'id',
                                                                matchVal: c.id,
                                                                title: 'Eliminar cupón de descuento',
                                                                details: [
                                                                    { label: 'Código', value: c.code },
                                                                    { label: 'Descuento', value: `${c.discount_percentage}%` },
                                                                ],
                                                                successMessage: `Cupón "${c.code}" eliminado en Supabase.`,
                                                                onDeleted: () => setCoupons((prev) => prev.filter((item) => item.id !== c.id)),
                                                            })}
                                                            className="admin-btn-delete-icon"
                                                            title="Eliminar cupón en Supabase"
                                                            aria-label={`Eliminar cupón ${c.code}`}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mobile-cards-list">
                            {filteredCoupons.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>
                                    {loadingCoupons ? 'Cargando...' : 'No hay cupones que coincidan.'}
                                </div>
                            ) : (
                                filteredCoupons.map((c) => (
                                    <div className="mobile-card" key={c.id}>
                                        <div className="mobile-card-header">
                                            <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{c.code}</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(c.code);
                                                    setCopySuccess(c.code);
                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                }}
                                                className="btn-action-admin"
                                                title="Copiar cupón"
                                                style={{ color: copySuccess === c.code ? '#10b981' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                            >
                                                {copySuccess === c.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                            </button>
                                        </div>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Tag size={14} /> <span>{c.discount_percentage}% Descuento</span></div>
                                            <span className={`admin-status-dot-badge ${c.is_active ? 'approved' : 'expired'}`}>
                                                <span className="dot" aria-hidden="true" />
                                                {c.is_active ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </div>
                                        <div className="mobile-card-actions" style={{ justifyContent: 'space-between', padding: '10px', background: '#f8fafc', borderRadius: '8px', marginTop: '10px' }}>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleCoupon(c.id, c.is_active)}
                                                className="btn-action-admin refresh"
                                                title={c.is_active ? 'Desactivar' : 'Activar'}
                                                style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none' }}
                                            >
                                                <RefreshCw size={14} /> <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>{c.is_active ? 'Desactivar' : 'Activar'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget({
                                                    table: 'coupons',
                                                    matchCol: 'id',
                                                    matchVal: c.id,
                                                    title: 'Eliminar cupón de descuento',
                                                    details: [
                                                        { label: 'Código', value: c.code },
                                                        { label: 'Descuento', value: `${c.discount_percentage}%` },
                                                    ],
                                                    successMessage: `Cupón "${c.code}" eliminado en Supabase.`,
                                                    onDeleted: () => setCoupons((prev) => prev.filter((item) => item.id !== c.id)),
                                                })}
                                                className="admin-btn-delete-icon"
                                                title="Eliminar cupón en Supabase"
                                                aria-label={`Eliminar cupón ${c.code}`}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Afiliados ── */}
                {activeSection === 'afiliados' && (() => {
                    const activeAffCount = affiliates.filter((a) => a.is_active).length;
                    const inactiveAffCount = affiliates.length - activeAffCount;
                    const qAff = filterAffiliatesSearch.trim().toLowerCase();
                    const filteredAffiliates = affiliates.filter((a) => {
                        if (filterAffiliatesStatus === 'active' && !a.is_active) return false;
                        if (filterAffiliatesStatus === 'inactive' && a.is_active) return false;
                        if (!qAff) return true;
                        return `${a.code || ''} ${a.commercial_name || ''} ${a.discount_percentage ?? ''}`.toLowerCase().includes(qAff);
                    });

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header responses-header-flex">
                            <h2><UserPlus size={20} /> Afiliados y comerciales · Eneagrama</h2>
                            <div className="header-actions-group">
                                <span className="registros-badge">
                                    {qAff || filterAffiliatesStatus ? `${filteredAffiliates.length} / ${affiliates.length}` : `${affiliates.length}`} afiliados
                                </span>
                                <button onClick={fetchAffiliates} className="btn-refresh-boxed" disabled={loadingAffiliates} title="Actualizar">
                                    <RefreshCw size={16} className={loadingAffiliates ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleCreateAffiliate} className="admin-code-gen-bar">
                            <div className="admin-code-gen-controls">
                                <label className="admin-inline-field">
                                    <span>Código:</span>
                                    <span className="admin-inline-input-wrap">
                                        <input
                                            type="text"
                                            value={newAffiliateCode}
                                            onChange={(e) => setNewAffiliateCode(e.target.value.toUpperCase())}
                                            placeholder="COMERCIAL01"
                                            className="admin-inline-input is-code"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setNewAffiliateCode(generateRandomCoupon())}
                                            title="Generar otro código"
                                            className="admin-inline-regen"
                                        >
                                            <RefreshCw size={13} />
                                        </button>
                                    </span>
                                </label>
                                <label className="admin-inline-field">
                                    <span>Comercial:</span>
                                    <input
                                        type="text"
                                        value={newAffiliateName}
                                        onChange={(e) => setNewAffiliateName(e.target.value)}
                                        placeholder="Nombre de la persona"
                                        className="admin-inline-input is-name"
                                        required
                                    />
                                </label>
                                <label className="admin-inline-field">
                                    <span>% Desc.:</span>
                                    <input
                                        type="number"
                                        value={newAffiliateDiscount}
                                        onChange={(e) => setNewAffiliateDiscount(e.target.value)}
                                        placeholder="20"
                                        className="admin-inline-input is-pct"
                                        min="1"
                                        max="100"
                                        required
                                    />
                                </label>
                            </div>
                            <button
                                type="submit"
                                disabled={generatingAffiliate}
                                className="admin-btn-gold-sm admin-code-gen-submit"
                                style={{ height: '38px', padding: '0 16px' }}
                            >
                                <Plus size={16} />
                                {generatingAffiliate ? 'Creando...' : 'Crear afiliado'}
                            </button>
                        </form>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar código o comercial..."
                                    value={filterAffiliatesSearch}
                                    onChange={(e) => setFilterAffiliatesSearch(e.target.value)}
                                />
                                {filterAffiliatesSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterAffiliatesSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                            <div className="admin-filter-pills" role="group" aria-label="Filtrar por estado">
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterAffiliatesStatus === '' ? 'active' : ''}`}
                                    onClick={() => setFilterAffiliatesStatus('')}
                                >
                                    Todos ({affiliates.length})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterAffiliatesStatus === 'active' ? 'active' : ''}`}
                                    onClick={() => setFilterAffiliatesStatus('active')}
                                >
                                    Activos ({activeAffCount})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filterAffiliatesStatus === 'inactive' ? 'active' : ''}`}
                                    onClick={() => setFilterAffiliatesStatus('inactive')}
                                >
                                    Inactivos ({inactiveAffCount})
                                </button>
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view admin-table-codes-fullheight">
                            <table className="codes-table admin-table-codes">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Comercial</th>
                                        <th style={{ textAlign: 'center' }}>Descuento</th>
                                        <th>Estado</th>
                                        <th style={{ textAlign: 'center' }}>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredAffiliates.length === 0 ? (
                                        <tr><td colSpan="5" style={{ textAlign: 'center', padding: '24px' }}>
                                            {loadingAffiliates ? 'Cargando...' : 'No hay afiliados que coincidan.'}
                                        </td></tr>
                                    ) : (
                                        filteredAffiliates.map((a) => (
                                            <tr key={a.id}>
                                                <td>
                                                    <div className="admin-code-inline">
                                                        <span>{a.code}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(a.code);
                                                                setCopySuccess(a.code);
                                                                setTimeout(() => setCopySuccess(''), 1800);
                                                            }}
                                                            className="admin-copy-inline"
                                                            title="Copiar código"
                                                            aria-label={`Copiar código ${a.code}`}
                                                        >
                                                            {copySuccess === a.code ? <CheckCircle2 size={14} color="#10b981" /> : <Copy size={14} />}
                                                        </button>
                                                    </div>
                                                </td>
                                                <td><span className="admin-person-name">{formatPersonName(a.commercial_name, '-')}</span></td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <span className="admin-discount-val">{a.discount_percentage}%</span>
                                                </td>
                                                <td>
                                                    <span className={`admin-status-dot-badge ${a.is_active ? 'approved' : 'expired'}`}>
                                                        <span className="dot" aria-hidden="true" />
                                                        {a.is_active ? 'Activo' : 'Inactivo'}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <div className="admin-row-actions">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleAffiliate(a.id, a.is_active)}
                                                            className="btn-action-admin refresh"
                                                            title={a.is_active ? 'Desactivar' : 'Activar'}
                                                        >
                                                            <RefreshCw size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget({
                                                                table: 'affiliate_codes',
                                                                matchCol: 'id',
                                                                matchVal: a.id,
                                                                title: 'Eliminar código de afiliado',
                                                                details: [
                                                                    { label: 'Código', value: a.code },
                                                                    { label: 'Comercial', value: formatPersonName(a.commercial_name, '-') },
                                                                    { label: 'Descuento', value: `${a.discount_percentage}%` },
                                                                ],
                                                                successMessage: `Afiliado "${a.code}" eliminado en Supabase.`,
                                                                onDeleted: () => setAffiliates((prev) => prev.filter((item) => item.id !== a.id)),
                                                            })}
                                                            className="admin-btn-delete-icon"
                                                            title="Eliminar afiliado en Supabase"
                                                            aria-label={`Eliminar afiliado ${a.code}`}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mobile-cards-list">
                            {filteredAffiliates.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>
                                    {loadingAffiliates ? 'Cargando...' : 'No hay afiliados que coincidan.'}
                                </div>
                            ) : (
                                filteredAffiliates.map((a) => (
                                    <div className="mobile-card" key={a.id}>
                                        <div className="mobile-card-header">
                                            <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{a.code}</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(a.code);
                                                    setCopySuccess(a.code);
                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                }}
                                                className="btn-action-admin"
                                                title="Copiar código"
                                                style={{ color: copySuccess === a.code ? '#10b981' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                            >
                                                {copySuccess === a.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                            </button>
                                        </div>
                                        <h4 className="mobile-card-name" style={{ marginBottom: '10px' }}>{formatPersonName(a.commercial_name, '-')}</h4>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Tag size={14} /> <span>{a.discount_percentage}% Descuento</span></div>
                                            <span className={`admin-status-dot-badge ${a.is_active ? 'approved' : 'expired'}`}>
                                                <span className="dot" aria-hidden="true" />
                                                {a.is_active ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </div>
                                        <div className="mobile-card-actions" style={{ justifyContent: 'space-between', padding: '10px', background: '#f8fafc', borderRadius: '8px', marginTop: '10px' }}>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleAffiliate(a.id, a.is_active)}
                                                className="btn-action-admin refresh"
                                                title={a.is_active ? 'Desactivar' : 'Activar'}
                                                style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none' }}
                                            >
                                                <RefreshCw size={14} /> <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>{a.is_active ? 'Desactivar' : 'Activar'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget({
                                                    table: 'affiliate_codes',
                                                    matchCol: 'id',
                                                    matchVal: a.id,
                                                    title: 'Eliminar código de afiliado',
                                                    details: [
                                                        { label: 'Código', value: a.code },
                                                        { label: 'Comercial', value: formatPersonName(a.commercial_name, '-') },
                                                        { label: 'Descuento', value: `${a.discount_percentage}%` },
                                                    ],
                                                    successMessage: `Afiliado "${a.code}" eliminado en Supabase.`,
                                                    onDeleted: () => setAffiliates((prev) => prev.filter((item) => item.id !== a.id)),
                                                })}
                                                className="admin-btn-delete-icon"
                                                title="Eliminar afiliado en Supabase"
                                                aria-label={`Eliminar afiliado ${a.code}`}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Plan de Acción ── */}
                {activeSection === 'plan' && (
                    <div className="admin-section-stack">
                        <div className="admin-card admin-plan-card-shell">
                            <div className="admin-plan-head">
                                <div>
                                    <h2><Download size={20} /> Plan de acción · Eneagrama</h2>
                                    <p className="admin-section-subtitle">
                                        Genera, descarga y consulta los PDFs del plan de acción por eneatipo
                                    </p>
                                </div>
                                <span className="registros-badge">9 eneatipos · Cloudflare R2</span>
                            </div>

                            <div className="admin-plan-r2-note">
                                <Info size={15} className="admin-plan-r2-icon" aria-hidden="true" />
                                <span>
                                    Los archivos publicados se sirven desde el bucket <code>enesencia-media</code> en Cloudflare R2 (sin consumo de ancho de banda). Si regeneras algún PDF, súbelo con el mismo nombre exacto para actualizar la descarga del usuario.
                                </span>
                            </div>

                            <div className="admin-plan-grid">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                                    const typeStr = String(num);
                                    const kit = executiveKitData[typeStr] || {};
                                    const roleLabel = formatPersonName(kit.roleName, `Eneatipo ${num}`);
                                    const filename = `Plan-de-Accion-Eneatipo-${num}.pdf`;
                                    const isThisGenerating = isGeneratingPdf && selectedType === typeStr;
                                    const isThisSuccess = pdfSuccess === typeStr;
                                    const isCopied = copiedPlanFile === filename;

                                    return (
                                        <div key={num} className="admin-plan-item">
                                            <div className="admin-plan-item-top">
                                                <div className="admin-plan-item-head">
                                                    <span className="admin-plan-badge">Tipo {num}</span>
                                                    <span className="admin-plan-role">{roleLabel}</span>
                                                </div>
                                                {kit.tagline && (
                                                    <p className="admin-plan-tagline">{kit.tagline}</p>
                                                )}
                                            </div>

                                            <div className="admin-plan-file" title={filename}>
                                                <span className="admin-plan-filename">{filename}</span>
                                                <button
                                                    type="button"
                                                    className={`admin-plan-copy-btn ${isCopied ? 'is-copied' : ''}`}
                                                    onClick={() => {
                                                        try {
                                                            navigator.clipboard?.writeText(filename);
                                                        } catch {
                                                            // ignore clipboard unavailability
                                                        }
                                                        setCopiedPlanFile(filename);
                                                        setTimeout(() => {
                                                            setCopiedPlanFile((prev) => (prev === filename ? '' : prev));
                                                        }, 2000);
                                                    }}
                                                    title={isCopied ? 'Nombre copiado' : 'Copiar nombre de archivo'}
                                                    aria-label={`Copiar ${filename}`}
                                                >
                                                    {isCopied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                                </button>
                                            </div>

                                            <div className="admin-plan-actions">
                                                <button
                                                    type="button"
                                                    className="admin-plan-btn-view"
                                                    onClick={() => window.open(getEnesenciaMediaUrl(`pdfs/${filename}`), '_blank', 'noopener,noreferrer')}
                                                    title="Abrir el PDF publicado actualmente en Cloudflare R2"
                                                >
                                                    <ExternalLink size={14} />
                                                    <span>Ver actual</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`admin-plan-btn-gen ${isThisSuccess ? 'is-success' : ''}`}
                                                    onClick={() => handleDownloadPdf(typeStr)}
                                                    disabled={isGeneratingPdf}
                                                    title={`Regenerar y descargar ${filename}`}
                                                >
                                                    {isThisGenerating ? (
                                                        <RefreshCw size={14} className="spinning" />
                                                    ) : isThisSuccess ? (
                                                        <CheckCircle2 size={14} />
                                                    ) : (
                                                        <Download size={14} />
                                                    )}
                                                    <span>
                                                        {isThisGenerating ? 'Generando...' : isThisSuccess ? '¡Listo!' : 'Generar PDF'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* ── Modo de prueba (local al navegador) ── */}
                        <div className="admin-card admin-plan-test-card">
                            <div className="admin-plan-head">
                                <div>
                                    <h2><Eye size={20} /> Modo de prueba · Resultados</h2>
                                    <p className="admin-section-subtitle">
                                        Controla qué recuadros se muestran en la página de resultados únicamente en <strong>este navegador</strong>.
                                    </p>
                                </div>
                            </div>

                            <div className="admin-plan-toggles-grid">
                                <div className="admin-plan-toggle-item">
                                    <div className="admin-plan-toggle-copy">
                                        <div className="admin-plan-toggle-title-row">
                                            <strong>Plan de Acción</strong>
                                            <span className={`admin-status-dot-badge ${isTestModeActive ? 'approved' : 'neutral'}`}>
                                                <span className="dot" />
                                                {isTestModeActive ? 'Visible' : 'Oculto'}
                                            </span>
                                        </div>
                                        <p>Muestra el bloque de descarga del Plan de Acción en resultados sin requerir pago.</p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isTestModeActive}
                                        aria-label="Mostrar Plan de Acción"
                                        className={`admin-toggle-switch ${isTestModeActive ? 'is-on' : ''}`}
                                        onClick={() => {
                                            if (isTestModeActive) {
                                                localStorage.removeItem('hasPaidForKit');
                                                setIsTestModeActive(false);
                                            } else {
                                                localStorage.setItem('hasPaidForKit', 'true');
                                                setIsTestModeActive(true);
                                            }
                                        }}
                                    >
                                        <span className="admin-toggle-thumb" />
                                    </button>
                                </div>

                                <div className="admin-plan-toggle-item">
                                    <div className="admin-plan-toggle-copy">
                                        <div className="admin-plan-toggle-title-row">
                                            <strong>Programa Avanzado</strong>
                                            <span className={`admin-status-dot-badge ${isProgramTestActive ? 'approved' : 'neutral'}`}>
                                                <span className="dot" />
                                                {isProgramTestActive ? 'Visible' : 'Oculto'}
                                            </span>
                                        </div>
                                        <p>Muestra la invitación al Programa Avanzado en la página de resultados.</p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isProgramTestActive}
                                        aria-label="Mostrar Programa Avanzado"
                                        className={`admin-toggle-switch ${isProgramTestActive ? 'is-on' : ''}`}
                                        onClick={() => {
                                            if (isProgramTestActive) {
                                                localStorage.setItem('hideAdvancedProgram', 'true');
                                                setIsProgramTestActive(false);
                                            } else {
                                                localStorage.removeItem('hideAdvancedProgram');
                                                setIsProgramTestActive(true);
                                            }
                                        }}
                                    >
                                        <span className="admin-toggle-thumb" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── SECTION: Compartir ── */}
                {activeSection === 'compartir' && (() => {
                    const shareLinks = [
                        { id: '/', label: 'Portal principal Enesencia', url: window.location.origin, tag: 'General' },
                        { id: '/test-360', label: 'Test 360 — Competencias de Liderazgo', url: `${window.location.origin}/test-360`, tag: 'Nuevo' },
                        { id: '/liderazgo-test-intro', label: 'Test de Liderazgo (Extraordinarios)', url: `${window.location.origin}/liderazgo-test-intro`, tag: 'Liderazgo' },
                        { id: '/eneagrama', label: 'Eneagrama Personas (Test inicial)', url: `${window.location.origin}/eneagrama`, tag: 'Genuinos' },
                        { id: '/eneagrama-empresas', label: 'Eneagrama Empresas (Corporativo con código)', url: `${window.location.origin}/eneagrama-empresas`, tag: 'Empresas' },
                        { id: '/dominios-landing', label: '6 Dominios — Autodiagnóstico', url: `${window.location.origin}/dominios-landing`, tag: 'Fascinantes' },
                        { id: '/diagnostico-empresarial', label: 'Diagnóstico Empresarial', url: `${window.location.origin}/diagnostico-empresarial`, tag: 'Empresas' },
                        { id: '/diagnostico-financiero', label: 'Diagnóstico Financiero (Inicio)', url: `${window.location.origin}/diagnostico-financiero`, tag: 'Finanzas' },
                        { id: '/diagnostico-financiero/nivel-1', label: 'Diagnóstico Financiero — Nivel 1', url: `${window.location.origin}/diagnostico-financiero/nivel-1`, tag: 'Finanzas' },
                        { id: '/diagnostico-financiero/nivel-2', label: 'Diagnóstico Financiero — Nivel 2', url: `${window.location.origin}/diagnostico-financiero/nivel-2`, tag: 'Finanzas' },
                        { id: '/diagnostico-financiero/nivel-3', label: 'Diagnóstico Financiero — Nivel 3', url: `${window.location.origin}/diagnostico-financiero/nivel-3`, tag: 'Finanzas' },
                        { id: '/test-temperamento-intro', label: 'Test de Temperamento', url: `${window.location.origin}/test-temperamento-intro`, tag: 'Personal' },
                        { id: '/eneagrama-advanced-analysis-result/1', label: 'Ejemplo resultado análisis avanzado (Tipo 1)', url: `${window.location.origin}/eneagrama-advanced-analysis-result/1`, tag: 'Demo' },
                        { id: 'ejemplo-plan-r2', label: 'Ejemplo Plan de Acción PDF (Tipo 1 · Cloudflare R2)', url: getEnesenciaMediaUrl('pdfs/Plan-de-Accion-Eneatipo-1.pdf'), tag: 'PDF' },
                    ];

                    return (
                    <div className="admin-card">
                        <div className="admin-card-header">
                            <div>
                                <h2><Link size={20} /> Enlaces para compartir</h2>
                                <p className="admin-section-subtitle">Todos los enlaces activos y verificados de la plataforma Enesencia</p>
                            </div>
                        </div>
                        <div className="sharing-links-section admin-share-grid">
                            {shareLinks.map((item) => (
                                <div className="share-link-item admin-share-card" key={item.id}>
                                    <div className="admin-share-card-top">
                                        <label>{item.label}</label>
                                        <span className="admin-pill-workshop">{item.tag}</span>
                                    </div>
                                    <div className="link-input-group">
                                        <input readOnly value={item.url} />
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(item.url);
                                                    setCopySuccess(item.id);
                                                    setTimeout(() => setCopySuccess(''), 2000);
                                                }}
                                                className="btn-action-admin"
                                                title="Copiar enlace"
                                                style={{ color: copySuccess === item.id ? '#10b981' : '#002d44' }}
                                            >
                                                {copySuccess === item.id ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => window.open(item.url, '_blank', 'noopener,noreferrer')}
                                                className="btn-action-admin"
                                                title="Abrir en nueva pestaña"
                                                style={{ color: '#002d44' }}
                                            >
                                                <ExternalLink size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Preguntas · Eneagrama (Base y Avanzado) ── */}
                {activeSection === 'preguntas-eneagrama' && (() => {
                    const isAdvancedTab = questionsTab === 'avanzado';
                    const qSearch = filterQuestionsSearch.trim().toLowerCase();
                    const activeTotal = isAdvancedTab ? adminAdvancedQuestions.length : adminQuestions.length;

                    const baseGroups = initialGroupsOrder.map((groupKey) => ({
                        key: groupKey,
                        label: initialGroupLabels[groupKey],
                        items: groupedInitialQuestions[groupKey] || [],
                        expanded: expandedInitialGroup === groupKey,
                        toggle: () => toggleInitialGroup(groupKey),
                    }));

                    const advGroups = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((typeNum) => {
                        const typeStr = typeNum.toString();
                        return {
                            key: typeStr,
                            label: `Eneatipo ${typeStr}`,
                            items: groupedAdvancedQuestions[typeStr] || [],
                            expanded: expandedGroup === typeStr,
                            toggle: () => toggleGroup(typeStr),
                        };
                    });

                    const rawGroups = isAdvancedTab ? advGroups : baseGroups;
                    const visibleGroups = rawGroups
                        .map((g) => {
                            if (!qSearch) return g;
                            const filteredItems = g.items.filter(
                                (q) =>
                                    String(q.id).toLowerCase().includes(qSearch) ||
                                    String(q.text || '').toLowerCase().includes(qSearch)
                            );
                            return { ...g, items: filteredItems, expanded: true };
                        })
                        .filter((g) => !qSearch || g.items.length > 0);

                    const matchedTotal = visibleGroups.reduce((acc, g) => acc + g.items.length, 0);

                    return (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <div>
                                    <h2><HelpCircle size={20} /> Preguntas · Eneagrama</h2>
                                    <p className="admin-section-subtitle">Edición de enunciados del test base y test avanzado</p>
                                </div>
                                <div className="header-actions-group">
                                    <button
                                        type="button"
                                        onClick={fetchAllQuestions}
                                        className="btn-refresh-boxed"
                                        style={{ height: '36px' }}
                                        disabled={loadingQuestions}
                                        title="Actualizar preguntas"
                                    >
                                        <RefreshCw size={15} className={loadingQuestions ? 'spinning' : ''} />
                                    </button>
                                    <span className="registros-badge">
                                        {qSearch ? `${matchedTotal} / ${activeTotal}` : `${activeTotal}`} activas
                                    </span>
                                </div>
                            </div>

                            <div className="admin-toolbar">
                                <div className="admin-filter-pills" role="tablist" aria-label="Banco de preguntas">
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={!isAdvancedTab}
                                        className={`admin-filter-pill ${!isAdvancedTab ? 'active' : ''}`}
                                        onClick={() => { setQuestionsTab('base'); setEditingId(null); }}
                                    >
                                        Test base ({adminQuestions.length})
                                    </button>
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={isAdvancedTab}
                                        className={`admin-filter-pill ${isAdvancedTab ? 'active' : ''}`}
                                        onClick={() => { setQuestionsTab('avanzado'); setEditingId(null); }}
                                    >
                                        Test avanzado ({adminAdvancedQuestions.length})
                                    </button>
                                </div>
                                <div className="admin-search-box">
                                    <Search size={15} />
                                    <input
                                        type="text"
                                        placeholder="Buscar pregunta por texto o número..."
                                        value={filterQuestionsSearch}
                                        onChange={(e) => setFilterQuestionsSearch(e.target.value)}
                                    />
                                    {filterQuestionsSearch && (
                                        <button
                                            type="button"
                                            className="admin-search-clear"
                                            onClick={() => setFilterQuestionsSearch('')}
                                            aria-label="Limpiar búsqueda"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="questions-list admin-questions-fullheight">
                                {loadingQuestions ? (
                                    <p style={{ padding: '20px', textAlign: 'center' }}>Cargando preguntas...</p>
                                ) : visibleGroups.length === 0 ? (
                                    <p style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                                        No se encontraron preguntas que coincidan con la búsqueda.
                                    </p>
                                ) : (
                                    visibleGroups.map((group) => (
                                        <div key={`${questionsTab}-${group.key}`} className={`question-group ${group.expanded ? 'is-expanded' : ''}`}>
                                            <div
                                                className={`question-group-header ${group.expanded ? 'active' : ''}`}
                                                onClick={group.toggle}
                                            >
                                                <div className="admin-q-header-left">
                                                    <span>{group.label}</span>
                                                </div>
                                                <div className="admin-q-header-right">
                                                    <span className="admin-q-count-pill">
                                                        {group.items.length} {group.items.length === 1 ? 'pregunta' : 'preguntas'}
                                                    </span>
                                                    {group.expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                </div>
                                            </div>
                                            <div className={`question-group-content ${group.expanded ? 'expanded' : ''}`}>
                                                {group.items.map((q) => (
                                                    <div key={q.id} className="question-item">
                                                        <div className="question-item-top">
                                                            <span className="q-id" style={{ fontSize: '0.85rem' }}>{q.id}.</span>
                                                            {editingId === q.id ? (
                                                                <textarea
                                                                    className="edit-q-textarea"
                                                                    value={editValue}
                                                                    onChange={(e) => setEditValue(e.target.value)}
                                                                    autoFocus
                                                                />
                                                            ) : (
                                                                <span className="q-text" style={{ fontSize: '0.85rem' }}>{q.text}</span>
                                                            )}
                                                        </div>
                                                        <div className="q-actions">
                                                            {editingId === q.id ? (
                                                                <>
                                                                    <button
                                                                        onClick={() => handleSaveQuestion(q.id, isAdvancedTab)}
                                                                        className="btn-save-q"
                                                                        disabled={savingId === q.id}
                                                                    >
                                                                        {savingId === q.id ? '...' : 'Guardar'}
                                                                    </button>
                                                                    <button onClick={() => setEditingId(null)} className="btn-cancel-q">
                                                                        Cancelar
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <button onClick={() => handleEditStart(q.id, q.text)} className="btn-edit-q">
                                                                    Editar
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* ── SECTION: Respuestas Avanzado ── */}
                {
                    activeSection === 'respuestas-avanzado' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><Lightbulb size={20} /> Resultados test avanzado</h2>
                                <div className="header-actions-group">
                                    <span className="registros-badge">
                                        {(() => {
                                            const filtered = testResponses.filter(r => {
                                                const nameMatch = !filterName || (r.user_name || '').toLowerCase().includes(filterName.toLowerCase());
                                                const orgMatch = !filterOrg || (r.organization_code || '').toLowerCase().includes(filterOrg.toLowerCase());
                                                const eneatypeMatch = !filterEneatype || String(r.enneatype) === filterEneatype;
                                                const testTypeMatch = !filterTestType || String(r.test_type) === filterTestType;
                                                const commercialMatch = !filterCommercial || (r.commercial_name || '').toLowerCase().includes(filterCommercial.toLowerCase());
                                                return nameMatch && orgMatch && eneatypeMatch && testTypeMatch && commercialMatch;
                                            });
                                            const hasFilter = filterName || filterOrg || filterEneatype || filterTestType || filterCommercial;
                                            return hasFilter ? `${filtered.length} / ${testResponses.length}` : `${testResponses.length}`;
                                        })()} registros
                                    </span>
                                    <div className="header-buttons-wrapper">
                                        <button onClick={fetchTestResponses} className="btn-refresh-boxed" disabled={loadingResponses} title="Actualizar">
                                            <RefreshCw size={18} className={loadingResponses ? 'spinning' : ''} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="resp-filters">
                                <input
                                    className="resp-filter-input"
                                    type="text"
                                    placeholder="Buscar nombre..."
                                    value={filterName}
                                    onChange={e => setFilterName(e.target.value)}
                                />
                                <input
                                    className="resp-filter-input"
                                    type="text"
                                    placeholder="Buscar organización..."
                                    value={filterOrg}
                                    onChange={e => setFilterOrg(e.target.value)}
                                />
                                <input
                                    className="resp-filter-input"
                                    type="text"
                                    placeholder="Buscar comercial..."
                                    value={filterCommercial}
                                    onChange={e => setFilterCommercial(e.target.value)}
                                />
                                <select
                                    className="resp-filter-select"
                                    value={filterEneatype}
                                    onChange={e => setFilterEneatype(e.target.value)}
                                >
                                    <option value="">Todos los eneatipos</option>
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                                        <option key={n} value={String(n)}>Eneatipo {n}</option>
                                    ))}
                                </select>
                                <select
                                    className="resp-filter-select"
                                    value={filterTestType}
                                    onChange={e => setFilterTestType(e.target.value)}
                                >
                                    <option value="">Todos los tests</option>
                                    <option value="45">45 preguntas</option>
                                    <option value="135">135 preguntas</option>
                                </select>
                                {(filterName || filterOrg || filterEneatype || filterTestType || filterCommercial) && (
                                    <button className="resp-filter-clear" onClick={() => { setFilterName(''); setFilterOrg(''); setFilterEneatype(''); setFilterTestType(''); setFilterCommercial(''); }}>
                                        ✕ Limpiar
                                    </button>
                                )}
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-fullheight-toolbar">
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>Fecha</th>
                                            <th>Nombre</th>
                                            <th>Correo</th>
                                            <th>Eneatipo</th>
                                            <th>Test</th>
                                            <th>Organización</th>
                                            <th>Código acceso</th>
                                            <th>Comercial</th>
                                            <th>Ver respuestas</th>
                                            <th style={{ textAlign: 'center' }}>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingResponses ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '20px' }}>Cargando...</td></tr>
                                        ) : testResponses.length === 0 ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '20px' }}>No hay respuestas registradas aún.</td></tr>
                                        ) : (
                                            testResponses
                                                .filter(r => {
                                                    const nameMatch = !filterName || (r.user_name || '').toLowerCase().includes(filterName.toLowerCase());
                                                    const orgMatch = !filterOrg || (r.organization_code || '').toLowerCase().includes(filterOrg.toLowerCase());
                                                    const eneatypeMatch = !filterEneatype || String(r.enneatype) === filterEneatype;
                                                    const testTypeMatch = !filterTestType || String(r.test_type) === filterTestType;
                                                    const commercialMatch = !filterCommercial || (r.commercial_name || '').toLowerCase().includes(filterCommercial.toLowerCase());
                                                    return nameMatch && orgMatch && eneatypeMatch && testTypeMatch && commercialMatch;
                                                })
                                                .map(r => (
                                                    <tr key={r.id}>
                                                        <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                                            {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                        </td>
                                                        <td>{formatPersonName(r.user_name, '-')}</td>
                                                        <td style={{ fontSize: '0.82rem' }}>{r.user_email || '-'}</td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <span className="status-badge used">Tipo {r.enneatype}</span>
                                                        </td>
                                                        <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>{r.test_type} preguntas</td>
                                                        <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                                                            {r.organization_code && r.organization_code !== 'NO_CODE'
                                                                ? <span style={{ background: '#eef2ff', color: '#3730a3', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>{r.organization_code}</span>
                                                                : <span style={{ color: '#9ca3af' }}>-</span>}
                                                        </td>
                                                        <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                                                            {r.access_code
                                                                ? <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#b89b2d' }}>{r.access_code}</span>
                                                                : <span style={{ color: '#9ca3af' }}>-</span>}
                                                        </td>
                                                        <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                                                            {r.commercial_name ? (
                                                                <span style={{ color: '#b89b2d', fontWeight: 600 }}>{r.commercial_name}</span>
                                                            ) : (
                                                                <span style={{ color: '#9ca3af' }}>-</span>
                                                            )}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <button className="btn-ver-respuestas" onClick={() => setSelectedResponse(r)}>
                                                                Ver respuestas
                                                            </button>
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <button
                                                                type="button"
                                                                className="admin-btn-delete-icon"
                                                                title="Eliminar respuesta en Supabase"
                                                                aria-label={`Eliminar resultado avanzado de ${r.user_name || r.user_email || 'participante'}`}
                                                                onClick={() => setDeleteTarget({
                                                                    table: 'advanced_test_responses',
                                                                    matchCol: 'id',
                                                                    matchVal: r.id,
                                                                    title: 'Eliminar resultado test avanzado',
                                                                    details: [
                                                                        { label: 'Nombre', value: formatPersonName(r.user_name, 'Sin nombre') },
                                                                        { label: 'Correo', value: r.user_email || '-' },
                                                                        { label: 'Eneatipo', value: `Tipo ${r.enneatype}` },
                                                                    ],
                                                                    successMessage: `Resultado de "${formatPersonName(r.user_name, r.user_email || 'participante')}" eliminado en Supabase.`,
                                                                    onDeleted: () => {
                                                                        setTestResponses((prev) => prev.filter((item) => item.id !== r.id));
                                                                        setSelectedResponse((prev) => (prev?.id === r.id ? null : prev));
                                                                    },
                                                                })}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingResponses ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando...</div>
                                ) : testResponses.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay respuestas registradas aún.</div>
                                ) : (
                                    testResponses
                                        .filter(r => {
                                            const nameMatch = !filterName || (r.user_name || '').toLowerCase().includes(filterName.toLowerCase());
                                            const orgMatch = !filterOrg || (r.organization_code || '').toLowerCase().includes(filterOrg.toLowerCase());
                                            const eneatypeMatch = !filterEneatype || String(r.enneatype) === filterEneatype;
                                            const testTypeMatch = !filterTestType || String(r.test_type) === filterTestType;
                                            const commercialMatch = !filterCommercial || (r.commercial_name || '').toLowerCase().includes(filterCommercial.toLowerCase());
                                            return nameMatch && orgMatch && eneatypeMatch && testTypeMatch && commercialMatch;
                                        })
                                        .map(r => (
                                            <div className="mobile-card" key={r.id}>
                                                <div className="mobile-card-header">
                                                    <span className="mobile-card-badge status-badge used" style={{ fontSize: '0.9rem' }}>Tipo {r.enneatype}</span>
                                                    <span className="status-badge-premium unused mobile-card-status" style={{ fontSize: '0.8rem' }}>{r.test_type} preg.</span>
                                                </div>
                                                <h4 className="mobile-card-name" style={{ margin: '10px 0' }}>{formatPersonName(r.user_name, 'Sin nombre')}</h4>
                                                
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.user_email || '-'}</span></div>
                                                </div>
                                                
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item">
                                                        <Tag size={14}/> 
                                                        <span>Org: {r.organization_code && r.organization_code !== 'NO_CODE' ? r.organization_code : '-'}</span>
                                                    </div>
                                                    <div className="mobile-card-detail-item">
                                                        <Key size={14}/> 
                                                        <span>Cód: {r.access_code || '-'}</span>
                                                    </div>
                                                </div>
                                                {r.commercial_name && (
                                                    <div className="mobile-card-details-row">
                                                        <div className="mobile-card-detail-item"><User size={14}/> <span>Comercial: {r.commercial_name}</span></div>
                                                    </div>
                                                )}
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                </div>
                                                <div className="mobile-card-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                    <button 
                                                        className="btn-ver-respuestas" 
                                                        onClick={() => setSelectedResponse(r)}
                                                        style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px' }}
                                                    >
                                                        Ver respuestas
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                        title="Eliminar respuesta en Supabase"
                                                        aria-label={`Eliminar resultado avanzado de ${r.user_name || r.user_email || 'participante'}`}
                                                        onClick={() => setDeleteTarget({
                                                            table: 'advanced_test_responses',
                                                            matchCol: 'id',
                                                            matchVal: r.id,
                                                            title: 'Eliminar resultado test avanzado',
                                                            details: [
                                                                { label: 'Nombre', value: formatPersonName(r.user_name, 'Sin nombre') },
                                                                { label: 'Correo', value: r.user_email || '-' },
                                                                { label: 'Eneatipo', value: `Tipo ${r.enneatype}` },
                                                            ],
                                                            successMessage: `Resultado de "${formatPersonName(r.user_name, r.user_email || 'participante')}" eliminado en Supabase.`,
                                                            onDeleted: () => {
                                                                setTestResponses((prev) => prev.filter((item) => item.id !== r.id));
                                                                setSelectedResponse((prev) => (prev?.id === r.id ? null : prev));
                                                            },
                                                        })}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Respuestas Inicial ── */}
                {
                    activeSection === 'respuestas-inicial' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><Lightbulb size={20} /> Resultados test base</h2>
                                <div className="header-actions-group">
                                    <span className="registros-badge">{initialResponses.length} registros</span>
                                    <div className="header-buttons-wrapper">
                                        <button
                                            onClick={handleDownloadAllInitialExcel}
                                            className="btn-download-excel-complete"
                                            title="Descargar Excel"
                                        >
                                            <Download size={16} />
                                            <span className="btn-text">Descargar excel</span>
                                        </button>
                                        <button onClick={fetchInitialResponses} className="btn-refresh-boxed" disabled={loadingResponses} title="Actualizar">
                                            <RefreshCw size={18} className={loadingResponses ? 'spinning' : ''} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-fullheight">
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>Fecha y Hora</th>
                                            <th>ID de Sesión</th>
                                            <th style={{ textAlign: 'center' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingResponses ? (
                                            <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px' }}>Cargando sesiones...</td></tr>
                                        ) : initialResponses.length === 0 ? (
                                            <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px' }}>No hay sesiones registradas aún.</td></tr>
                                        ) : (
                                            initialResponses.map(r => (
                                                <tr key={r.session_id}>
                                                    <td style={{ fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
                                                        {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                    </td>
                                                    <td style={{ fontSize: '0.85rem', color: '#666', fontFamily: 'monospace' }}>
                                                        {r.session_id}
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <div className="admin-row-actions">
                                                            <button className="btn-ver-respuestas" onClick={() => fetchInitialResponseDetails(r.session_id)} disabled={loadingInitialDetails}>
                                                                {loadingInitialDetails ? 'Cargando...' : 'Ver respuestas'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-btn-delete-icon"
                                                                title="Eliminar sesión en Supabase"
                                                                aria-label={`Eliminar sesión ${r.session_id}`}
                                                                onClick={() => setDeleteTarget({
                                                                    table: 'basic_test_responses',
                                                                    matchCol: 'session_id',
                                                                    matchVal: r.session_id,
                                                                    title: 'Eliminar sesión del test base',
                                                                    details: [
                                                                        { label: 'ID de sesión', value: r.session_id },
                                                                        { label: 'Fecha', value: new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
                                                                    ],
                                                                    warning: 'Se eliminarán todas las respuestas asociadas a este ID de sesión.',
                                                                    successMessage: `Sesión "${r.session_id}" eliminada en Supabase.`,
                                                                    onDeleted: () => {
                                                                        setInitialResponses((prev) => prev.filter((item) => item.session_id !== r.session_id));
                                                                        setSelectedInitialResponse((prev) => (prev?.session_id === r.session_id ? null : prev));
                                                                    },
                                                                })}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingResponses ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando sesiones...</div>
                                ) : initialResponses.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay sesiones registradas aún.</div>
                                ) : (
                                    initialResponses.map(r => (
                                        <div className="mobile-card" key={r.session_id}>
                                            <div className="mobile-card-header">
                                                <span className="mobile-card-badge status-badge unused" style={{ fontSize: '0.8rem', background: '#f1f5f9', color: '#64748b' }}>Sesión</span>
                                                <span className="status-badge-premium unused mobile-card-status" style={{ fontSize: '0.8rem' }}>
                                                    {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Key size={14}/> <span style={{fontFamily: 'monospace', fontSize: '0.8rem'}}>{r.session_id}</span></div>
                                            </div>
                                            <div className="mobile-card-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <button 
                                                    className="btn-ver-respuestas" 
                                                    onClick={() => fetchInitialResponseDetails(r.session_id)} 
                                                    disabled={loadingInitialDetails}
                                                    style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px' }}
                                                >
                                                    {loadingInitialDetails ? 'Cargando...' : 'Ver respuestas'}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn-delete-icon"
                                                    style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                    title="Eliminar sesión en Supabase"
                                                    aria-label={`Eliminar sesión ${r.session_id}`}
                                                    onClick={() => setDeleteTarget({
                                                        table: 'basic_test_responses',
                                                        matchCol: 'session_id',
                                                        matchVal: r.session_id,
                                                        title: 'Eliminar sesión del test base',
                                                        details: [
                                                            { label: 'ID de sesión', value: r.session_id },
                                                            { label: 'Fecha', value: new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
                                                        ],
                                                        warning: 'Se eliminarán todas las respuestas asociadas a este ID de sesión.',
                                                        successMessage: `Sesión "${r.session_id}" eliminada en Supabase.`,
                                                        onDeleted: () => {
                                                            setInitialResponses((prev) => prev.filter((item) => item.session_id !== r.session_id));
                                                            setSelectedInitialResponse((prev) => (prev?.session_id === r.session_id ? null : prev));
                                                        },
                                                    })}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Inscripciones Taller ── */}
                {activeSection === 'inscripciones' && (() => {
                    const baseWorkshops = workshopRegistrations.filter(
                        (r) => r.workshop_name !== 'Sesión Informativa MLT Grupal'
                    );
                    const workshopOptions = Array.from(
                        new Set(baseWorkshops.map((r) => r.workshop_name || 'Taller Eneagrama'))
                    );
                    const byWorkshop = baseWorkshops.filter(
                        (r) => !filterWorkshopName || (r.workshop_name || 'Taller Eneagrama') === filterWorkshopName
                    );
                    const normStatusOf = (r) => {
                        const s = (r.payment_status || 'PENDING').toUpperCase();
                        return s === 'APPROVED' || s === 'PAID' ? 'APPROVED' : 'PENDING';
                    };
                    const paidCount = byWorkshop.filter((r) => normStatusOf(r) === 'APPROVED').length;
                    const pendingCount = byWorkshop.filter((r) => normStatusOf(r) !== 'APPROVED').length;
                    const totalRevenue = byWorkshop
                        .filter((r) => normStatusOf(r) === 'APPROVED' && Number(r.amount))
                        .reduce((acc, r) => acc + Number(r.amount || 0), 0);

                    const keyCounts = new Map();
                    byWorkshop.forEach((r) => {
                        const k = getWorkshopPersonKey(r);
                        if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
                    });
                    const removableDuplicates = findDuplicatePendingWorkshops(byWorkshop);

                    const qSearch = filterWorkshopSearch.trim().toLowerCase();
                    const filteredWorkshops = byWorkshop.filter((r) => {
                        const statusMatch = !filterWorkshopStatus || normStatusOf(r) === filterWorkshopStatus;
                        if (!statusMatch) return false;
                        if (!qSearch) return true;
                        const hay = `${r.full_name || ''} ${r.email || ''} ${r.phone || ''} ${r.city || ''} ${r.workshop_name || ''}`.toLowerCase();
                        return hay.includes(qSearch);
                    });

                    return (
                    <div className="admin-section-stack">
                        {workshopActionMsg && (
                            <div className="admin-action-toast" role="status">
                                <CheckCircle2 size={16} />
                                <span>{workshopActionMsg}</span>
                            </div>
                        )}
                        <div className="admin-kpi-grid">
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon"><Users size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Total inscritos</span>
                                    <strong className="admin-kpi-value">{byWorkshop.length}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-green"><CheckCircle2 size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Pagados</span>
                                    <strong className="admin-kpi-value">{paidCount}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-amber"><Clock size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Pendientes</span>
                                    <strong className="admin-kpi-value">{pendingCount}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon"><DollarSign size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Recaudo confirmado</span>
                                    <strong className="admin-kpi-value">${totalRevenue.toLocaleString('es-CO')}</strong>
                                </div>
                            </div>
                        </div>

                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <div>
                                    <h2><Calendar size={20} /> Inscripciones al taller</h2>
                                    <p className="admin-section-subtitle">Control de cohortes, estados de pago y contacto rápido por WhatsApp</p>
                                </div>
                                <div className="header-actions-group">
                                    <span className="registros-badge">
                                        {filteredWorkshops.length} {filteredWorkshops.length === 1 ? 'registro' : 'registros'}
                                    </span>
                                    {removableDuplicates.length > 0 && (
                                        <button
                                            type="button"
                                            className="admin-btn-clean-dups"
                                            onClick={() =>
                                                setDuplicatesCleanupTarget({
                                                    title: filterWorkshopName || 'Todos los talleres',
                                                    rows: removableDuplicates,
                                                })
                                            }
                                            title="Eliminar en Supabase los registros repetidos sin pago confirmado (conserva los pagos y el intento más reciente)"
                                        >
                                            <Trash2 size={14} /> Limpiar duplicados ({removableDuplicates.length})
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="admin-btn-gold-sm"
                                        disabled={filteredWorkshops.length === 0}
                                        onClick={() => handleDownloadWorkshopExcel(filteredWorkshops, 'Inscripciones_Taller')}
                                        title="Exportar tabla filtrada a Excel (.csv)"
                                    >
                                        <Download size={15} /> Excel
                                    </button>
                                    <button onClick={fetchWorkshopRegistrations} className="btn-refresh-boxed" disabled={loadingWorkshop} title="Actualizar">
                                        <RefreshCw size={16} className={loadingWorkshop ? 'spinning' : ''} />
                                    </button>
                                </div>
                            </div>

                            <div className="admin-toolbar">
                                <div className="admin-search-box">
                                    <Search size={15} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por nombre, correo, celular o ciudad..."
                                        value={filterWorkshopSearch}
                                        onChange={(e) => setFilterWorkshopSearch(e.target.value)}
                                    />
                                    {filterWorkshopSearch && (
                                        <button type="button" className="admin-search-clear" onClick={() => setFilterWorkshopSearch('')} aria-label="Limpiar búsqueda">
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                                <select
                                    className="admin-compact-select"
                                    value={filterWorkshopName}
                                    onChange={(e) => setFilterWorkshopName(e.target.value)}
                                >
                                    <option value="">Todos los talleres ({workshopOptions.length})</option>
                                    {workshopOptions.map((name) => (
                                        <option key={name} value={name}>{name}</option>
                                    ))}
                                </select>
                                <div className="admin-filter-pills" role="group" aria-label="Filtrar por estado">
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterWorkshopStatus === '' ? 'active' : ''}`}
                                        onClick={() => setFilterWorkshopStatus('')}
                                    >
                                        Todos ({byWorkshop.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterWorkshopStatus === 'APPROVED' ? 'active' : ''}`}
                                        onClick={() => setFilterWorkshopStatus('APPROVED')}
                                    >
                                        Pagados ({paidCount})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterWorkshopStatus === 'PENDING' ? 'active' : ''}`}
                                        onClick={() => setFilterWorkshopStatus('PENDING')}
                                    >
                                        Pendientes ({pendingCount})
                                    </button>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '600px' }}>
                                <table className="codes-table admin-table-premium">
                                    <thead>
                                        <tr>
                                            <th>Participante</th>
                                            <th>Contacto</th>
                                            <th>Taller / Cohorte</th>
                                            <th>Fecha Registro</th>
                                            <th>Estado</th>
                                            <th style={{ textAlign: 'right' }}>Valor Pagado</th>
                                            <th style={{ textAlign: 'center' }}>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingWorkshop ? (
                                            <tr><td colSpan="7" style={{ textAlign: 'center', padding: '28px' }}>Cargando inscripciones...</td></tr>
                                        ) : filteredWorkshops.length === 0 ? (
                                            <tr><td colSpan="7" style={{ textAlign: 'center', padding: '28px' }}>No hay inscripciones que coincidan con el filtro.</td></tr>
                                        ) : (
                                            filteredWorkshops.map((r) => {
                                                const isApproved = normStatusOf(r) === 'APPROVED';
                                                const waHref = buildWhatsAppHref(r.phone);
                                                const personKey = getWorkshopPersonKey(r);
                                                const isDup = !isApproved && personKey && (keyCounts.get(personKey) || 0) > 1;
                                                return (
                                                <tr key={r.id}>
                                                    <td>
                                                        <div className="admin-person-cell">
                                                            <div className="admin-person-name-row">
                                                                <strong className="admin-person-name">{formatPersonName(r.full_name, 'Sin nombre')}</strong>
                                                                {isDup && <span className="admin-dup-tag" title="Registro repetido sin pago confirmado en este taller">Duplicado</span>}
                                                                {r.city && <span className="admin-city-tag"><MapPin size={11} /> {r.city}</span>}
                                                            </div>
                                                            <div className="admin-email-cell">
                                                                <span>{r.email || '-'}</span>
                                                                {r.email && (
                                                                    <button
                                                                        type="button"
                                                                        className="admin-copy-inline"
                                                                        title="Copiar correo"
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(r.email);
                                                                            setCopySuccess(`ws-${r.id}`);
                                                                            setTimeout(() => setCopySuccess(''), 1800);
                                                                        }}
                                                                    >
                                                                        {copySuccess === `ws-${r.id}` ? <CheckCircle2 size={13} color="#10b981" /> : <Copy size={13} />}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {waHref ? (
                                                            <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Escribir por WhatsApp">
                                                                <Phone size={13} /> {r.phone}
                                                            </a>
                                                        ) : (
                                                            <span style={{ color: '#94a3b8' }}>{r.phone || '-'}</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span className="admin-pill-workshop">{r.workshop_name || 'Taller Eneagrama'}</span>
                                                    </td>
                                                    <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                                                        {new Date(r.created_at).toLocaleString('es-CO', {
                                                            day: '2-digit', month: '2-digit', year: 'numeric',
                                                            hour: '2-digit', minute: '2-digit'
                                                        })}
                                                    </td>
                                                    <td>
                                                        <span className={`admin-status-dot-badge ${isApproved ? 'approved' : 'pending'}`}>
                                                            <span className="dot" aria-hidden="true" />
                                                            {isApproved ? 'Pagado' : 'Pendiente'}
                                                        </span>
                                                    </td>
                                                    <td style={{ textAlign: 'right', fontWeight: '700', color: isApproved ? '#047857' : '#94a3b8' }}>
                                                        {isApproved && r.amount ? `$${Number(r.amount).toLocaleString('es-CO')}` : '—'}
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <button
                                                            type="button"
                                                            className="admin-btn-delete-icon"
                                                            onClick={() => setWorkshopToDelete(r)}
                                                            title="Eliminar inscripción en Supabase"
                                                            aria-label={`Eliminar inscripción de ${r.full_name || r.email || 'participante'}`}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </td>
                                                </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingWorkshop ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando...</div>
                                ) : filteredWorkshops.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay inscripciones registradas aún.</div>
                                ) : (
                                    filteredWorkshops.map((r) => {
                                        const isApproved = normStatusOf(r) === 'APPROVED';
                                        const waHref = buildWhatsAppHref(r.phone);
                                        return (
                                        <div className="mobile-card" key={r.id}>
                                            <div className="mobile-card-header">
                                                <span className="admin-pill-workshop">{r.workshop_name || 'Taller Eneagrama'}</span>
                                                <span className={`admin-status-dot-badge ${isApproved ? 'approved' : 'pending'}`}>
                                                    <span className="dot" aria-hidden="true" />
                                                    {isApproved ? 'Pagado' : 'Pendiente'}
                                                </span>
                                            </div>
                                            <h4 className="mobile-card-name">{formatPersonName(r.full_name, '-')}</h4>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email || '-'}</span></div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                {waHref ? (
                                                    <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link">
                                                        <Phone size={14} /> {r.phone}
                                                    </a>
                                                ) : (
                                                    <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.phone || '-'}</span></div>
                                                )}
                                                <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                            </div>
                                            {isApproved && r.amount && (
                                                <div className="mobile-card-details-row" style={{ marginTop: '5px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                                                    <div className="mobile-card-detail-item" style={{ color: '#047857', fontWeight: '700' }}><DollarSign size={14}/> <span>Pago: ${Number(r.amount).toLocaleString('es-CO')}</span></div>
                                                </div>
                                            )}
                                            <div className="mobile-card-actions">
                                                <button
                                                    type="button"
                                                    className="admin-btn-delete-icon"
                                                    onClick={() => setWorkshopToDelete(r)}
                                                    title="Eliminar inscripción"
                                                    style={{ width: 'auto', padding: '0 12px', gap: '6px' }}
                                                >
                                                    <Trash2 size={14} /> <span>Eliminar</span>
                                                </button>
                                            </div>
                                        </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Sesiones Info MLT ── */}
                {activeSection === 'sesiones-info' && (() => {
                    const baseSesiones = workshopRegistrations.filter(
                        (r) => r.workshop_name === 'Sesión Informativa MLT Grupal'
                    );
                    const sesRemovableDups = findDuplicatePendingWorkshops(baseSesiones);
                    const qSes = filterSesionesSearch.trim().toLowerCase();
                    const filteredSesiones = baseSesiones.filter((r) => {
                        if (!qSes) return true;
                        return `${r.full_name || ''} ${r.email || ''} ${r.phone || ''}`.toLowerCase().includes(qSes);
                    });

                    return (
                    <div className="admin-card">
                        {workshopActionMsg && (
                            <div className="admin-action-toast" role="status" style={{ marginBottom: '14px' }}>
                                <CheckCircle2 size={16} />
                                <span>{workshopActionMsg}</span>
                            </div>
                        )}
                        <div className="admin-card-header responses-header-flex">
                            <div>
                                <h2><Users size={20} /> Sesiones Info MLT</h2>
                                <p className="admin-section-subtitle">Asistentes registrados a sesiones informativas grupales MLT</p>
                            </div>
                            <div className="header-actions-group">
                                <span className="registros-badge">{filteredSesiones.length} registros</span>
                                {sesRemovableDups.length > 0 && (
                                    <button
                                        type="button"
                                        className="admin-btn-clean-dups"
                                        onClick={() =>
                                            setDuplicatesCleanupTarget({
                                                title: 'Sesiones Info MLT',
                                                rows: sesRemovableDups,
                                            })
                                        }
                                    >
                                        <Trash2 size={14} /> Limpiar duplicados ({sesRemovableDups.length})
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="admin-btn-gold-sm"
                                    disabled={filteredSesiones.length === 0}
                                    onClick={() => handleDownloadWorkshopExcel(filteredSesiones, 'Sesiones_Info_MLT')}
                                >
                                    <Download size={15} /> Excel
                                </button>
                                <button onClick={fetchWorkshopRegistrations} className="btn-refresh-boxed" disabled={loadingWorkshop} title="Actualizar">
                                    <RefreshCw size={16} className={loadingWorkshop ? 'spinning' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="admin-toolbar">
                            <div className="admin-search-box">
                                <Search size={15} />
                                <input
                                    type="text"
                                    placeholder="Buscar asistente por nombre, correo o celular..."
                                    value={filterSesionesSearch}
                                    onChange={(e) => setFilterSesionesSearch(e.target.value)}
                                />
                                {filterSesionesSearch && (
                                    <button type="button" className="admin-search-clear" onClick={() => setFilterSesionesSearch('')} aria-label="Limpiar búsqueda">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '600px' }}>
                            <table className="codes-table admin-table-premium">
                                <thead>
                                    <tr>
                                        <th>Asistente</th>
                                        <th>Celular</th>
                                        <th>Fecha Registro</th>
                                        <th>Estado</th>
                                        <th style={{ textAlign: 'center' }}>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingWorkshop ? (
                                        <tr><td colSpan="5" style={{ textAlign: 'center', padding: '24px' }}>Cargando...</td></tr>
                                    ) : filteredSesiones.length === 0 ? (
                                        <tr><td colSpan="5" style={{ textAlign: 'center', padding: '24px' }}>No hay registros para sesiones informativas aún.</td></tr>
                                    ) : (
                                        filteredSesiones.map((r) => {
                                            const waHref = buildWhatsAppHref(r.phone);
                                            return (
                                            <tr key={r.id}>
                                                <td>
                                                    <div className="admin-person-cell">
                                                        <strong className="admin-person-name">{formatPersonName(r.full_name, '-')}</strong>
                                                        <div className="admin-email-cell">
                                                            <span>{r.email || '-'}</span>
                                                            {r.email && (
                                                                <button
                                                                    type="button"
                                                                    className="admin-copy-inline"
                                                                    title="Copiar correo"
                                                                    onClick={() => {
                                                                        navigator.clipboard.writeText(r.email);
                                                                        setCopySuccess(`ses-${r.id}`);
                                                                        setTimeout(() => setCopySuccess(''), 1800);
                                                                    }}
                                                                >
                                                                    {copySuccess === `ses-${r.id}` ? <CheckCircle2 size={13} color="#10b981" /> : <Copy size={13} />}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    {waHref ? (
                                                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Escribir por WhatsApp">
                                                            <Phone size={13} /> {r.phone}
                                                        </a>
                                                    ) : (r.phone || '-')}
                                                </td>
                                                <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                                                    {new Date(r.created_at).toLocaleString('es-CO', {
                                                        day: '2-digit', month: '2-digit', year: 'numeric',
                                                        hour: '2-digit', minute: '2-digit'
                                                    })}
                                                </td>
                                                <td>
                                                    <span className="admin-status-dot-badge approved">
                                                        <span className="dot" aria-hidden="true" />
                                                        Registrado
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        onClick={() => setWorkshopToDelete(r)}
                                                        title="Eliminar registro en Supabase"
                                                        aria-label={`Eliminar registro de ${r.full_name || r.email || 'asistente'}`}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mobile-cards-list">
                            {loadingWorkshop ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando...</div>
                            ) : filteredSesiones.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay registros para sesiones informativas aún.</div>
                            ) : (
                                filteredSesiones.map((r) => {
                                    const waHref = buildWhatsAppHref(r.phone);
                                    return (
                                    <div className="mobile-card" key={r.id}>
                                        <div className="mobile-card-header">
                                            <span className="admin-pill-workshop">{r.workshop_name}</span>
                                            <span className="admin-status-dot-badge approved"><span className="dot" />Registrado</span>
                                        </div>
                                        <h4 className="mobile-card-name">{formatPersonName(r.full_name, '-')}</h4>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email || '-'}</span></div>
                                        </div>
                                        <div className="mobile-card-details-row">
                                            {waHref ? (
                                                <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link"><Phone size={14} /> {r.phone}</a>
                                            ) : (
                                                <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.phone || '-'}</span></div>
                                            )}
                                            <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                        </div>
                                        <div className="mobile-card-actions" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                            <button
                                                type="button"
                                                className="admin-btn-delete-icon"
                                                onClick={() => setWorkshopToDelete(r)}
                                                title="Eliminar registro en Supabase"
                                                style={{ width: 'auto', padding: '0 12px', gap: '6px' }}
                                            >
                                                <Trash2 size={14} /> <span>Eliminar</span>
                                            </button>
                                        </div>
                                    </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Dashboard General ── */}
                {activeSection === 'dashboard' && (() => {
                    const approvedTxs = transactions.filter((t) => {
                        const s = (t.status || '').toUpperCase();
                        return s === 'APPROVED' || s === 'PAID';
                    });
                    const pendingTxs = transactions.filter((t) => {
                        const s = (t.status || '').toUpperCase();
                        return s === 'PENDING' || s === 'IN_PROCESS';
                    });
                    const totalApprovedCop = approvedTxs.reduce((acc, t) => acc + (Number(t.amount_in_cents || 0) / 100), 0);
                    const pendingCop = pendingTxs.reduce((acc, t) => acc + (Number(t.amount_in_cents || 0) / 100), 0);
                    const avgTicketCop = approvedTxs.length > 0 ? Math.round(totalApprovedCop / approvedTxs.length) : 0;
                    const approvalRatePct = transactions.length > 0 ? Math.round((approvedTxs.length / transactions.length) * 100) : 0;
                    const recentTxs = transactions.slice(0, 3);
                    const customersCount = unifiedContacts.filter((c) => c.is_customer).length;
                    const withPhoneCount = unifiedContacts.filter((c) => Boolean(c.phone)).length;

                    const mltEvents = workshopRegistrations.filter((w) => (w.workshop_name || '').toLowerCase().includes('mlt'));
                    const hqsEvents = workshopRegistrations.filter((w) => !(w.workshop_name || '').toLowerCase().includes('mlt'));

                    const totalTestsAll =
                        initialResponses.length +
                        testResponses.length +
                        fascinantesResults.length +
                        liderazgoResults.length +
                        businessResults.length +
                        finanzasResults.length +
                        temperamentoResults.length;

                    const moduleSources = {
                        all: [
                            ...initialResponses,
                            ...testResponses,
                            ...fascinantesResults,
                            ...liderazgoResults,
                            ...businessResults,
                            ...finanzasResults,
                            ...temperamentoResults,
                            ...workshopRegistrations,
                        ],
                        eneagrama_base: initialResponses,
                        eneagrama_adv: testResponses,
                        dominios: fascinantesResults,
                        liderazgo: liderazgoResults,
                        temperamento: temperamentoResults,
                        eventos: workshopRegistrations,
                    };

                    const series = computeActivitySeries(moduleSources[dashboardModule] || [], chartPeriod);
                    const seriesTotal = series.reduce((acc, d) => acc + d.registros, 0);
                    const seriesAvg = series.length > 0 ? (seriesTotal / series.length).toFixed(1) : '0.0';
                    const seriesPeak = series.length > 0 ? Math.max(...series.map((d) => d.registros)) : 0;

                    const testPalette = ['#002d44', '#0e415c', '#1e5875', '#32708f', '#4e88a6', '#6fa1bb', '#94bbd0'];
                    const eventPalette = ['#c4a124', '#ddbe3d'];
                    let testColorIdx = 0;
                    let eventColorIdx = 0;
                    const volumeItems = [
                        { key: 'liderazgo', label: 'Test de Liderazgo', count: liderazgoResults.length, section: 'extraordinarios-liderazgo', group: 'test' },
                        { key: 'eneagrama_base', label: 'Eneagrama · Base', count: initialResponses.length, section: 'respuestas-inicial', group: 'test' },
                        { key: 'dominios', label: '6 Dominios', count: fascinantesResults.length, section: 'fascinantes-registrados', group: 'test' },
                        { key: 'temperamento', label: 'Test de Temperamento', count: temperamentoResults.length, section: 'temperamento', group: 'test' },
                        { key: 'hqs', label: 'Talleres (HQS y otros)', count: hqsEvents.length, section: 'inscripciones', group: 'event' },
                        { key: 'mlt', label: 'Sesiones / MLT', count: mltEvents.length, section: 'sesiones-info', group: 'event' },
                        { key: 'eneagrama_adv', label: 'Eneagrama · Avanzado', count: testResponses.length, section: 'respuestas-avanzado', group: 'test' },
                        { key: 'empresarial', label: 'Diagnóstico Empresarial', count: businessResults.length, section: 'diagnostico-empresarial', group: 'test' },
                        { key: 'financiero', label: 'Diagnóstico Financiero', count: finanzasResults.length, section: 'diagnostico-financiero', group: 'test' },
                    ]
                        .sort((a, b) => b.count - a.count)
                        .map((item) => ({
                            ...item,
                            color: item.group === 'event'
                                ? eventPalette[Math.min(eventColorIdx++, eventPalette.length - 1)]
                                : testPalette[Math.min(testColorIdx++, testPalette.length - 1)],
                        }));
                    const maxVolume = Math.max(1, ...volumeItems.map((i) => i.count));
                    const sumVolume = Math.max(1, volumeItems.reduce((acc, i) => acc + i.count, 0));

                    const projectBuckets = {
                        enesencia: { label: 'Enesencia', cls: 'proj-enesencia', amount: 0, count: 0 },
                        mentorias: { label: 'Mentorías', cls: 'proj-mentorias', amount: 0, count: 0 },
                        academia: { label: 'Academia', cls: 'proj-academia', amount: 0, count: 0 },
                        mlt: { label: 'MLT', cls: 'proj-mlt', amount: 0, count: 0 },
                        talleres: { label: 'Talleres', cls: 'proj-talleres', amount: 0, count: 0 },
                    };
                    approvedTxs.forEach((tr) => {
                        const o = resolveTxOrigin(tr);
                        const k = projectBuckets[o.projectKey] ? o.projectKey : 'enesencia';
                        projectBuckets[k].amount += Number(tr.amount_in_cents || 0) / 100;
                        projectBuckets[k].count += 1;
                    });
                    const revenueRows = Object.entries(projectBuckets)
                        .map(([key, val]) => ({ key, ...val }))
                        .sort((a, b) => b.amount - a.amount);
                    const maxRev = Math.max(1, ...revenueRows.map((r) => r.amount));

                    const recentContacts = unifiedContacts.slice(0, 6);

                    const renderMetricTip = (title, body) => (
                        <span className="admin-metric-tip" role="tooltip">
                            <span className="admin-metric-tip-title">{title}</span>
                            <span className="admin-metric-tip-body">{body}</span>
                        </span>
                    );

                    return (
                    <div className="admin-section-stack">
                        <div className="admin-dash-header">
                            <div>
                                <h2><LayoutDashboard size={21} /> Dashboard general</h2>
                                <p className="admin-section-subtitle">Pulso consolidado de tests, eventos, contactos y recaudo</p>
                            </div>
                            <button
                                type="button"
                                onClick={refreshDashboardData}
                                className="btn-refresh-boxed"
                                style={{ height: '38px', padding: '0 14px', width: 'auto', gap: '7px', fontSize: '0.82rem', fontWeight: 600 }}
                                disabled={loadingDashboard}
                                title="Actualizar métricas"
                            >
                                <RefreshCw size={15} className={loadingDashboard ? 'spinning' : ''} />
                                <span>Actualizar</span>
                            </button>
                        </div>

                        {/* Bloque 1: 4 KPIs ejecutivos */}
                        <div className="admin-kpi-grid admin-kpi-grid-4">
                            <button type="button" className="admin-kpi-card is-clickable admin-has-tip tip-bottom tip-align-left" onClick={() => selectSection('transacciones')}>
                                <Info size={12} className="admin-tip-hint" aria-hidden="true" />
                                <span className="admin-kpi-icon admin-kpi-icon-green"><DollarSign size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Recaudo aprobado</span>
                                    <strong className="admin-kpi-value">${totalApprovedCop.toLocaleString('es-CO')}</strong>
                                    <span className="admin-kpi-sub">{approvedTxs.length} pagos aprobados</span>
                                </div>
                                {renderMetricTip(
                                    'Recaudo aprobado',
                                    'Suma en COP de todas las transacciones con estado aprobado o pagado en la tabla centralizada de pagos (Enesencia, Mentorías, Academia, MLT y Talleres).'
                                )}
                            </button>
                            <button type="button" className="admin-kpi-card is-clickable admin-has-tip tip-bottom" onClick={() => selectSection('clientes-leads')}>
                                <Info size={12} className="admin-tip-hint" aria-hidden="true" />
                                <span className="admin-kpi-icon"><Users size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Contactos únicos</span>
                                    <strong className="admin-kpi-value">{unifiedContacts.length}</strong>
                                    <span className="admin-kpi-sub">{customersCount} clientes · {withPhoneCount} con WhatsApp</span>
                                </div>
                                {renderMetricTip(
                                    'Contactos únicos',
                                    'Total de personas distintas registradas por correo en toda la plataforma. Distingue clientes (con pago aprobado) y contactos con WhatsApp.'
                                )}
                            </button>
                            <div className="admin-kpi-card admin-has-tip tip-bottom" tabIndex={0}>
                                <Info size={12} className="admin-tip-hint" aria-hidden="true" />
                                <span className="admin-kpi-icon admin-kpi-icon-amber"><BarChart2 size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Tests y diagnósticos</span>
                                    <strong className="admin-kpi-value">{totalTestsAll}</strong>
                                    <span className="admin-kpi-sub">7 instrumentos activos</span>
                                </div>
                                {renderMetricTip(
                                    'Tests y diagnósticos',
                                    'Total acumulado de respuestas completadas sumando Eneagrama (base y avanzado), 6 Dominios, Test de Liderazgo, Temperamento, Diagnóstico Empresarial y Financiero.'
                                )}
                            </div>
                            <button type="button" className="admin-kpi-card is-clickable admin-has-tip tip-bottom tip-align-right" onClick={() => selectSection('inscripciones')}>
                                <Info size={12} className="admin-tip-hint" aria-hidden="true" />
                                <span className="admin-kpi-icon"><Calendar size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Eventos y sesiones</span>
                                    <strong className="admin-kpi-value">{workshopRegistrations.length}</strong>
                                    <span className="admin-kpi-sub">{hqsEvents.length} talleres · {mltEvents.length} MLT</span>
                                </div>
                                {renderMetricTip(
                                    'Eventos y sesiones',
                                    'Total de inscripciones registradas en talleres (Haz que Suceda y otros) y sesiones informativas de MLT.'
                                )}
                            </button>
                        </div>

                        {/* Bloque 2: 2 gráficas lado a lado */}
                        <div className="admin-dash-grid-2">
                            <div className="admin-card admin-dash-card">
                                <div className="admin-dash-card-head">
                                    <div>
                                        <h3>Evolución de actividad</h3>
                                        <p className="admin-dash-card-sub">Registros y participaciones en el tiempo</p>
                                    </div>
                                    <select
                                        className="admin-compact-select"
                                        aria-label="Filtrar módulo"
                                        value={dashboardModule}
                                        onChange={(e) => setDashboardModule(e.target.value)}
                                        style={{ maxWidth: '190px', height: '34px', fontSize: '0.8rem' }}
                                    >
                                        <option value="all">Toda la plataforma</option>
                                        <option value="eneagrama_base">Eneagrama · Test base</option>
                                        <option value="eneagrama_adv">Eneagrama · Avanzado</option>
                                        <option value="dominios">6 Dominios</option>
                                        <option value="liderazgo">Test de Liderazgo</option>
                                        <option value="temperamento">Test de Temperamento</option>
                                        <option value="eventos">Eventos y MLT</option>
                                    </select>
                                </div>

                                <div className="admin-dash-controls">
                                    <div className="admin-filter-pills" role="group" aria-label="Período de la gráfica">
                                        {[
                                            { id: 'days7', label: '7 días' },
                                            { id: 'days30', label: '30 días' },
                                            { id: 'month', label: 'Meses' },
                                            { id: 'year', label: 'Años' },
                                        ].map((p) => (
                                            <button
                                                key={p.id}
                                                type="button"
                                                className={`admin-filter-pill ${chartPeriod === p.id ? 'active' : ''}`}
                                                onClick={() => setChartPeriod(p.id)}
                                            >
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="admin-dash-chart-wrap">
                                    {series.length === 0 ? (
                                        <div className="admin-dash-empty">Sin datos registrados para este módulo.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height={245}>
                                            <ComposedChart data={series} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                                                <defs>
                                                    <linearGradient id="dashBarGrad" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#ddbe3d" />
                                                        <stop offset="100%" stopColor="#b89b2d" />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,23,42,0.06)" />
                                                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
                                                <Tooltip
                                                    contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 8px 20px rgba(0,45,68,0.08)', fontSize: '0.82rem' }}
                                                    cursor={{ fill: 'rgba(221,190,61,0.08)' }}
                                                />
                                                <Legend iconType="circle" wrapperStyle={{ fontSize: '0.76rem', paddingTop: '6px' }} />
                                                <Bar name="Registros" dataKey="registros" fill="url(#dashBarGrad)" radius={[5, 5, 0, 0]} maxBarSize={36} />
                                                <Line type="monotone" name="Tendencia" dataKey="registros" stroke="#002d44" strokeWidth={2.5} dot={{ fill: '#002d44', r: 3 }} activeDot={{ r: 5 }} />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>

                                <div className="admin-dash-stats-strip">
                                    <div className="admin-has-tip tip-top tip-align-left" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Total período</span>
                                        <strong>{seriesTotal}</strong>
                                        {renderMetricTip(
                                            'Total período',
                                            'Cantidad total de registros del módulo seleccionado acumulados dentro del rango de tiempo visible en la gráfica.'
                                        )}
                                    </div>
                                    <div className="admin-has-tip tip-top" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Promedio</span>
                                        <strong>{seriesAvg}</strong>
                                        {renderMetricTip(
                                            'Promedio',
                                            'Media de registros por cada barra del período seleccionado (por día, mes o año según el filtro activo).'
                                        )}
                                    </div>
                                    <div className="admin-has-tip tip-top tip-align-right" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Pico máximo</span>
                                        <strong>{seriesPeak}</strong>
                                        {renderMetricTip(
                                            'Pico máximo',
                                            'Mayor número de registros alcanzados en un solo intervalo dentro del período mostrado.'
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="admin-card admin-dash-card">
                                <div className="admin-dash-card-head">
                                    <div>
                                        <h3>Volumen por programa</h3>
                                        <p className="admin-dash-card-sub">Haz clic en un programa para ir directo a su tabla</p>
                                    </div>
                                    <span className="registros-badge">{sumVolume === 1 && volumeItems.every((v) => v.count === 0) ? 0 : volumeItems.reduce((a, i) => a + i.count, 0)} total</span>
                                </div>
                                <div className="admin-dash-bar-list">
                                    {volumeItems.map((item) => {
                                        const pctWidth = item.count > 0 ? Math.max(4, Math.round((item.count / maxVolume) * 100)) : 0;
                                        const pctShare = item.count > 0 ? Math.round((item.count / sumVolume) * 100) : 0;
                                        return (
                                            <button
                                                key={item.key}
                                                type="button"
                                                className="admin-dash-bar-row"
                                                onClick={() => selectSection(item.section)}
                                            >
                                                <div className="admin-dash-bar-meta">
                                                    <span className="admin-dash-bar-label">{item.label}</span>
                                                    <span className="admin-dash-bar-val"><strong>{item.count}</strong> · {pctShare}%</span>
                                                </div>
                                                <div className="admin-dash-bar-track">
                                                    <div className="admin-dash-bar-fill" style={{ width: `${pctWidth}%`, backgroundColor: item.color }} />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Bloque 3: Recaudo por proyecto + Actividad reciente */}
                        <div className="admin-dash-grid-2">
                            <div className="admin-card admin-dash-card">
                                <div className="admin-dash-card-head">
                                    <div>
                                        <h3>Recaudo por proyecto</h3>
                                        <p className="admin-dash-card-sub">Pagos aprobados en la tabla centralizada</p>
                                    </div>
                                    <button type="button" className="admin-dash-link-btn" onClick={() => selectSection('transacciones')}>
                                        Ver pagos <ArrowRight size={14} />
                                    </button>
                                </div>
                                <div className="admin-dash-bar-list">
                                    {revenueRows.map((row) => {
                                        const pctWidth = row.amount > 0 ? Math.max(4, Math.round((row.amount / maxRev) * 100)) : 0;
                                        return (
                                            <div className="admin-dash-rev-row" key={row.key}>
                                                <div className="admin-dash-bar-meta">
                                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                                        <span className={`admin-project-badge ${row.cls}`}>{row.label}</span>
                                                        <span className="admin-contact-org">{row.count} {row.count === 1 ? 'pago' : 'pagos'}</span>
                                                    </div>
                                                    <strong className="admin-dash-rev-val">${row.amount.toLocaleString('es-CO')}</strong>
                                                </div>
                                                <div className="admin-dash-bar-track">
                                                    <div className="admin-dash-bar-fill is-money" style={{ width: `${pctWidth}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="admin-dash-stats-strip admin-dash-money-strip">
                                    <div className="admin-has-tip tip-top tip-align-left" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Tasa de aprobación</span>
                                        <strong className="is-money-val">{approvalRatePct}%</strong>
                                        {renderMetricTip(
                                            'Tasa de aprobación',
                                            'Porcentaje de transacciones aprobadas frente al total de intentos registrados (aprobados, pendientes y rechazados).'
                                        )}
                                    </div>
                                    <div className="admin-has-tip tip-top" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Ticket promedio</span>
                                        <strong>${avgTicketCop.toLocaleString('es-CO')}</strong>
                                        {renderMetricTip(
                                            'Ticket promedio',
                                            'Valor promedio en COP de cada pago aprobado (total recaudado dividido entre la cantidad de pagos aprobados).'
                                        )}
                                    </div>
                                    <div className="admin-has-tip tip-top tip-align-right" tabIndex={0}>
                                        <Info size={11} className="admin-tip-hint" aria-hidden="true" />
                                        <span>Pendientes ({pendingTxs.length})</span>
                                        <strong className={pendingTxs.length > 0 ? 'is-pending-val' : ''}>${pendingCop.toLocaleString('es-CO')}</strong>
                                        {renderMetricTip(
                                            `Pendientes (${pendingTxs.length})`,
                                            'Monto total en COP y cantidad de intentos de pago aún en proceso o sin confirmar por la pasarela (no se suman al recaudo aprobado).'
                                        )}
                                    </div>
                                </div>

                                {recentTxs.length > 0 && (
                                    <div className="admin-dash-sublist">
                                        <div className="admin-dash-sublist-title">Últimos movimientos</div>
                                        {recentTxs.map((tr) => {
                                            const s = (tr.status || '').toUpperCase();
                                            const st = (s === 'APPROVED' || s === 'PAID')
                                                ? { label: 'Pagada', cls: 'approved' }
                                                : (s === 'PENDING' || s === 'IN_PROCESS')
                                                    ? { label: 'Pendiente', cls: 'pending' }
                                                    : { label: 'Rechazada', cls: 'expired' };
                                            const origin = resolveTxOrigin(tr);
                                            const amount = Number(tr.amount_in_cents || 0) / 100;
                                            return (
                                                <button
                                                    key={tr.id}
                                                    type="button"
                                                    className="admin-dash-tx-row"
                                                    onClick={() => selectSection('transacciones')}
                                                >
                                                    <div className="admin-dash-tx-left">
                                                        <span className="admin-person-name">{formatPersonName(tr.customer_name, 'Sin nombre')}</span>
                                                        <span className={`admin-project-badge ${origin.projectClass}`}>{origin.projectLabel}</span>
                                                    </div>
                                                    <div className="admin-dash-tx-right">
                                                        <span className={`admin-status-dot-badge ${st.cls}`}>
                                                            <span className="dot" />
                                                            {st.label}
                                                        </span>
                                                        <strong className="admin-dash-rev-val">${amount.toLocaleString('es-CO')}</strong>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="admin-card admin-dash-card">
                                <div className="admin-dash-card-head">
                                    <div>
                                        <h3>Actividad reciente</h3>
                                        <p className="admin-dash-card-sub">Últimas personas registradas o actualizadas</p>
                                    </div>
                                    <button type="button" className="admin-dash-link-btn" onClick={() => selectSection('clientes-leads')}>
                                        Ver directorio <ArrowRight size={14} />
                                    </button>
                                </div>
                                <div className="admin-dash-recent-list">
                                    {loadingContacts && recentContacts.length === 0 ? (
                                        <div className="admin-dash-empty">Cargando actividad...</div>
                                    ) : recentContacts.length === 0 ? (
                                        <div className="admin-dash-empty">Aún no hay contactos registrados.</div>
                                    ) : (
                                        recentContacts.map((c) => (
                                            <button
                                                key={c.email}
                                                type="button"
                                                className="admin-dash-recent-row"
                                                onClick={() => setSelectedContact(c)}
                                            >
                                                <div className="admin-dash-recent-main">
                                                    <span className="admin-person-name">{formatPersonName(c.full_name, 'Sin nombre')}</span>
                                                    <span className="admin-contact-org">{c.email}</span>
                                                    <div className="admin-contact-tags" style={{ marginTop: '3px', maxWidth: '100%' }}>
                                                        {(Array.isArray(c.tags) ? c.tags.slice(0, 2) : []).map((t) => (
                                                            <span key={t} className="admin-contact-tag cat-test">{t}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div className="admin-dash-recent-right">
                                                    <span className={`admin-status-dot-badge ${c.is_customer ? 'approved' : 'neutral'}`}>
                                                        <span className="dot" />
                                                        {c.is_customer ? 'Cliente' : 'Lead'}
                                                    </span>
                                                    <span className="admin-contact-org">
                                                        {c.last_activity_at ? new Date(c.last_activity_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
                                                    </span>
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Clientes y leads ── */}
                {activeSection === 'clientes-leads' && (() => {
                    const getTagCategory = (tag, contact) => {
                        const t = String(tag || '').toLowerCase();
                        if (t.includes('mentor')) return 'mentoria';
                        if (t.includes('academia')) return 'academia';
                        if (t.includes('mlt')) return 'mlt';
                        if (t.includes('haz que suceda') || t.includes('genuinos') || t.includes('workshop') || t.includes('taller')) return 'taller';
                        if (Array.isArray(contact?.categories) && contact.categories.length === 1) return contact.categories[0];
                        return 'test';
                    };

                    const originScoped = unifiedContacts.filter((c) => {
                        if (!filterContactsOrigin) return true;
                        return Array.isArray(c.categories) && c.categories.includes(filterContactsOrigin);
                    });

                    const customersCount = originScoped.filter((c) => c.is_customer).length;
                    const leadsCount = originScoped.filter((c) => !c.is_customer).length;
                    const withPhoneCount = originScoped.filter((c) => Boolean(c.phone)).length;
                    const cutoff30 = Date.now() - (30 * 24 * 60 * 60 * 1000);
                    const active30Count = originScoped.filter((c) => {
                        if (!c.last_activity_at) return false;
                        return new Date(c.last_activity_at).getTime() >= cutoff30;
                    }).length;

                    const qContact = filterContactsSearch.trim().toLowerCase();
                    const filteredContacts = originScoped.filter((c) => {
                        if (filterContactsType === 'cliente' && !c.is_customer) return false;
                        if (filterContactsType === 'lead' && c.is_customer) return false;
                        if (filterContactsType === 'whatsapp' && !c.phone) return false;
                        if (!qContact) return true;
                        const tagsText = Array.isArray(c.tags) ? c.tags.join(' ') : '';
                        const haystack = `${c.full_name || ''} ${c.email || ''} ${c.phone || ''} ${c.organization || ''} ${tagsText}`.toLowerCase();
                        return haystack.includes(qContact);
                    });

                    const openDeleteContactModal = (c) => {
                        const tagsList = Array.isArray(c.tags) && c.tags.length > 0 ? c.tags.join(', ') : 'Sin etiquetas';
                        const paidText = Number(c.total_paid_cop || 0) > 0
                            ? ` ($${Number(c.total_paid_cop).toLocaleString('es-CO')} COP)`
                            : '';
                        setDeleteTarget({
                            rpcName: 'admin_delete_unified_contact',
                            rpcParams: { p_email: c.email },
                            title: 'Eliminar contacto y sus registros',
                            details: [
                                { label: 'Nombre', value: formatPersonName(c.full_name, 'Sin nombre') },
                                { label: 'Correo', value: c.email },
                                { label: 'Registros asociados', value: `${c.activities_count} en: ${tagsList}` },
                            ],
                            warning: c.is_customer
                                ? `ATENCIÓN: Este contacto es un CLIENTE con pagos registrados${paidText}. Se eliminarán permanentemente TODOS sus registros asociados (tests, talleres, pagos y sesiones) en Supabase.`
                                : `Se eliminarán permanentemente los ${c.activities_count} registros asociados a este correo en todas las tablas origen de Supabase.`,
                            formatSuccess: (res) => `Contacto "${formatPersonName(c.full_name, c.email)}" eliminado en Supabase (${res?.deleted_total || c.activities_count} registros).`,
                            onDeleted: () => {
                                setUnifiedContacts((prev) => prev.filter((item) => item.email !== c.email));
                                setSelectedContact((prev) => (prev?.email === c.email ? null : prev));
                            },
                        });
                    };

                    return (
                    <div className="admin-section-stack">
                        <div className="admin-kpi-grid admin-kpi-grid-4">
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon"><Users size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Contactos únicos</span>
                                    <strong className="admin-kpi-value">{originScoped.length}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-green"><CheckCircle2 size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Clientes (con pago)</span>
                                    <strong className="admin-kpi-value">{customersCount}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-amber"><Phone size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Con WhatsApp / teléfono</span>
                                    <strong className="admin-kpi-value">{withPhoneCount}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon"><Clock size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Activos últimos 30 días</span>
                                    <strong className="admin-kpi-value">{active30Count}</strong>
                                </div>
                            </div>
                        </div>

                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <div>
                                    <h2><Users size={20} /> Clientes y leads</h2>
                                    <p className="admin-section-subtitle">Directorio único por persona (tests, talleres, MLT y compras)</p>
                                </div>
                                <div className="header-actions-group">
                                    <button
                                        type="button"
                                        className="admin-btn-gold-sm"
                                        style={{ height: '36px' }}
                                        disabled={filteredContacts.length === 0}
                                        onClick={() => handleDownloadContactsExcel(filteredContacts)}
                                        title="Exportar contactos filtrados a Excel (.csv)"
                                    >
                                        <Download size={15} /> Excel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={fetchUnifiedContacts}
                                        className="btn-refresh-boxed"
                                        style={{ height: '36px' }}
                                        disabled={loadingContacts}
                                        title="Actualizar directorio"
                                    >
                                        <RefreshCw size={15} className={loadingContacts ? 'spinning' : ''} />
                                    </button>
                                    <span className="registros-badge">
                                        {qContact || filterContactsType || filterContactsOrigin ? `${filteredContacts.length} / ${unifiedContacts.length}` : `${filteredContacts.length}`} personas
                                    </span>
                                </div>
                            </div>

                            <div className="admin-toolbar">
                                <div className="admin-search-box">
                                    <Search size={15} />
                                    <input
                                        type="text"
                                        placeholder="Buscar nombre, correo, teléfono o programa..."
                                        value={filterContactsSearch}
                                        onChange={(e) => setFilterContactsSearch(e.target.value)}
                                    />
                                    {filterContactsSearch && (
                                        <button type="button" className="admin-search-clear" onClick={() => setFilterContactsSearch('')} aria-label="Limpiar búsqueda">
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                                <select
                                    className="admin-compact-select"
                                    value={filterContactsOrigin}
                                    onChange={(e) => setFilterContactsOrigin(e.target.value)}
                                    aria-label="Filtrar por origen"
                                    style={{ maxWidth: '220px' }}
                                >
                                    <option value="">Todos los orígenes ({unifiedContacts.length})</option>
                                    <option value="test">Tests y diagnósticos</option>
                                    <option value="taller">Talleres</option>
                                    <option value="mlt">MLT (Sesiones y Dirección)</option>
                                    <option value="mentoria">Mentorías</option>
                                    <option value="academia">Academia</option>
                                </select>
                                <div className="admin-filter-pills" role="group" aria-label="Filtrar por tipo de contacto">
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterContactsType === '' ? 'active' : ''}`}
                                        onClick={() => setFilterContactsType('')}
                                    >
                                        Todos ({originScoped.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterContactsType === 'cliente' ? 'active' : ''}`}
                                        onClick={() => setFilterContactsType('cliente')}
                                    >
                                        Clientes ({customersCount})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterContactsType === 'lead' ? 'active' : ''}`}
                                        onClick={() => setFilterContactsType('lead')}
                                    >
                                        Leads ({leadsCount})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterContactsType === 'whatsapp' ? 'active' : ''}`}
                                        onClick={() => setFilterContactsType('whatsapp')}
                                    >
                                        Con teléfono ({withPhoneCount})
                                    </button>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-payments-fullheight">
                                <table className="codes-table admin-table-codes admin-table-contacts">
                                    <thead>
                                        <tr>
                                            <th>Contacto</th>
                                            <th>Teléfono</th>
                                            <th>Participaciones</th>
                                            <th>Tipo</th>
                                            <th>Última actividad</th>
                                            <th style={{ textAlign: 'center' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingContacts ? (
                                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>Cargando directorio...</td></tr>
                                        ) : filteredContacts.length === 0 ? (
                                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>No hay contactos que coincidan con el filtro.</td></tr>
                                        ) : (
                                            filteredContacts.map((c) => {
                                                const tags = Array.isArray(c.tags) ? c.tags : [];
                                                const visibleTags = tags.slice(0, 3);
                                                const extraTags = tags.length - visibleTags.length;
                                                const waUrl = formatWhatsAppUrl(c.phone);
                                                return (
                                                    <tr key={c.email}>
                                                        <td>
                                                            <div className="admin-person-cell">
                                                                <span className="admin-person-name">{formatPersonName(c.full_name, 'Sin nombre')}</span>
                                                                <div className="admin-email-cell">
                                                                    <span title={c.email}>{c.email}</span>
                                                                    <button
                                                                        type="button"
                                                                        className="admin-copy-inline"
                                                                        title="Copiar correo"
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(c.email);
                                                                            setCopySuccess(`contact-${c.email}`);
                                                                            setTimeout(() => setCopySuccess(''), 1800);
                                                                        }}
                                                                    >
                                                                        {copySuccess === `contact-${c.email}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                    </button>
                                                                </div>
                                                                {c.organization && (
                                                                    <span className="admin-contact-org">{c.organization}</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td style={{ whiteSpace: 'nowrap' }}>
                                                            {waUrl ? (
                                                                <a
                                                                    href={waUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="admin-contact-phone-link"
                                                                    title="Abrir en WhatsApp"
                                                                >
                                                                    <Phone size={12} /> {c.phone}
                                                                </a>
                                                            ) : (
                                                                <span className="admin-muted-dash">—</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="admin-contact-tags">
                                                                {visibleTags.map((tag) => (
                                                                    <span key={tag} className={`admin-contact-tag cat-${getTagCategory(tag, c)}`}>
                                                                        {tag}
                                                                    </span>
                                                                ))}
                                                                {extraTags > 0 && (
                                                                    <button
                                                                        type="button"
                                                                        className="admin-contact-tag is-more"
                                                                        onClick={() => setSelectedContact(c)}
                                                                        title={`Ver ${tags.length} participaciones`}
                                                                    >
                                                                        +{extraTags}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="admin-origin-cell">
                                                                <span className={`admin-status-dot-badge ${c.is_customer ? 'approved' : 'neutral'}`}>
                                                                    <span className="dot" />
                                                                    {c.is_customer ? 'Cliente' : 'Lead'}
                                                                </span>
                                                                {Number(c.total_paid_cop || 0) > 0 && (
                                                                    <span className="admin-contact-paid-sum">
                                                                        ${Number(c.total_paid_cop).toLocaleString('es-CO')}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td style={{ whiteSpace: 'nowrap' }}>
                                                            <div className="admin-date-cell">
                                                                <span>{c.last_activity_at ? new Date(c.last_activity_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</span>
                                                                <span className="admin-contact-org">{c.activities_count} {Number(c.activities_count) === 1 ? 'registro' : 'registros'}</span>
                                                            </div>
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <div className="admin-row-actions">
                                                                <button
                                                                    type="button"
                                                                    className="admin-btn-history"
                                                                    onClick={() => setSelectedContact(c)}
                                                                >
                                                                    Historial
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="admin-btn-delete-icon"
                                                                    title="Eliminar contacto y sus registros en Supabase"
                                                                    aria-label={`Eliminar contacto ${c.full_name || c.email}`}
                                                                    onClick={() => openDeleteContactModal(c)}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mobile-cards-list">
                                {loadingContacts ? (
                                    <div style={{ textAlign: 'center', padding: '20px' }}>Cargando directorio...</div>
                                ) : filteredContacts.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px' }}>No hay contactos que coincidan con el filtro.</div>
                                ) : (
                                    filteredContacts.map((c) => {
                                        const tags = Array.isArray(c.tags) ? c.tags : [];
                                        const waUrl = formatWhatsAppUrl(c.phone);
                                        return (
                                            <div className="mobile-card" key={c.email}>
                                                <div className="mobile-card-header">
                                                    <span className={`admin-status-dot-badge ${c.is_customer ? 'approved' : 'neutral'}`}>
                                                        <span className="dot" />
                                                        {c.is_customer ? 'Cliente' : 'Lead'}
                                                    </span>
                                                    <span className="admin-contact-org">
                                                        {c.last_activity_at ? new Date(c.last_activity_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
                                                    </span>
                                                </div>
                                                <h4 className="mobile-card-name" style={{ margin: '8px 0 4px' }}>{formatPersonName(c.full_name, 'Sin nombre')}</h4>
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Mail size={13} /> <span>{c.email}</span></div>
                                                </div>
                                                {waUrl && (
                                                    <div className="mobile-card-details-row">
                                                        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="admin-contact-phone-link">
                                                            <Phone size={13} /> {c.phone}
                                                        </a>
                                                    </div>
                                                )}
                                                <div className="admin-contact-tags" style={{ marginTop: '8px', maxWidth: '100%' }}>
                                                    {tags.slice(0, 4).map((tag) => (
                                                        <span key={tag} className={`admin-contact-tag cat-${getTagCategory(tag, c)}`}>
                                                            {tag}
                                                        </span>
                                                    ))}
                                                    {tags.length > 4 && (
                                                        <span className="admin-contact-tag is-more">+{tags.length - 4}</span>
                                                    )}
                                                </div>
                                                <div className="mobile-card-actions" style={{ marginTop: '10px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-history"
                                                        style={{ flex: 1, justifyContent: 'center' }}
                                                        onClick={() => setSelectedContact(c)}
                                                    >
                                                        Ver historial ({c.activities_count})
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                        title="Eliminar contacto y sus registros en Supabase"
                                                        aria-label={`Eliminar contacto ${c.full_name || c.email}`}
                                                        onClick={() => openDeleteContactModal(c)}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Transacciones ── */}
                {activeSection === 'transacciones' && (() => {
                    const normalizeTxStatus = (status) => {
                        const s = (status || '').toUpperCase();
                        if (s === 'APPROVED' || s === 'PAID') return { key: 'APPROVED', label: 'Pagada', badgeClass: 'approved' };
                        if (s === 'PENDING' || s === 'IN_PROCESS') return { key: 'PENDING', label: 'Pendiente', badgeClass: 'pending' };
                        return { key: 'DECLINED', label: 'Rechazada', badgeClass: 'expired' };
                    };

                    const getGatewayTagClass = (brand) => {
                        const b = (brand || '').toUpperCase();
                        if (b.includes('BOLD')) return 'is-bold';
                        if (b.includes('TEST') || b.includes('DUMMY')) return 'is-test';
                        return '';
                    };

                    const enrichedAll = transactions.map((tr) => ({
                        tr,
                        st: normalizeTxStatus(tr.status),
                        origin: resolveTxOrigin(tr),
                    }));

                    const countByProject = (key) => enrichedAll.filter((x) => x.origin.projectKey === key).length;
                    const projectCounts = {
                        enesencia: countByProject('enesencia'),
                        mentorias: countByProject('mentorias'),
                        talleres: countByProject('talleres'),
                        academia: countByProject('academia'),
                        mlt: countByProject('mlt'),
                        otro: countByProject('otro'),
                    };

                    const projectScoped = enrichedAll.filter(({ origin }) =>
                        !filterTxProject || origin.projectKey === filterTxProject
                    );
                    const approvedTxs = projectScoped.filter(({ st }) => st.key === 'APPROVED');
                    const pendingCount = projectScoped.filter(({ st }) => st.key === 'PENDING').length;
                    const declinedCount = projectScoped.filter(({ st }) => st.key === 'DECLINED').length;
                    const totalApprovedCop = approvedTxs.reduce((acc, { tr }) => acc + (Number(tr.amount_in_cents || 0) / 100), 0);

                    const qTx = filterTxSearch.trim().toLowerCase();
                    const filteredTransactions = projectScoped
                        .filter(({ tr, st, origin }) => {
                            if (filterTxStatus && st.key !== filterTxStatus) return false;
                            if (!qTx) return true;
                            const haystack = `${tr.customer_name || ''} ${tr.customer_email || ''} ${tr.transaction_id || ''} ${tr.reference || ''} ${tr.payment_method_brand || ''} ${st.label} ${origin.projectLabel} ${origin.productLabel}`.toLowerCase();
                            return haystack.includes(qTx);
                        })
                        .map(({ tr }) => tr);

                    return (
                    <div className="admin-section-stack">
                        <div className="admin-kpi-grid admin-kpi-grid-3">
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon"><DollarSign size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Total recaudado (aprobados)</span>
                                    <strong className="admin-kpi-value">${totalApprovedCop.toLocaleString('es-CO')}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-green"><CheckCircle2 size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Pagos aprobados</span>
                                    <strong className="admin-kpi-value">{approvedTxs.length}</strong>
                                </div>
                            </div>
                            <div className="admin-kpi-card">
                                <span className="admin-kpi-icon admin-kpi-icon-amber"><Clock size={18} /></span>
                                <div>
                                    <span className="admin-kpi-label">Pendientes</span>
                                    <strong className="admin-kpi-value">{pendingCount}</strong>
                                </div>
                            </div>
                        </div>

                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><CreditCard size={20} /> Pagos y transacciones</h2>
                                <div className="header-actions-group">
                                    <div className="transaction-filters" style={{ marginRight: '6px', border: 'none', padding: 0, background: 'none' }}>
                                        <div className="filter-group">
                                            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Desde" />
                                        </div>
                                        <div className="filter-group">
                                            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="Hasta" />
                                        </div>
                                        <button type="button" onClick={() => fetchTransactions()} className="btn-refresh-boxed" style={{ height: '36px' }} disabled={loadingTransactions} title="Aplicar rango de fechas">
                                            <Filter size={15} />
                                        </button>
                                        <button type="button" onClick={() => { setDateFrom(''); setDateTo(''); fetchTransactions('', ''); }} className="btn-refresh-boxed" style={{ height: '36px' }} title="Limpiar fechas y actualizar">
                                            <RefreshCw size={15} className={loadingTransactions ? 'spinning' : ''} />
                                        </button>
                                        <button
                                            type="button"
                                            className="admin-btn-gold-sm"
                                            style={{ height: '36px' }}
                                            disabled={filteredTransactions.length === 0}
                                            onClick={() => handleDownloadTransactionsExcel(filteredTransactions)}
                                            title="Exportar pagos filtrados a Excel (.csv)"
                                        >
                                            <Download size={15} /> Excel
                                        </button>
                                    </div>
                                    <span className="registros-badge">
                                        {qTx || filterTxStatus || filterTxProject ? `${filteredTransactions.length} / ${transactions.length}` : `${transactions.length}`} registros
                                    </span>
                                </div>
                            </div>

                            <div className="admin-toolbar">
                                <div className="admin-search-box">
                                    <Search size={15} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por cliente, correo, referencia o pasarela..."
                                        value={filterTxSearch}
                                        onChange={(e) => setFilterTxSearch(e.target.value)}
                                    />
                                    {filterTxSearch && (
                                        <button type="button" className="admin-search-clear" onClick={() => setFilterTxSearch('')} aria-label="Limpiar búsqueda">
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                                <select
                                    className="admin-compact-select"
                                    value={filterTxProject}
                                    onChange={(e) => setFilterTxProject(e.target.value)}
                                    aria-label="Filtrar por proyecto"
                                    style={{ maxWidth: '210px' }}
                                >
                                    <option value="">Todos los proyectos ({transactions.length})</option>
                                    <option value="enesencia">Enesencia ({projectCounts.enesencia})</option>
                                    <option value="mentorias">Mentorías ({projectCounts.mentorias})</option>
                                    <option value="talleres">Talleres ({projectCounts.talleres})</option>
                                    <option value="academia">Academia ({projectCounts.academia})</option>
                                    <option value="mlt">MLT ({projectCounts.mlt})</option>
                                    {projectCounts.otro > 0 && (
                                        <option value="otro">Otros ({projectCounts.otro})</option>
                                    )}
                                </select>
                                <div className="admin-filter-pills" role="group" aria-label="Filtrar por estado">
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterTxStatus === '' ? 'active' : ''}`}
                                        onClick={() => setFilterTxStatus('')}
                                    >
                                        Todos ({projectScoped.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterTxStatus === 'APPROVED' ? 'active' : ''}`}
                                        onClick={() => setFilterTxStatus('APPROVED')}
                                    >
                                        Pagadas ({approvedTxs.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterTxStatus === 'PENDING' ? 'active' : ''}`}
                                        onClick={() => setFilterTxStatus('PENDING')}
                                    >
                                        Pendientes ({pendingCount})
                                    </button>
                                    <button
                                        type="button"
                                        className={`admin-filter-pill ${filterTxStatus === 'DECLINED' ? 'active' : ''}`}
                                        onClick={() => setFilterTxStatus('DECLINED')}
                                    >
                                        Rechazadas ({declinedCount})
                                    </button>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-payments-fullheight">
                                <table className="codes-table admin-table-codes">
                                    <thead>
                                        <tr>
                                            <th>Estado</th>
                                            <th>Origen</th>
                                            <th style={{ textAlign: 'right' }}>Monto</th>
                                            <th>Cliente</th>
                                            <th>Detalle del pago</th>
                                            <th>Fecha</th>
                                            <th style={{ textAlign: 'center', width: '56px' }}>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingTransactions ? (
                                            <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>Cargando transacciones...</td></tr>
                                        ) : filteredTransactions.length === 0 ? (
                                            <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>
                                                {qTx || filterTxStatus || filterTxProject ? 'No hay pagos que coincidan con el filtro.' : 'No se encontraron transacciones en este período.'}
                                            </td></tr>
                                        ) : (
                                            filteredTransactions.map((tr) => {
                                                const st = normalizeTxStatus(tr.status);
                                                const origin = resolveTxOrigin(tr);
                                                const amount = Number(tr.amount_in_cents || 0) / 100;
                                                const createdDate = new Date(tr.created_at);
                                                const primaryRef = tr.transaction_id || tr.reference || '';
                                                const showSubRef = tr.reference && tr.transaction_id && tr.reference !== tr.transaction_id;
                                                const brandLabel = tr.payment_method_brand || tr.payment_method_type || '';
                                                return (
                                                <tr key={tr.id}>
                                                    <td>
                                                        <span className={`admin-status-dot-badge ${st.badgeClass}`}>
                                                            <span className="dot" aria-hidden="true" />
                                                            {st.label}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="admin-origin-cell">
                                                            <span className={`admin-project-badge ${origin.projectClass}`}>{origin.projectLabel}</span>
                                                            {origin.productLabel && (
                                                                <span className="admin-origin-product">{origin.productLabel}</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <span className={`admin-pay-amount ${st.key === 'APPROVED' ? 'approved' : ''}`}>
                                                            {tr.currency || 'COP'} ${amount.toLocaleString('es-CO')}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="admin-person-cell">
                                                            <span className="admin-person-name">{formatPersonName(tr.customer_name, 'Sin nombre')}</span>
                                                            {tr.customer_email && (
                                                                <div className="admin-email-cell">
                                                                    <span>{tr.customer_email}</span>
                                                                    <button
                                                                        type="button"
                                                                        className="admin-copy-inline"
                                                                        title="Copiar correo"
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(tr.customer_email);
                                                                            setCopySuccess(`tx-mail-${tr.id}`);
                                                                            setTimeout(() => setCopySuccess(''), 1800);
                                                                        }}
                                                                    >
                                                                        {copySuccess === `tx-mail-${tr.id}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="admin-pay-detail">
                                                            <div className="admin-pay-top">
                                                                {brandLabel && (
                                                                    <span className={`admin-gateway-tag ${getGatewayTagClass(brandLabel)}`}>
                                                                        {brandLabel}
                                                                    </span>
                                                                )}
                                                                {primaryRef && (
                                                                    <span className="admin-pay-ref" title={primaryRef}>
                                                                        #{primaryRef}
                                                                    </span>
                                                                )}
                                                                {primaryRef && (
                                                                    <button
                                                                        type="button"
                                                                        className="admin-copy-inline"
                                                                        title="Copiar referencia"
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(primaryRef);
                                                                            setCopySuccess(`tx-ref-${tr.id}`);
                                                                            setTimeout(() => setCopySuccess(''), 1800);
                                                                        }}
                                                                    >
                                                                        {copySuccess === `tx-ref-${tr.id}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                    </button>
                                                                )}
                                                            </div>
                                                            {showSubRef && (
                                                                <span className="admin-pay-subref" title={`Ref: ${tr.reference}`}>
                                                                    Ref: {tr.reference}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="admin-date-stack">
                                                            <span>{createdDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                            <span>{createdDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <button
                                                            type="button"
                                                            className="admin-btn-delete-icon"
                                                            title="Eliminar transacción en Supabase"
                                                            aria-label={`Eliminar transacción ${tr.reference || tr.transaction_id || tr.id}`}
                                                            onClick={() => setDeleteTarget({
                                                                table: 'transactions',
                                                                matchCol: 'id',
                                                                matchVal: tr.id,
                                                                title: 'Eliminar pago / transacción',
                                                                details: [
                                                                    { label: 'Usuario', value: formatPersonName(tr.customer_name, tr.customer_email || '-') },
                                                                    { label: 'Monto', value: `${tr.currency || 'COP'} $${amount.toLocaleString('es-CO')}` },
                                                                    { label: 'Referencia', value: tr.reference || `#${tr.transaction_id}` },
                                                                ],
                                                                warning: st.key === 'APPROVED' ? 'Pago APROBADO — Verifica antes de eliminar.' : undefined,
                                                                successMessage: `Transacción "${tr.reference || tr.id}" eliminada en Supabase.`,
                                                                onDeleted: () => setTransactions((prev) => prev.filter((item) => item.id !== tr.id)),
                                                            })}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </td>
                                                </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingTransactions ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando transacciones...</div>
                                ) : filteredTransactions.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                        {qTx || filterTxStatus ? 'No hay pagos que coincidan con el filtro.' : 'No se encontraron transacciones en este período.'}
                                    </div>
                                ) : (
                                    filteredTransactions.map((tr) => {
                                        const st = normalizeTxStatus(tr.status);
                                        const origin = resolveTxOrigin(tr);
                                        const amount = Number(tr.amount_in_cents || 0) / 100;
                                        const brandLabel = tr.payment_method_brand || tr.payment_method_type || '';
                                        return (
                                        <div className="mobile-card" key={tr.id}>
                                            <div className="mobile-card-header">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                    <span className={`admin-project-badge ${origin.projectClass}`}>{origin.projectLabel}</span>
                                                    {brandLabel && (
                                                        <span className={`admin-gateway-tag ${getGatewayTagClass(brandLabel)}`}>{brandLabel}</span>
                                                    )}
                                                </div>
                                                <span className={`admin-status-dot-badge ${st.badgeClass}`}>
                                                    <span className="dot" aria-hidden="true" />
                                                    {st.label}
                                                </span>
                                            </div>
                                            {origin.productLabel && (
                                                <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600, marginBottom: '4px' }}>
                                                    {origin.productLabel}
                                                </div>
                                            )}
                                            <h4 className="mobile-card-name" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '0.98rem' }}>{formatPersonName(tr.customer_name, 'Sin nombre')}</span>
                                                <span className={`admin-pay-amount ${st.key === 'APPROVED' ? 'approved' : ''}`}>
                                                    {tr.currency || 'COP'} ${amount.toLocaleString('es-CO')}
                                                </span>
                                            </h4>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Mail size={14} /> <span>{tr.customer_email}</span></div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><CreditCard size={14} /> <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', wordBreak: 'break-all' }}>#{tr.transaction_id || tr.reference}</span></div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Calendar size={14} /> <span>{new Date(tr.created_at).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                            </div>
                                            <div className="mobile-card-actions" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                                <button
                                                    type="button"
                                                    className="admin-btn-delete-icon"
                                                    title="Eliminar transacción en Supabase"
                                                    aria-label={`Eliminar transacción ${tr.reference || tr.transaction_id || tr.id}`}
                                                    style={{ width: 'auto', padding: '0 12px', gap: '6px' }}
                                                    onClick={() => setDeleteTarget({
                                                        table: 'transactions',
                                                        matchCol: 'id',
                                                        matchVal: tr.id,
                                                        title: 'Eliminar pago / transacción',
                                                        details: [
                                                            { label: 'Usuario', value: formatPersonName(tr.customer_name, tr.customer_email || '-') },
                                                            { label: 'Monto', value: `${tr.currency || 'COP'} $${amount.toLocaleString('es-CO')}` },
                                                            { label: 'Referencia', value: tr.reference || `#${tr.transaction_id}` },
                                                        ],
                                                        warning: st.key === 'APPROVED' ? 'Pago APROBADO — Verifica antes de eliminar.' : undefined,
                                                        successMessage: `Transacción "${tr.reference || tr.id}" eliminada en Supabase.`,
                                                        onDeleted: () => setTransactions((prev) => prev.filter((item) => item.id !== tr.id)),
                                                    })}
                                                >
                                                    <Trash2 size={14} /> <span>Eliminar</span>
                                                </button>
                                            </div>
                                        </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Fascinantes Resultados Anónimos ── */}
                {
                    activeSection === 'fascinantes-anonimos' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><User size={20} /> Resultados anónimos · 6 Dominios</h2>
                                <div className="header-actions-group">
                                    <div className="transaction-filters" style={{ marginRight: '15px', border: 'none', padding: 0, background: 'none' }}>
                                        <div className="filter-group">
                                            <input type="date" value={fascinantesDateFrom} onChange={(e) => setFascinantesDateFrom(e.target.value)} />
                                        </div>
                                        <div className="filter-group">
                                            <input type="date" value={fascinantesDateTo} onChange={(e) => setFascinantesDateTo(e.target.value)} />
                                        </div>
                                        <button onClick={() => fetchFascinantesResults()} className="btn-refresh-boxed" style={{ height: '38px' }} title="Aplicar filtros">
                                            <Filter size={16} />
                                        </button>
                                        <button onClick={() => { setFascinantesDateFrom(''); setFascinantesDateTo(''); fetchFascinantesResults('', ''); }} className="btn-refresh-boxed" style={{ height: '38px' }} title="Limpiar filtros">
                                            <RefreshCw size={16} className={loadingFascinantes ? 'spinning' : ''} />
                                        </button>
                                        <button 
                                            onClick={() => handleDownloadFascinantesExcel(fascinantesResults.filter(r => r.is_anonymous), 'Reporte_Fascinantes_Anonimos')} 
                                            className="admin-btn-gold-sm" 
                                            style={{ height: '38px' }}
                                        >
                                            <Download size={16} /> Excel
                                        </button>
                                    </div>
                                    <span className="registros-badge">
                                        {fascinantesResults.filter(r => r.is_anonymous).length} registros
                                    </span>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-fullheight">
                                <table className="codes-table admin-table-6dom">
                                    <thead>
                                        <tr>
                                            <th className="admin-num-col">#</th>
                                            <th>Fecha</th>
                                            <th>Nivel obtenido</th>
                                            <th className="admin-dim-col" title="Dominio Corporal">C.</th>
                                            <th className="admin-dim-col" title="Dominio Mental">M.</th>
                                            <th className="admin-dim-col" title="Dominio Emocional">E.</th>
                                            <th className="admin-dim-col" title="Dominio Social">S.</th>
                                            <th className="admin-dim-col" title="Dominio Espiritual">Es.</th>
                                            <th className="admin-dim-col" title="Dominio Financiero">F.</th>
                                            <th style={{ textAlign: 'center', width: '120px' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingFascinantes ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '24px' }}>Cargando resultados...</td></tr>
                                        ) : fascinantesResults.filter(r => r.is_anonymous).length === 0 ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '24px' }}>No hay resultados registrados aún.</td></tr>
                                        ) : (() => {
                                            const anonData = fascinantesResults.filter(r => r.is_anonymous);
                                            const uniqueAnon = [];
                                            const seenAnon = new Set();
                                            anonData.forEach(r => {
                                                if (!seenAnon.has(r.id)) {
                                                    seenAnon.add(r.id);
                                                    uniqueAnon.push(r);
                                                }
                                            });
                                            return uniqueAnon.map((r, index) => {
                                                const createdDate = new Date(r.created_at);
                                                return (
                                                <tr key={r.id}>
                                                    <td className="admin-num-col">#{uniqueAnon.length - index}</td>
                                                    <td>
                                                        <div className="admin-date-stack">
                                                            <span>{createdDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                            <span>{createdDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td><span className="admin-result-level">{calculateFascinantesLevel(r)}</span></td>
                                                    <td className="admin-dim-col">{r.score_corporal}</td>
                                                    <td className="admin-dim-col">{r.score_mental}</td>
                                                    <td className="admin-dim-col">{r.score_emocional}</td>
                                                    <td className="admin-dim-col">{r.score_social}</td>
                                                    <td className="admin-dim-col">{r.score_espiritual}</td>
                                                    <td className="admin-dim-col">{r.score_financiero}</td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <div className="admin-row-actions">
                                                            <button
                                                                className="admin-btn-gold-sm"
                                                                onClick={() => handleDownloadFascinantesPdf(r)}
                                                                disabled={isGeneratingFascinantesPdf === r.id}
                                                            >
                                                                {isGeneratingFascinantesPdf === r.id ? (
                                                                    <RefreshCw size={14} className="spinning" />
                                                                ) : (
                                                                    <><Download size={14} /> PDF</>
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-btn-delete-icon"
                                                                title="Eliminar resultado en Supabase"
                                                                aria-label={`Eliminar resultado anónimo ${r.id}`}
                                                                onClick={() => setDeleteTarget({
                                                                    table: 'fascinantes_results',
                                                                    matchCol: 'id',
                                                                    matchVal: r.id,
                                                                    title: 'Eliminar resultado anónimo · 6 Dominios',
                                                                    details: [
                                                                        { label: 'Registro', value: `#${uniqueAnon.length - index}` },
                                                                        { label: 'Nivel', value: calculateFascinantesLevel(r) },
                                                                        { label: 'Fecha', value: createdDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) },
                                                                    ],
                                                                    successMessage: 'Resultado anónimo de 6 Dominios eliminado en Supabase.',
                                                                    onDeleted: () => setFascinantesResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                                })}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                                );
                                            });
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingFascinantes ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando resultados...</div>
                                ) : fascinantesResults.filter(r => r.is_anonymous).length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay resultados registrados aún.</div>
                                ) : (() => {
                                    const anonData = fascinantesResults.filter(r => r.is_anonymous);
                                    const uniqueAnon = [];
                                    const seenAnon = new Set();
                                    anonData.forEach(r => {
                                        if (!seenAnon.has(r.id)) {
                                            seenAnon.add(r.id);
                                            uniqueAnon.push(r);
                                        }
                                    });
                                    return uniqueAnon.map((r, index) => (
                                        <div className="mobile-card" key={r.id}>
                                            <div className="mobile-card-header">
                                                <span className="mobile-card-badge">Nivel: {calculateFascinantesLevel(r)}</span>
                                                <span className="status-badge-premium unused mobile-card-status" style={{ fontFamily: 'monospace' }}>#{uniqueAnon.length - index}</span>
                                            </div>
                                            <div className="mobile-card-details-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', margin: '10px 0', textAlign: 'center' }}>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>C:</strong> {r.score_corporal}</div>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>M:</strong> {r.score_mental}</div>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>E:</strong> {r.score_emocional}</div>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>S:</strong> {r.score_social}</div>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>Es:</strong> {r.score_espiritual}</div>
                                                <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>F:</strong> {r.score_financiero}</div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                            </div>
                                            <div className="mobile-card-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <button 
                                                    className="admin-btn-gold-sm" 
                                                    style={{ flex: 1, justifyContent: 'center', height: '38px' }}
                                                    onClick={() => handleDownloadFascinantesPdf(r)}
                                                    disabled={isGeneratingFascinantesPdf === r.id}
                                                >
                                                    {isGeneratingFascinantesPdf === r.id ? (
                                                        <RefreshCw size={14} className="spinning" />
                                                    ) : (
                                                        <><Download size={14} /> Descargar PDF</>
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn-delete-icon"
                                                    style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                    title="Eliminar resultado en Supabase"
                                                    aria-label={`Eliminar resultado anónimo ${r.id}`}
                                                    onClick={() => setDeleteTarget({
                                                        table: 'fascinantes_results',
                                                        matchCol: 'id',
                                                        matchVal: r.id,
                                                        title: 'Eliminar resultado anónimo · 6 Dominios',
                                                        details: [
                                                            { label: 'Registro', value: `#${uniqueAnon.length - index}` },
                                                            { label: 'Nivel', value: calculateFascinantesLevel(r) },
                                                            { label: 'Fecha', value: new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) },
                                                        ],
                                                        successMessage: 'Resultado anónimo de 6 Dominios eliminado en Supabase.',
                                                        onDeleted: () => setFascinantesResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                    })}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Fascinantes Resultados Registrados ── */}
                {
                    activeSection === 'fascinantes-registrados' && (() => {
                        const regData = fascinantesResults.filter(r => !r.is_anonymous);
                        const uniqueReg = [];
                        const seenRegEmails = new Set();
                        regData.forEach(r => {
                            const email = r.email?.toLowerCase().trim();
                            if (email) {
                                if (!seenRegEmails.has(email)) {
                                    seenRegEmails.add(email);
                                    uniqueReg.push(r);
                                }
                            } else {
                                uniqueReg.push(r);
                            }
                        });

                        const enrichedReg = uniqueReg.map((r) => ({
                            r,
                            level: calculateFascinantesLevel(r),
                            usage: allCodeUsages.find((u) =>
                                u.user_email?.toLowerCase() === r.email?.toLowerCase() &&
                                (u.program === 'Fascinantes' || !u.program)
                            ),
                        }));

                        const qReg = filterFascinantesSearch.trim().toLowerCase();
                        const filteredReg = enrichedReg.filter(({ r, usage, level }) => {
                            if (!qReg) return true;
                            const accessLabel = usage ? usage.code : 'pagado';
                            const haystack = `${r.full_name || ''} ${r.email || ''} ${r.commercial_name || ''} ${accessLabel} ${level || ''}`.toLowerCase();
                            return haystack.includes(qReg);
                        });

                        return (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><User size={20} /> Resultados con registro · 6 Dominios</h2>
                                <div className="header-actions-group">
                                    <div className="transaction-filters" style={{ marginRight: '15px', border: 'none', padding: 0, background: 'none' }}>
                                        <div className="filter-group">
                                            <input type="date" value={fascinantesDateFrom} onChange={(e) => setFascinantesDateFrom(e.target.value)} />
                                        </div>
                                        <div className="filter-group">
                                            <input type="date" value={fascinantesDateTo} onChange={(e) => setFascinantesDateTo(e.target.value)} />
                                        </div>
                                        <button onClick={() => fetchFascinantesResults()} className="btn-refresh-boxed" style={{ height: '38px' }} title="Aplicar filtros">
                                            <Filter size={16} />
                                        </button>
                                        <button onClick={() => { setFascinantesDateFrom(''); setFascinantesDateTo(''); fetchFascinantesResults('', ''); }} className="btn-refresh-boxed" style={{ height: '38px' }} title="Limpiar filtros">
                                            <RefreshCw size={16} className={loadingFascinantes ? 'spinning' : ''} />
                                        </button>
                                        <button
                                            onClick={() => handleDownloadFascinantesExcel(filteredReg.map((item) => item.r), 'Reporte_Fascinantes_Registrados')}
                                            className="admin-btn-gold-sm"
                                            style={{ height: '38px' }}
                                        >
                                            <Download size={16} /> Excel
                                        </button>
                                    </div>
                                    <span className="registros-badge">
                                        {qReg ? `${filteredReg.length} / ${uniqueReg.length}` : `${filteredReg.length}`} registros
                                    </span>
                                </div>
                            </div>

                            <div className="admin-toolbar">
                                <div className="admin-search-box">
                                    <Search size={15} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por nombre, correo, código de acceso o comercial..."
                                        value={filterFascinantesSearch}
                                        onChange={(e) => setFilterFascinantesSearch(e.target.value)}
                                    />
                                    {filterFascinantesSearch && (
                                        <button
                                            type="button"
                                            className="admin-search-clear"
                                            onClick={() => setFilterFascinantesSearch('')}
                                            aria-label="Limpiar búsqueda"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view admin-table-fullheight-toolbar">
                                <table className="codes-table admin-table-6dom">
                                    <thead>
                                        <tr>
                                            <th className="admin-num-col">#</th>
                                            <th>Participante</th>
                                            <th>Fecha</th>
                                            <th>Resultado / Acceso</th>
                                            <th className="admin-dim-col" title="Dominio Corporal">C.</th>
                                            <th className="admin-dim-col" title="Dominio Mental">M.</th>
                                            <th className="admin-dim-col" title="Dominio Emocional">E.</th>
                                            <th className="admin-dim-col" title="Dominio Social">S.</th>
                                            <th className="admin-dim-col" title="Dominio Espiritual">Es.</th>
                                            <th className="admin-dim-col" title="Dominio Financiero">F.</th>
                                            <th style={{ textAlign: 'center', width: '116px' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingFascinantes ? (
                                            <tr><td colSpan="11" style={{ textAlign: 'center', padding: '24px' }}>Cargando resultados...</td></tr>
                                        ) : filteredReg.length === 0 ? (
                                            <tr><td colSpan="11" style={{ textAlign: 'center', padding: '24px' }}>{qReg ? 'No hay resultados que coincidan con la búsqueda.' : 'No hay resultados registrados aún.'}</td></tr>
                                        ) : (
                                            filteredReg.map(({ r, usage, level }, index) => {
                                                const createdDate = new Date(r.created_at);
                                                return (
                                                <tr key={r.id}>
                                                    <td className="admin-num-col">#{filteredReg.length - index}</td>
                                                    <td>
                                                        <div className="admin-person-cell">
                                                            <div className="admin-person-name-row">
                                                                <span className="admin-person-name">{formatPersonName(r.full_name, 'Sin nombre')}</span>
                                                            </div>
                                                            {(r.email || r.birth_date) && (
                                                                <div className="admin-person-meta">
                                                                    {r.email && (
                                                                        <span className="admin-email-cell">
                                                                            <span>{r.email}</span>
                                                                            <button
                                                                                type="button"
                                                                                className="admin-copy-inline"
                                                                                title="Copiar correo"
                                                                                onClick={() => {
                                                                                    navigator.clipboard.writeText(r.email);
                                                                                    setCopySuccess(`6d-${r.id}`);
                                                                                    setTimeout(() => setCopySuccess(''), 1800);
                                                                                }}
                                                                            >
                                                                                {copySuccess === `6d-${r.id}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                            </button>
                                                                        </span>
                                                                    )}
                                                                    {r.birth_date && (
                                                                        <span className="admin-birth-inline">Nac: {r.birth_date}</span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="admin-date-stack">
                                                            <span>{createdDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                            <span>{createdDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="admin-result-stack">
                                                            <span className="admin-result-level">{level}</span>
                                                            <div className="admin-access-row">
                                                                {usage ? (
                                                                    <span className="admin-access-code" title="Ingreso con código">{usage.code}</span>
                                                                ) : (
                                                                    <span className="admin-access-paid" title="Ingreso con pago">Pagado</span>
                                                                )}
                                                                {r.commercial_name && (
                                                                    <span className="admin-commercial-tag" title="Comercial">{r.commercial_name}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="admin-dim-col">{r.score_corporal}</td>
                                                    <td className="admin-dim-col">{r.score_mental}</td>
                                                    <td className="admin-dim-col">{r.score_emocional}</td>
                                                    <td className="admin-dim-col">{r.score_social}</td>
                                                    <td className="admin-dim-col">{r.score_espiritual}</td>
                                                    <td className="admin-dim-col">{r.score_financiero}</td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <div className="admin-row-actions">
                                                            <button
                                                                className="admin-btn-gold-sm"
                                                                onClick={() => handleDownloadFascinantesPdf(r)}
                                                                disabled={isGeneratingFascinantesPdf === r.id}
                                                            >
                                                                {isGeneratingFascinantesPdf === r.id ? (
                                                                    <RefreshCw size={14} className="spinning" />
                                                                ) : (
                                                                    <><Download size={14} /> PDF</>
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="admin-btn-delete-icon"
                                                                title="Eliminar resultado en Supabase"
                                                                aria-label={`Eliminar resultado de ${r.full_name || r.email || r.id}`}
                                                                onClick={() => setDeleteTarget({
                                                                    table: 'fascinantes_results',
                                                                    matchCol: 'id',
                                                                    matchVal: r.id,
                                                                    title: 'Eliminar resultado · 6 Dominios',
                                                                    details: [
                                                                        { label: 'Nombre', value: formatPersonName(r.full_name, 'Sin nombre') },
                                                                        { label: 'Correo', value: r.email || '-' },
                                                                        { label: 'Nivel', value: level },
                                                                    ],
                                                                    successMessage: `Resultado de "${formatPersonName(r.full_name, r.email || 'participante')}" eliminado en Supabase.`,
                                                                    onDeleted: () => setFascinantesResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                                })}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingFascinantes ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando resultados...</div>
                                ) : filteredReg.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>{qReg ? 'No hay resultados que coincidan con la búsqueda.' : 'No hay resultados registrados aún.'}</div>
                                ) : (
                                    filteredReg.map(({ r, usage, level }, index) => (
                                            <div className="mobile-card" key={r.id}>
                                                <div className="mobile-card-header">
                                                    <span className="mobile-card-badge">Nivel: {level}</span>
                                                    <span className="status-badge-premium unused mobile-card-status" style={{ fontFamily: 'monospace' }}>#{filteredReg.length - index}</span>
                                                </div>
                                                <h4 className="mobile-card-name">{formatPersonName(r.full_name, 'Sin nombre')}</h4>
                                                
                                                <div className="mobile-card-details-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', margin: '10px 0', textAlign: 'center' }}>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>C:</strong> {r.score_corporal}</div>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>M:</strong> {r.score_mental}</div>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>E:</strong> {r.score_emocional}</div>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>S:</strong> {r.score_social}</div>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>Es:</strong> {r.score_espiritual}</div>
                                                    <div style={{background: '#f8fafc', padding: '8px', borderRadius: '8px'}}><strong>F:</strong> {r.score_financiero}</div>
                                                </div>
                                                
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email}</span></div>
                                                </div>
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Tag size={14}/> <span>Acceso: {usage ? usage.code : 'Pagado'}</span></div>
                                                    {r.commercial_name && <div className="mobile-card-detail-item"><User size={14}/> <span>Comercial: {r.commercial_name}</span></div>}
                                                </div>
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                </div>
                                                <div className="mobile-card-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                    <button 
                                                        className="admin-btn-gold-sm" 
                                                        style={{ flex: 1, justifyContent: 'center', height: '38px' }}
                                                        onClick={() => handleDownloadFascinantesPdf(r)}
                                                        disabled={isGeneratingFascinantesPdf === r.id}
                                                    >
                                                        {isGeneratingFascinantesPdf === r.id ? (
                                                            <RefreshCw size={14} className="spinning" />
                                                        ) : (
                                                            <><Download size={14} /> Descargar PDF</>
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="admin-btn-delete-icon"
                                                        style={{ width: '38px', height: '38px', flexShrink: 0 }}
                                                        title="Eliminar resultado en Supabase"
                                                        aria-label={`Eliminar resultado de ${r.full_name || r.email || r.id}`}
                                                        onClick={() => setDeleteTarget({
                                                            table: 'fascinantes_results',
                                                            matchCol: 'id',
                                                            matchVal: r.id,
                                                            title: 'Eliminar resultado · 6 Dominios',
                                                            details: [
                                                                { label: 'Nombre', value: formatPersonName(r.full_name, 'Sin nombre') },
                                                                { label: 'Correo', value: r.email || '-' },
                                                                { label: 'Nivel', value: level },
                                                            ],
                                                            successMessage: `Resultado de "${formatPersonName(r.full_name, r.email || 'participante')}" eliminado en Supabase.`,
                                                            onDeleted: () => setFascinantesResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                        })}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                    ))
                                )}
                            </div>
                        </div>
                        );
                    })()
                }

                {/* ── SECTION: Extraordinarios Resultados Liderazgo ── */}
                {
                    activeSection === 'extraordinarios-liderazgo' && (() => {
                        const filteredLiderazgo = liderazgoResults.filter(r => {
                            const isAnon = r.is_anonymous || (!r.full_name && !r.email);
                            if (liderazgoFilterType === 'registered') return !isAnon;
                            if (liderazgoFilterType === 'anonymous') return isAnon;
                            return true;
                        });

                        const registeredCount = liderazgoResults.filter(r => !r.is_anonymous && (r.full_name || r.email)).length;
                        const anonymousCount = liderazgoResults.filter(r => r.is_anonymous || (!r.full_name && !r.email)).length;

                        return (
                            <div className="admin-card">
                                <div className="admin-card-header responses-header-flex">
                                    <h2><Award size={20} /> Resultados · Liderazgo</h2>
                                    <div className="header-actions-group">
                                        <div className="transaction-filters" style={{ marginRight: '15px', border: 'none', padding: 0, background: 'none' }}>
                                            <div className="filter-group">
                                                <select
                                                    value={liderazgoFilterType}
                                                    onChange={(e) => setLiderazgoFilterType(e.target.value)}
                                                    style={{
                                                        height: '38px',
                                                        borderRadius: '8px',
                                                        border: '1px solid #cbd5e1',
                                                        padding: '0 10px',
                                                        fontSize: '0.85rem',
                                                        color: '#002d44',
                                                        background: 'white',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    <option value="all">Todos ({liderazgoResults.length})</option>
                                                    <option value="registered">Registrados ({registeredCount})</option>
                                                    <option value="anonymous">Anónimos ({anonymousCount})</option>
                                                </select>
                                            </div>
                                            <div className="filter-group">
                                                <input type="date" value={liderazgoDateFrom} onChange={(e) => setLiderazgoDateFrom(e.target.value)} />
                                            </div>
                                            <div className="filter-group">
                                                <input type="date" value={liderazgoDateTo} onChange={(e) => setLiderazgoDateTo(e.target.value)} />
                                            </div>
                                            <button onClick={() => fetchLiderazgoResults()} className="btn-refresh-boxed" style={{ height: '38px' }} title="Aplicar filtros">
                                                <Filter size={16} />
                                            </button>
                                            <button onClick={() => { setLiderazgoDateFrom(''); setLiderazgoDateTo(''); fetchLiderazgoResults('', ''); }} className="btn-refresh-boxed" style={{ height: '38px' }} title="Limpiar filtros">
                                                <RefreshCw size={16} className={loadingLiderazgo ? 'spinning' : ''} />
                                            </button>
                                            <button 
                                                onClick={() => handleDownloadLiderazgoExcel(filteredLiderazgo, `Reporte_Liderazgo_${liderazgoFilterType}`)} 
                                                className="admin-btn-gold-sm" 
                                                style={{ height: '38px' }}
                                            >
                                                <Download size={16} /> Excel
                                            </button>
                                        </div>
                                        <span className="registros-badge">
                                            {filteredLiderazgo.length} registros
                                        </span>
                                    </div>
                                </div>

                                <div className="codes-table-wrapper desktop-table-view admin-table-fullheight">
                                    <table className="codes-table admin-table-liderazgo">
                                        <thead>
                                            <tr>
                                                <th className="admin-num-col">#</th>
                                                <th>Participante</th>
                                                <th>Teléfono</th>
                                                <th>Fecha</th>
                                                <th>Resultado</th>
                                                <th className="admin-dim-col" title="Liderazgo Personal">P.</th>
                                                <th className="admin-dim-col" title="Liderazgo Estratégico">E.</th>
                                                <th className="admin-dim-col" title="Liderazgo Relacional">R.</th>
                                                <th className="admin-dim-col" title="Liderazgo Multiplicador">M.</th>
                                                <th className="admin-dim-col" title="Liderazgo Trascendente">T.</th>
                                                <th style={{ textAlign: 'center', width: '54px' }}>Acción</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loadingLiderazgo ? (
                                                <tr><td colSpan="11" style={{ textAlign: 'center', padding: '24px' }}>Cargando resultados...</td></tr>
                                            ) : filteredLiderazgo.length === 0 ? (
                                                <tr><td colSpan="11" style={{ textAlign: 'center', padding: '24px' }}>No hay resultados registrados aún.</td></tr>
                                            ) : (
                                                filteredLiderazgo.map((r, index) => {
                                                    const isAnon = r.is_anonymous || (!r.full_name && !r.email);
                                                    const waHref = buildWhatsAppHref(r.phone);
                                                    const createdDate = new Date(r.created_at);
                                                    return (
                                                        <tr key={r.id}>
                                                            <td className="admin-num-col">#{filteredLiderazgo.length - index}</td>
                                                            <td>
                                                                <div className="admin-person-cell">
                                                                    <div className="admin-person-name-row">
                                                                        {isAnon ? (
                                                                            <span style={{ color: '#64748b', fontStyle: 'italic', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                                                                                <User size={13} style={{ opacity: 0.6 }} /> Anónimo
                                                                            </span>
                                                                        ) : (
                                                                            <span className="admin-person-name">{formatPersonName(r.full_name, 'Sin nombre')}</span>
                                                                        )}
                                                                        {r.organization && (
                                                                            <span className="admin-org-tag">
                                                                                <Building2 size={11} />
                                                                                {r.organization}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {(!isAnon && (r.email || r.birth_date)) && (
                                                                        <div className="admin-person-meta">
                                                                            {r.email && (
                                                                                <span className="admin-email-cell">
                                                                                    <span>{r.email}</span>
                                                                                    <button
                                                                                        type="button"
                                                                                        className="admin-copy-inline"
                                                                                        title="Copiar correo"
                                                                                        onClick={() => {
                                                                                            navigator.clipboard.writeText(r.email);
                                                                                            setCopySuccess(`lid-${r.id}`);
                                                                                            setTimeout(() => setCopySuccess(''), 1800);
                                                                                        }}
                                                                                    >
                                                                                        {copySuccess === `lid-${r.id}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                                                                    </button>
                                                                                </span>
                                                                            )}
                                                                            {r.birth_date && (
                                                                                <span className="admin-birth-inline">Nac: {r.birth_date}</span>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {waHref ? (
                                                                    <a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-phone-link" title="Abrir WhatsApp">
                                                                        <Phone size={12} /> {r.phone}
                                                                    </a>
                                                                ) : (r.phone || <span style={{ color: '#94a3b8' }}>-</span>)}
                                                            </td>
                                                            <td>
                                                                <div className="admin-date-stack">
                                                                    <span>{createdDate.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                                    <span>{createdDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="admin-result-stack">
                                                                    <span className="admin-result-level">{r.level_label || 'Liderazgo sólido'}</span>
                                                                    <span className="admin-result-total">{r.total_score ?? '-'} pts</span>
                                                                </div>
                                                            </td>
                                                            <td className="admin-dim-col">{r.score_personal ?? '-'}</td>
                                                            <td className="admin-dim-col">{r.score_estrategico ?? '-'}</td>
                                                            <td className="admin-dim-col">{r.score_relacional ?? '-'}</td>
                                                            <td className="admin-dim-col">{r.score_multiplicador ?? '-'}</td>
                                                            <td className="admin-dim-col">{r.score_trascendente ?? '-'}</td>
                                                            <td style={{ textAlign: 'center' }}>
                                                                <button
                                                                    type="button"
                                                                    className="admin-btn-delete-icon"
                                                                    title="Eliminar resultado en Supabase"
                                                                    aria-label={`Eliminar resultado de liderazgo ${isAnon ? r.id : (r.full_name || r.email)}`}
                                                                    onClick={() => setDeleteTarget({
                                                                        table: 'liderazgo_results',
                                                                        matchCol: 'id',
                                                                        matchVal: r.id,
                                                                        title: 'Eliminar resultado · Liderazgo',
                                                                        details: [
                                                                            { label: 'Nombre', value: isAnon ? 'Usuario anónimo' : formatPersonName(r.full_name, 'Sin nombre') },
                                                                            { label: 'Correo', value: isAnon ? '-' : (r.email || '-') },
                                                                            { label: 'Nivel', value: r.level_label || 'Liderazgo sólido' },
                                                                        ],
                                                                        successMessage: `Resultado de liderazgo de "${isAnon ? 'anónimo' : formatPersonName(r.full_name, r.email)}" eliminado en Supabase.`,
                                                                        onDeleted: () => setLiderazgoResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                                    })}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mobile-cards-list">
                                    {loadingLiderazgo ? (
                                        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando resultados...</div>
                                    ) : filteredLiderazgo.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay resultados registrados aún.</div>
                                    ) : (
                                        filteredLiderazgo.map((r, index) => {
                                            const isAnon = r.is_anonymous || (!r.full_name && !r.email);
                                            return (
                                                <div className="mobile-card" key={r.id}>
                                                    <div className="mobile-card-header">
                                                        <span className="mobile-card-badge">Nivel: {r.level_label || 'Liderazgo sólido'}</span>
                                                        <span className="status-badge-premium unused mobile-card-status" style={{ fontFamily: 'monospace' }}>#{filteredLiderazgo.length - index}</span>
                                                    </div>
                                                    <h4 className="mobile-card-name" style={isAnon ? { color: '#64748b', fontStyle: 'italic' } : {}}>
                                                        {isAnon ? 'Usuario Anónimo' : formatPersonName(r.full_name, 'Sin nombre')}
                                                    </h4>
                                                    
                                                    <div className="mobile-card-details-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px', margin: '10px 0', textAlign: 'center' }}>
                                                        <div style={{background: '#f8fafc', padding: '6px 2px', borderRadius: '6px', fontSize: '0.8rem'}}><strong>P:</strong> {r.score_personal ?? '-'}</div>
                                                        <div style={{background: '#f8fafc', padding: '6px 2px', borderRadius: '6px', fontSize: '0.8rem'}}><strong>E:</strong> {r.score_estrategico ?? '-'}</div>
                                                        <div style={{background: '#f8fafc', padding: '6px 2px', borderRadius: '6px', fontSize: '0.8rem'}}><strong>R:</strong> {r.score_relacional ?? '-'}</div>
                                                        <div style={{background: '#f8fafc', padding: '6px 2px', borderRadius: '6px', fontSize: '0.8rem'}}><strong>M:</strong> {r.score_multiplicador ?? '-'}</div>
                                                        <div style={{background: '#f8fafc', padding: '6px 2px', borderRadius: '6px', fontSize: '0.8rem'}}><strong>T:</strong> {r.score_trascendente ?? '-'}</div>
                                                    </div>
                                                    
                                                    {!isAnon && r.email && (
                                                        <div className="mobile-card-details-row">
                                                            <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email}</span></div>
                                                        </div>
                                                    )}
                                                    {!isAnon && r.phone && (
                                                        <div className="mobile-card-details-row">
                                                            <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.phone}</span></div>
                                                        </div>
                                                    )}
                                                    {r.organization && (
                                                        <div className="mobile-card-details-row">
                                                            <div className="mobile-card-detail-item">
                                                                <Building2 size={14} style={{ color: '#0369a1' }} />
                                                                <span style={{ fontWeight: '600', color: '#0369a1' }}>{r.organization}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div className="mobile-card-details-row">
                                                        <div className="mobile-card-detail-item"><Target size={14}/> <span>Puntos Totales: <strong>{r.total_score || '-'}</strong></span></div>
                                                    </div>
                                                    <div className="mobile-card-details-row">
                                                        <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                    </div>
                                                    <div className="mobile-card-actions" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                                        <button
                                                            type="button"
                                                            className="admin-btn-delete-icon"
                                                            style={{ width: 'auto', padding: '0 12px', gap: '6px' }}
                                                            title="Eliminar resultado en Supabase"
                                                            aria-label={`Eliminar resultado de liderazgo ${isAnon ? r.id : (r.full_name || r.email)}`}
                                                            onClick={() => setDeleteTarget({
                                                                table: 'liderazgo_results',
                                                                matchCol: 'id',
                                                                matchVal: r.id,
                                                                title: 'Eliminar resultado · Liderazgo',
                                                                details: [
                                                                    { label: 'Nombre', value: isAnon ? 'Usuario anónimo' : formatPersonName(r.full_name, 'Sin nombre') },
                                                                    { label: 'Correo', value: isAnon ? '-' : (r.email || '-') },
                                                                    { label: 'Nivel', value: r.level_label || 'Liderazgo sólido' },
                                                                ],
                                                                successMessage: `Resultado de liderazgo de "${isAnon ? 'anónimo' : formatPersonName(r.full_name, r.email)}" eliminado en Supabase.`,
                                                                onDeleted: () => setLiderazgoResults((prev) => prev.filter((item) => item.id !== r.id)),
                                                            })}
                                                        >
                                                            <Trash2 size={14} /> <span>Eliminar</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        );
                    })()
                }


            {/* ── MODAL: Ver respuestas ── */}
            {
                selectedResponse && (
                    <div className="responses-modal-overlay" onClick={() => setSelectedResponse(null)}>
                        <div className="responses-modal" onClick={e => e.stopPropagation()}>
                            <div className="responses-modal-header">
                                <div>
                                    <h2>Respuestas del test</h2>
                                    <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#666' }}>
                                        <strong>{formatPersonName(selectedResponse.user_name, 'Sin nombre')}</strong> &nbsp;·&nbsp;
                                        {selectedResponse.user_email} &nbsp;·&nbsp;
                                        <span style={{ color: '#b89b2d', fontWeight: 'bold' }}>Eneatipo {selectedResponse.enneatype}</span> &nbsp;·&nbsp;
                                        Test de {selectedResponse.test_type} preguntas
                                        {selectedResponse.organization_code && selectedResponse.organization_code !== 'NO_CODE' && (
                                            <> &nbsp;·&nbsp; Org: <strong style={{ color: '#3730a3' }}>{selectedResponse.organization_code}</strong></>
                                        )}
                                        {selectedResponse.access_code && (
                                            <> &nbsp;·&nbsp; Código: <strong style={{ color: '#b89b2d', fontFamily: 'monospace' }}>{selectedResponse.access_code}</strong></>
                                        )}
                                    </p>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                                    <button className="admin-btn-gold-sm"
                                        onClick={() => handleDownloadExcel(selectedResponse)}
                                        title="Descargar en Excel">
                                        <Download size={14} /> Excel
                                    </button>
                                    <button className="responses-modal-close" onClick={() => setSelectedResponse(null)}>✕</button>
                                </div>
                            </div>
                            <div className="responses-modal-body">
                                {(() => {
                                    const answers = selectedResponse.answers || [];
                                    const groups = {};
                                    answers.forEach(a => {
                                        const key = a.enneatype || 'Sin tipo';
                                        if (!groups[key]) groups[key] = [];
                                        groups[key].push(a);
                                    });
                                    const sortedKeys = Object.keys(groups).sort((a, b) => Number(a) - Number(b));
                                    let globalIdx = 0;
                                    return sortedKeys.map(typeKey => (
                                        <div key={typeKey} style={{ marginBottom: '24px' }}>
                                            <div style={{
                                                display: 'flex', alignItems: 'center', gap: '10px',
                                                marginBottom: '12px', paddingBottom: '8px',
                                                borderBottom: '2px solid #f0f0f0'
                                            }}>
                                                <span style={{
                                                    background: '#002d44', color: 'white',
                                                    fontWeight: 700, fontSize: '0.82rem',
                                                    padding: '3px 10px', borderRadius: '20px'
                                                }}>Eneatipo {typeKey}</span>
                                                <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                                                    {groups[typeKey].length} preguntas
                                                </span>
                                            </div>
                                            {groups[typeKey].map((a, i) => {
                                                globalIdx++;
                                                const n = globalIdx;
                                                return (
                                                    <div key={i} className="response-item" style={{ marginBottom: '10px' }}>
                                                        <span className="response-number">{n}</span>
                                                        <div className="response-content">
                                                            <p className="response-question">{a.text}</p>
                                                            <span className="response-answer">{a.answer_label || '—'}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>
                )
            }

            {/* ── MODAL: Ver respuestas iniciales ── */}
            {
                selectedInitialResponse && (
                    <div className="responses-modal-overlay" onClick={() => setSelectedInitialResponse(null)}>
                        <div className="responses-modal" onClick={e => e.stopPropagation()}>
                            <div className="responses-modal-header">
                                <div>
                                    <h2>Respuestas del test inicial</h2>
                                    <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#666' }}>
                                        Sesión: <span style={{ fontFamily: 'monospace' }}>{selectedInitialResponse.session_id}</span>
                                    </p>
                                </div>
                                <button className="responses-modal-close" onClick={() => setSelectedInitialResponse(null)}>✕</button>
                            </div>
                            <div className="responses-modal-body">
                                {initialResponseDetails.length === 0 ? (
                                    <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No hay detalles para mostrar.</p>
                                ) : (
                                    (() => {
                                        // Group answers by question type (A, B, C, X, Y, Z, special)
                                        const groups = {};
                                        initialResponseDetails.forEach(a => {
                                            const questionObj = adminQuestions.find(q => q.id === a.question_id);
                                            const type = questionObj?.type || 'A';
                                            if (!groups[type]) groups[type] = [];
                                            groups[type].push({ ...a, questionText: questionObj?.text });
                                        });

                                        // Sort groups using the same order as initialGroupsOrder
                                        const sortedKeys = initialGroupsOrder.filter(k => groups[k]).concat(
                                            Object.keys(groups).filter(k => !initialGroupsOrder.includes(k))
                                        );

                                        let globalIdx = 0;
                                        return sortedKeys.map(typeKey => (
                                            <div key={typeKey} style={{ marginBottom: '24px' }}>
                                                <div style={{
                                                    display: 'flex', alignItems: 'center', gap: '10px',
                                                    marginBottom: '12px', paddingBottom: '8px',
                                                    borderBottom: '2px solid #f0f0f0'
                                                }}>
                                                    <span style={{
                                                        background: '#b89b2d', color: 'white',
                                                        fontWeight: 700, fontSize: '0.82rem',
                                                        padding: '3px 10px', borderRadius: '20px'
                                                    }}>{initialGroupLabels[typeKey] || `Grupo ${typeKey}`}</span>
                                                    <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                                                        {groups[typeKey].length} respuestas
                                                    </span>
                                                </div>
                                                {groups[typeKey].map((a, i) => {
                                                    globalIdx++;
                                                    return (
                                                        <div key={a.id || i} className="response-item" style={{ marginBottom: '15px' }}>
                                                            <span className="response-number" style={{ background: '#002d44', color: 'white' }}>{globalIdx}</span>
                                                            <div className="response-content">
                                                                <p className="response-question" style={{ fontSize: '1.05rem', color: '#002d44', marginBottom: '4px' }}>
                                                                    {a.questionText || `Pregunta ID ${a.question_id}`}
                                                                </p>
                                                                <span className="response-answer" style={{
                                                                    display: 'inline-block',
                                                                    background: '#f9fafb',
                                                                    border: '1px solid #e5e7eb',
                                                                    padding: '6px 12px',
                                                                    borderRadius: '8px',
                                                                    fontWeight: '600',
                                                                    color: '#374151',
                                                                    fontSize: '0.92rem',
                                                                    lineHeight: '1.4'
                                                                }}>
                                                                    {(() => {
                                                                        const qObj = adminQuestions.find(q => q.id === a.question_id) || staticQuestions.find(q => q.id === a.question_id);
                                                                        if (qObj?.type === 'special' && qObj.options) {
                                                                            const val = a.answer;

                                                                            // 1. If it's already a number (new format)
                                                                            const valNum = parseInt(val);
                                                                            if (!isNaN(valNum)) {
                                                                                const opt = qObj.options.find(o => o.value === valNum);
                                                                                if (opt) return opt.label;
                                                                            }

                                                                            // 2. If it's the old format "Algo", "Mucho", etc.
                                                                            const REVERSE_LABELS = {
                                                                                'Muy poco': 1,
                                                                                'Algo': 2,
                                                                                'Mucho': 3,
                                                                                'Totalmente': 4
                                                                            };
                                                                            const mappedValue = REVERSE_LABELS[val];
                                                                            if (mappedValue) {
                                                                                const opt = qObj.options.find(o => o.value === mappedValue);
                                                                                if (opt) return opt.label;
                                                                            }

                                                                            return val || '—';
                                                                        }
                                                                        return a.answer || '—';
                                                                    })()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ));
                                    })()
                                )}
                            </div>
                        </div>
                    </div>
                )
            }


            {/* Hidden wrapper for PDF Generators */}
            <div id="admin-hidden-kit-printable" style={{ display: 'none' }}>
                <ExecutiveKitTemplate
                    data={executiveKitData[selectedType]}
                    type={selectedType}
                    name="Líder"
                />
            </div>

            {pdfReportUser && (
                <div 
                    ref={fascinantesTemplateRef}
                    style={{ position: 'fixed', left: '-9999px', top: 0, width: '800px', background: 'white', zIndex: -1, opacity: 0 }}
                >
                    <FascinantesReportTemplate 
                        userAnswers={pdfReportUser.userAnswers}
                        domainScores={pdfReportUser.domainScores}
                        analysis={pdfReportUser.analysis}
                        userName={pdfReportUser.name}
                        date={pdfReportUser.date}
                        hideQAPages={Object.keys(pdfReportUser.userAnswers).length === 0}
                    />
                </div>
            )}

            {/* Hidden template for Business Diagnostic PDF */}
            <div 
                ref={businessTemplateRef} 
                style={{ position: 'fixed', left: '-9999px', top: 0, width: '800px', background: 'white', zIndex: -1, opacity: 0 }}
            >
                {selectedBusinessReport && <BusinessReportTemplate data={selectedBusinessReport} />}
            </div>
            </main>
            
            {/* ── MODAL: Historial de usos ── */}
            {selectedCodeForUsages && (
                <div className="modal-overlay animate-fade-in" onClick={() => setSelectedCodeForUsages(null)}>
                    <div className="modal-content animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3><RefreshCw size={18} /> Historial de usos: {selectedCodeForUsages.code}</h3>
                            <button className="btn-close-modal" onClick={() => setSelectedCodeForUsages(null)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            {(() => {
                                const rawUsages = allCodeUsages.filter(u => u.code === selectedCodeForUsages.code);
                                // Deduplicate by email: keep only the most recent usage per email
                                const sortedUsages = [...rawUsages].sort((a, b) => new Date(b.used_at) - new Date(a.used_at));
                                const seenEmails = new Map();
                                sortedUsages.forEach(u => {
                                    const key = (u.user_email || '').toLowerCase().trim();
                                    if (!seenEmails.has(key)) {
                                        seenEmails.set(key, u);
                                    }
                                });
                                const usages = Array.from(seenEmails.values());
                                if (usages.length === 0) {
                                    return <p className="no-usages-msg">No hay registros de uso detallados aún para este código.</p>;
                                }
                                return (
                                    <>
                                    <div className="usage-history-table-wrapper desktop-table-view">
                                        <table className="usage-history-table">
                                            <thead>
                                                <tr>
                                                    <th>Correo electrónico</th>
                                                    <th>Programa</th>
                                                    <th style={{ textAlign: 'right' }}>Fecha y hora</th>
                                                    <th style={{ textAlign: 'center' }}>Acción</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {usages.map((u, idx) => (
                                                    <tr key={u.id || idx}>
                                                        <td>{u.user_email}</td>
                                                        <td>
                                                            <span className={`program-badge ${u.program.toLowerCase()}`}>
                                                                {u.program}
                                                            </span>
                                                        </td>
                                                        <td style={{ textAlign: 'right', color: '#64748b' }}>
                                                            {new Date(u.used_at).toLocaleString('es-CO', {
                                                                day: '2-digit',
                                                                month: '2-digit',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            {u.id ? (
                                                                <button
                                                                    type="button"
                                                                    className="admin-btn-delete-icon"
                                                                    title="Eliminar uso en Supabase"
                                                                    aria-label={`Eliminar uso de ${u.user_email}`}
                                                                    onClick={() => setDeleteTarget({
                                                                        table: 'access_code_usages',
                                                                        matchCol: 'id',
                                                                        matchVal: u.id,
                                                                        title: 'Eliminar registro de uso',
                                                                        details: [
                                                                            { label: 'Código', value: selectedCodeForUsages.code },
                                                                            { label: 'Correo', value: u.user_email || '-' },
                                                                            { label: 'Programa', value: u.program || '-' },
                                                                        ],
                                                                        successMessage: `Uso de "${u.user_email}" eliminado en Supabase.`,
                                                                        onDeleted: () => setAllCodeUsages((prev) => prev.filter((item) => item.id !== u.id)),
                                                                    })}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            ) : '-'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="mobile-cards-list">
                                        {usages.map((u, idx) => (
                                            <div className="mobile-card" key={u.id || idx}>
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Mail size={14}/> <span>{u.user_email}</span></div>
                                                </div>
                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Tag size={14}/> <span className={`program-badge ${u.program.toLowerCase()}`}>{u.program}</span></div>
                                                    <div className="mobile-card-detail-item"><Calendar size={14}/> <span style={{color: '#64748b', fontSize: '0.8rem'}}>{new Date(u.used_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                </div>
                                                {u.id && (
                                                    <div className="mobile-card-actions" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                                        <button
                                                            type="button"
                                                            className="admin-btn-delete-icon"
                                                            style={{ width: 'auto', padding: '0 12px', gap: '6px' }}
                                                            title="Eliminar uso en Supabase"
                                                            onClick={() => setDeleteTarget({
                                                                table: 'access_code_usages',
                                                                matchCol: 'id',
                                                                matchVal: u.id,
                                                                title: 'Eliminar registro de uso',
                                                                details: [
                                                                    { label: 'Código', value: selectedCodeForUsages.code },
                                                                    { label: 'Correo', value: u.user_email || '-' },
                                                                    { label: 'Programa', value: u.program || '-' },
                                                                ],
                                                                successMessage: `Uso de "${u.user_email}" eliminado en Supabase.`,
                                                                onDeleted: () => setAllCodeUsages((prev) => prev.filter((item) => item.id !== u.id)),
                                                            })}
                                                        >
                                                            <Trash2 size={14} /> <span>Eliminar</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    </>
                                );
                            })()}
                        </div>
                        <div className="modal-footer">
                            <button className="admin-btn-gold-sm" style={{ padding: '10px 20px', height: 'auto' }} onClick={() => setSelectedCodeForUsages(null)}>
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL: Confirmar eliminación individual de inscripción ── */}
            {workshopToDelete && (
                <div className="modal-overlay animate-fade-in" onClick={() => !deletingWorkshop && setWorkshopToDelete(null)}>
                    <div className="admin-confirm-modal animate-slide-up" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                        <div className="admin-confirm-head">
                            <span className="admin-confirm-icon-danger"><Trash2 size={20} /></span>
                            <div>
                                <h3>Eliminar inscripción</h3>
                                <p>Esta acción eliminará el registro permanentemente de Supabase.</p>
                            </div>
                        </div>
                        <div className="admin-confirm-summary">
                            <div><strong>Participante:</strong> {formatPersonName(workshopToDelete.full_name, 'Sin nombre')}</div>
                            <div><strong>Correo:</strong> {workshopToDelete.email || '-'}</div>
                            <div><strong>Taller:</strong> {workshopToDelete.workshop_name || 'Taller Eneagrama'}</div>
                            <div>
                                <strong>Estado:</strong>{' '}
                                {isWorkshopRowPaid(workshopToDelete) ? (
                                    <span style={{ color: '#dc2626', fontWeight: 700 }}>
                                        PAGADO (${Number(workshopToDelete.amount || 0).toLocaleString('es-CO')}) — Verifica antes de borrar
                                    </span>
                                ) : (
                                    'Pendiente (sin pago confirmado)'
                                )}
                            </div>
                        </div>
                        <div className="admin-confirm-actions">
                            <button
                                type="button"
                                className="admin-btn-cancel-modal"
                                onClick={() => setWorkshopToDelete(null)}
                                disabled={deletingWorkshop}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="admin-btn-danger-solid"
                                onClick={handleConfirmDeleteWorkshop}
                                disabled={deletingWorkshop}
                            >
                                {deletingWorkshop ? <><Loader2 size={15} className="t360-spin" /> Eliminando...</> : <><Trash2 size={15} /> Eliminar definitivamente</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL: Limpieza masiva de duplicados pendientes ── */}
            {duplicatesCleanupTarget && (
                <div className="modal-overlay animate-fade-in" onClick={() => !cleaningDuplicates && setDuplicatesCleanupTarget(null)}>
                    <div className="admin-confirm-modal animate-slide-up" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                        <div className="admin-confirm-head">
                            <span className="admin-confirm-icon-danger"><Trash2 size={20} /></span>
                            <div>
                                <h3>Limpiar inscripciones duplicadas</h3>
                                <p>
                                    Se eliminarán <strong>{duplicatesCleanupTarget.rows.length}</strong> registros repetidos sin pago confirmado en Supabase ({duplicatesCleanupTarget.title}).
                                </p>
                            </div>
                        </div>
                        <div className="admin-confirm-safe-note">
                            <ShieldCheck size={16} />
                            <span>
                                <strong>Regla segura:</strong> ningún registro <em>Pagado</em> será borrado, y por cada persona pendiente se conservará su intento más reciente.
                            </span>
                        </div>
                        <div className="admin-confirm-preview-list">
                            {duplicatesCleanupTarget.rows.slice(0, 8).map((r) => (
                                <div key={r.id} className="admin-confirm-preview-row">
                                    <span><strong>{formatPersonName(r.full_name, r.email || 'Sin nombre')}</strong> · {r.workshop_name || 'Taller'}</span>
                                    <span className="admin-confirm-preview-date">
                                        {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                    </span>
                                </div>
                            ))}
                            {duplicatesCleanupTarget.rows.length > 8 && (
                                <div className="admin-confirm-preview-more">
                                    ... y {duplicatesCleanupTarget.rows.length - 8} registros duplicados más.
                                </div>
                            )}
                        </div>
                        <div className="admin-confirm-actions">
                            <button
                                type="button"
                                className="admin-btn-cancel-modal"
                                onClick={() => setDuplicatesCleanupTarget(null)}
                                disabled={cleaningDuplicates}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="admin-btn-danger-solid"
                                onClick={handleConfirmCleanDuplicates}
                                disabled={cleaningDuplicates}
                            >
                                {cleaningDuplicates ? <><Loader2 size={15} className="t360-spin" /> Limpiando...</> : <><Trash2 size={15} /> Limpiar {duplicatesCleanupTarget.rows.length} duplicados</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* ── MODAL: Lectura integrada Diagnóstico Financiero ── */}
            {selectedFinanzasReport && (
                <div className="modal-overlay animate-fade-in" onClick={() => setSelectedFinanzasReport(null)}>
                    <div
                        className="admin-confirm-modal animate-slide-up"
                        style={{ maxWidth: '780px', width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="admin-confirm-head" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3 style={{ margin: 0 }}>Lectura Integrada — {formatPersonName(selectedFinanzasReport.nombre)}</h3>
                                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>{selectedFinanzasReport.email}</p>
                            </div>
                            <button
                                type="button"
                                className="admin-search-clear"
                                onClick={() => setSelectedFinanzasReport(null)}
                                aria-label="Cerrar informe"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div style={{ overflowY: 'auto', padding: '14px 16px', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', flex: 1 }}>
                            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'inherit', fontSize: '0.88rem', lineHeight: 1.58, color: '#1e293b' }}>
                                {selectedFinanzasReport.text}
                            </pre>
                        </div>
                        <div className="modal-footer" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                            <button
                                type="button"
                                className="admin-btn-gold-sm"
                                style={{ padding: '9px 18px', height: 'auto' }}
                                onClick={() => setSelectedFinanzasReport(null)}
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* ── MODAL: Historial de contacto (Clientes y leads) ── */}
            {selectedContact && (
                <div className="modal-overlay animate-fade-in" style={{ zIndex: 1140 }} onClick={() => setSelectedContact(null)}>
                    <div className="admin-confirm-modal admin-contact-modal animate-slide-up" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Historial de contacto">
                        <div className="admin-confirm-head" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <h3 style={{ margin: 0 }}>{formatPersonName(selectedContact.full_name, 'Sin nombre')}</h3>
                                    <span className={`admin-status-dot-badge ${selectedContact.is_customer ? 'approved' : 'neutral'}`}>
                                        <span className="dot" />
                                        {selectedContact.is_customer ? 'Cliente' : 'Lead'}
                                    </span>
                                </div>
                                <div className="admin-email-cell" style={{ marginTop: '4px' }}>
                                    <span>{selectedContact.email}</span>
                                    <button
                                        type="button"
                                        className="admin-copy-inline"
                                        title="Copiar correo"
                                        onClick={() => {
                                            navigator.clipboard.writeText(selectedContact.email);
                                            setCopySuccess(`modal-${selectedContact.email}`);
                                            setTimeout(() => setCopySuccess(''), 1800);
                                        }}
                                    >
                                        {copySuccess === `modal-${selectedContact.email}` ? <CheckCircle2 size={12} color="#10b981" /> : <Copy size={12} />}
                                    </button>
                                </div>
                            </div>
                            <button type="button" className="admin-search-clear" onClick={() => setSelectedContact(null)} aria-label="Cerrar historial">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="admin-contact-meta-strip">
                            {selectedContact.phone && (
                                <a href={formatWhatsAppUrl(selectedContact.phone)} target="_blank" rel="noopener noreferrer" className="admin-contact-phone-link">
                                    <Phone size={13} /> {selectedContact.phone}
                                </a>
                            )}
                            {selectedContact.organization && (
                                <span className="admin-contact-meta-item"><Building2 size={13} /> {selectedContact.organization}</span>
                            )}
                            {Number(selectedContact.total_paid_cop || 0) > 0 && (
                                <span className="admin-contact-meta-item is-paid"><DollarSign size={13} /> ${Number(selectedContact.total_paid_cop).toLocaleString('es-CO')} COP</span>
                            )}
                        </div>

                        <div className="admin-timeline-title">
                            Historial de participaciones ({Array.isArray(selectedContact.history) ? selectedContact.history.length : 0})
                        </div>
                        <div className="admin-timeline-list">
                            {(Array.isArray(selectedContact.history) ? selectedContact.history : []).map((ev, idx) => (
                                <div className="admin-timeline-item" key={`${ev.label}-${ev.date || idx}-${idx}`}>
                                    <div className="admin-timeline-left">
                                        <span className={`admin-contact-tag cat-${ev.category || 'test'}`}>{ev.label}</span>
                                        {ev.paid && <span className="admin-timeline-paid">Pagado</span>}
                                    </div>
                                    <span className="admin-timeline-date">
                                        {ev.date
                                            ? new Date(ev.date).toLocaleString('es-CO', {
                                                day: '2-digit', month: '2-digit', year: 'numeric',
                                                hour: '2-digit', minute: '2-digit',
                                            })
                                            : 'Sin fecha'}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="admin-confirm-actions" style={{ marginTop: '14px' }}>
                            <button type="button" className="admin-btn-gold-sm" style={{ padding: '8px 18px', height: 'auto' }} onClick={() => setSelectedContact(null)}>
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL: Confirmar eliminación genérica en Supabase ── */}
            {deleteTarget && (
                <div className="modal-overlay animate-fade-in" style={{ zIndex: 1150 }} onClick={() => !deletingRecord && setDeleteTarget(null)}>
                    <div className="admin-confirm-modal animate-slide-up" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                        <div className="admin-confirm-head">
                            <span className="admin-confirm-icon-danger"><Trash2 size={20} /></span>
                            <div>
                                <h3>{deleteTarget.title || 'Eliminar registro'}</h3>
                                <p>Esta acción eliminará el registro permanentemente de Supabase.</p>
                            </div>
                        </div>
                        <div className="admin-confirm-summary">
                            {(deleteTarget.details || []).map((d) => (
                                <div key={d.label}><strong>{d.label}:</strong> {d.value}</div>
                            ))}
                            {deleteTarget.warning && (
                                <div style={{ color: '#dc2626', fontWeight: 700, marginTop: '4px' }}>
                                    {deleteTarget.warning}
                                </div>
                            )}
                        </div>
                        <div className="admin-confirm-actions">
                            <button
                                type="button"
                                className="admin-btn-cancel-modal"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deletingRecord}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="admin-btn-danger-solid"
                                onClick={handleConfirmDeleteRecord}
                                disabled={deletingRecord}
                            >
                                {deletingRecord ? <><Loader2 size={15} className="t360-spin" /> Eliminando...</> : <><Trash2 size={15} /> Eliminar definitivamente</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {adminToast && (
                <div className={`admin-action-toast admin-floating-toast ${adminToast.type === 'error' ? 'error' : ''}`} role="status">
                    {adminToast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                    <span>{adminToast.text}</span>
                </div>
            )}
        </div>
    );
};

export default Admin;
