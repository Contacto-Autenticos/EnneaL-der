import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { getEnesenciaMediaUrl } from '../config/mediaConfig';
import { executiveKitData } from '../data/executiveKitInfo';
import { RefreshCw, Plus, Key, ChevronDown, ChevronUp, Download, CheckCircle2, LogOut, Link, Copy, ExternalLink, BarChart2, BarChart3, CreditCard, Calendar, Filter, Menu, User, Users, X, Eye, EyeOff, Lightbulb, HelpCircle, Ticket, Home, Bell, Mail, Phone, MapPin, Tag, Clock, Trash2, Edit, DollarSign, Award, Target, Building2, ShieldCheck, AlertTriangle, ArrowRight, Lock, Loader2, Search, Compass } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import ExecutiveKitTemplate from '../components/ExecutiveKitTemplate';
import FascinantesReportTemplate from '../components/FascinantesReportTemplate';
import BusinessReportTemplate from '../components/BusinessReportTemplate';
import {
    ResponsiveContainer, BarChart, Bar, LineChart, Line,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import { questions as staticQuestions } from '../data/questions';
import { fascinantesDomains, fascinantesInterpretations } from '../data/fascinantesData';
import { calculateDomainScores, getExpertAnalysis, DOMAIN_STYLES } from '../utils/fascinantesUtils';
import './Test360Espejo.css';
import './Test360Facilitador.css';
import './Admin.css';

const Test360Facilitador = React.lazy(() => import('./Test360Facilitador'));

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
    const [activeSection, setActiveSection] = useState('inscripciones');
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [preguntasOpen, setPreguntasOpen] = useState(false);
    const [respuestasOpen, setRespuestasOpen] = useState(false);
    const [expandedProgram, setExpandedProgram] = useState(null);
    const [codes, setCodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [expandedGroup, setExpandedGroup] = useState(null);
    const [expandedInitialGroup, setExpandedInitialGroup] = useState(null);
    const [selectedType, setSelectedType] = useState('1');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [pdfSuccess, setPdfSuccess] = useState(false);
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
    const [deletingFinanzasEmail, setDeletingFinanzasEmail] = useState(null);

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
    const [workshopToDelete, setWorkshopToDelete] = useState(null);
    const [deletingWorkshop, setDeletingWorkshop] = useState(false);
    const [duplicatesCleanupTarget, setDuplicatesCleanupTarget] = useState(null);
    const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
    const [workshopActionMsg, setWorkshopActionMsg] = useState('');

    // Chart State
    const [chartPeriod, setChartPeriod] = useState('days7'); // 'days7' | 'week' | 'month' | 'year'
    const [chartData, setChartData] = useState([]);
    const [initialChartData, setInitialChartData] = useState([]);
    const [loadingChart, setLoadingChart] = useState(false);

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
        }
    }, [activeSection, isAuthenticated]);

    useEffect(() => {
        if (!selectedFinanzasReport) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setSelectedFinanzasReport(null);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedFinanzasReport]);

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

    const handleDeleteFinanzas = async (row) => {
        if (!row?.email) return;
        const ok = window.confirm(`¿Eliminar definitivamente el diagnóstico financiero de ${row.nombre || row.email}? Esta acción no se puede deshacer.`);
        if (!ok) return;
        setDeletingFinanzasEmail(row.email);
        try {
            const { error } = await supabase
                .from('evaluaciones_finanzas')
                .delete()
                .eq('email', row.email);
            if (error) throw error;
            setFinanzasResults((prev) => prev.filter((item) => item.email !== row.email));
        } catch (error) {
            console.error('Error deleting finanzas row:', error);
            window.alert('No se pudo eliminar el registro. Verifica permisos RLS en Supabase.');
        } finally {
            setDeletingFinanzasEmail(null);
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
                r.full_name || '',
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
                name: r.full_name || 'Usuario Anónimo',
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

    // Build chart data from testResponses whenever period changes
    useEffect(() => {
        buildChartData(testResponses, chartPeriod, setChartData);
    }, [testResponses, chartPeriod]);

    useEffect(() => {
        buildChartData(initialResponses, chartPeriod, setInitialChartData);
    }, [initialResponses, chartPeriod]);

    const buildChartData = (responses, period, setter) => {
        const counts = {};
        const now = new Date();

        // Initialize slots if days7
        if (period === 'days7') {
            const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(now.getDate() - i);
                const key = `${days[d.getDay()]} ${d.getDate()}`;
                counts[key] = 0;
            }
        }

        (responses || []).forEach(r => {
            const d = new Date(r.created_at);
            let key;
            if (period === 'days7') {
                const diffDays = Math.floor((now - d) / 86400000);
                if (diffDays > 6) return;
                const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
                key = `${days[d.getDay()]} ${d.getDate()}`;
                if (!(key in counts)) return; // Should not happen with pre-init
            }
            else if (period === 'week') {
                const startOfYear = new Date(d.getFullYear(), 0, 1);
                const weekNum = Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
                key = `Sem ${weekNum} ${d.getFullYear()}`;
            } else if (period === 'month') {
                const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
                key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            } else {
                key = String(d.getFullYear());
            }
            counts[key] = (counts[key] || 0) + 1;
        });
        const sorted = Object.entries(counts)
            .map(([label, usuarios]) => ({ label, usuarios }))
            .slice(-12);
        setter(sorted);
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

    const handleDeleteCoupon = async (id) => {
        if (!window.confirm('¿Estás seguro de que deseas eliminar este cupón?')) return;
        try {
            const { error } = await supabase
                .from('coupons')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchCoupons();
        } catch (error) {
            console.error('Error deleting coupon:', error);
            alert('Error al eliminar el cupón.');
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
            const { error } = await supabase
                .from('workshop_registrations')
                .delete()
                .eq('id', workshopToDelete.id);

            if (error) throw error;
            setWorkshopRegistrations((prev) => prev.filter((item) => item.id !== workshopToDelete.id));
            setWorkshopActionMsg(`Registro de "${workshopToDelete.full_name || workshopToDelete.email || 'participante'}" eliminado en Supabase.`);
            setTimeout(() => setWorkshopActionMsg(''), 4500);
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

    const handleDeleteAffiliate = async (id) => {
        if (!window.confirm('¿Estás seguro de eliminar este código de afiliado?')) return;
        try {
            const { error } = await supabase
                .from('affiliate_codes')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchAffiliates();
        } catch (error) {
            console.error('Error deleting affiliate:', error);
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

    const handleCopyLink = (path) => {
        const fullLink = `${window.location.origin}${path}`;
        navigator.clipboard.writeText(fullLink);
        setCopySuccess(path);
        setTimeout(() => setCopySuccess(''), 2000);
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

    const handleDownloadPdf = async () => {
        const kitRoot = document.getElementById('admin-hidden-kit-printable');
        if (!kitRoot || isGeneratingPdf) return;

        try {
            setIsGeneratingPdf(true);
            setPdfSuccess(false);

            // Make it visible but off-screen for html2canvas to work properly
            kitRoot.style.display = 'block';
            kitRoot.style.position = 'absolute';
            kitRoot.style.left = '-9999px';
            kitRoot.style.top = '0';

            // Wait a moment for React to render the component fully with the new selectedType
            await new Promise(resolve => setTimeout(resolve, 500));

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

            pdf.save(`Plan-de-Accion-Eneatipo-${selectedType}.pdf`);
            setPdfSuccess(true);

            setTimeout(() => setPdfSuccess(false), 3000);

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
            [e('Nombre'), e(response.user_name || '-')],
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
                    e(r.full_name),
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
                e(isAnon ? 'Anónimo' : (r.full_name || 'Anónimo')),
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
            <aside className={`admin-sidebar ${isMobileSidebarOpen ? 'open' : ''}`}>
                <div className="admin-sidebar-brand">
                    <img src="/marca/logo-moneda.png" alt="Auténticos" className="admin-sidebar-logo" />
                    <div className="admin-sidebar-brand-copy">
                        <span className="admin-sidebar-brand-name">ENESENCIA <span>ADMIN</span></span>
                        <span className="admin-sidebar-brand-sub">Gestión de programas</span>
                    </div>
                </div>

                <nav className="admin-sidebar-nav">
                    <div className="admin-nav-group-label">Operación</div>
                    <button className={`admin-nav-item ${activeSection === 'inscripciones' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('inscripciones'); setIsMobileSidebarOpen(false); }}>
                        <Calendar size={16} /> Inscripciones Taller
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'sesiones-info' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('sesiones-info'); setIsMobileSidebarOpen(false); }}>
                        <Users size={16} /> Sesiones Info MLT
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'diagnostico-empresarial' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('diagnostico-empresarial'); setIsMobileSidebarOpen(false); }}>
                        <BarChart2 size={16} /> Diagnóstico Empr.
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'diagnostico-financiero' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('diagnostico-financiero'); setIsMobileSidebarOpen(false); }}>
                        <DollarSign size={16} /> Diagnóstico Fin.
                    </button>
                    <button
                        type="button"
                        className={`admin-nav-item admin-nav-item-360 ${activeSection === 'test-360' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('test-360'); setIsMobileSidebarOpen(false); }}
                    >
                        <Compass size={16} /> Panel Test 360
                    </button>

                    <div className="admin-nav-group-label">Accesos y enlaces</div>
                    <button className={`admin-nav-item ${activeSection === 'codigos' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('codigos'); setIsMobileSidebarOpen(false); }}>
                        <Key size={16} /> Códigos de acceso
                    </button>
                    <button className={`admin-nav-item ${activeSection === 'compartir' ? 'active' : ''}`}
                        onClick={() => { setActiveSection('compartir'); setIsMobileSidebarOpen(false); }}>
                        <Link size={16} /> Links para compartir
                    </button>

                    <div className="admin-nav-group-label">Programas</div>
                    <button 
                        className={`admin-nav-program ${expandedProgram === 'genuinos' ? 'active' : ''}`}
                        onClick={() => setExpandedProgram(expandedProgram === 'genuinos' ? null : 'genuinos')}
                    >
                        GENUINOS
                        <ChevronDown size={14} style={{ transform: expandedProgram === 'genuinos' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }} />
                    </button>
                    
                    {expandedProgram === 'genuinos' && (
                        <div className="admin-nav-program-content">
                            <button className={`admin-nav-item ${activeSection === 'cupones' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('cupones'); setIsMobileSidebarOpen(false); }}>
                                <Ticket size={16} /> Descuentos
                            </button>
                            <button className={`admin-nav-item ${activeSection === 'afiliados' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('afiliados'); setIsMobileSidebarOpen(false); }}>
                                <Plus size={16} /> Afiliados
                            </button>
                            <button className={`admin-nav-item ${activeSection === 'plan' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('plan'); setIsMobileSidebarOpen(false); }}>
                                <Download size={16} /> Plan de acción
                            </button>

                            <button
                                className={`admin-nav-item ${activeSection === 'preguntas-inicial' || activeSection === 'preguntas-avanzado' ? 'active' : ''}`}
                                onClick={() => setPreguntasOpen(o => !o)}>
                                <HelpCircle size={16} /> Preguntas
                                <ChevronDown size={15} style={{ transform: preguntasOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }} />
                            </button>
                            {preguntasOpen && (
                                <div className="admin-nav-subitems">
                                    <button className={`admin-nav-subitem ${activeSection === 'preguntas-inicial' ? 'active' : ''}`}
                                        onClick={() => { setActiveSection('preguntas-inicial'); setIsMobileSidebarOpen(false); }}>
                                        Test inicial
                                    </button>
                                    <button className={`admin-nav-subitem ${activeSection === 'preguntas-avanzado' ? 'active' : ''}`}
                                        onClick={() => { setActiveSection('preguntas-avanzado'); setIsMobileSidebarOpen(false); }}>
                                        Test avanzado
                                    </button>
                                </div>
                            )}

                            <button
                                className={`admin-nav-item ${activeSection === 'respuestas-inicial' || activeSection === 'respuestas-avanzado' ? 'active' : ''}`}
                                onClick={() => setRespuestasOpen(o => !o)}>
                                <Lightbulb size={16} /> Respuestas
                                <ChevronDown size={15} style={{ transform: respuestasOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }} />
                            </button>
                            {respuestasOpen && (
                                <div className="admin-nav-subitems">
                                    <button className={`admin-nav-subitem ${activeSection === 'respuestas-inicial' ? 'active' : ''}`}
                                        onClick={() => { setActiveSection('respuestas-inicial'); setIsMobileSidebarOpen(false); }}>
                                        Test inicial
                                    </button>
                                    <button className={`admin-nav-subitem ${activeSection === 'respuestas-avanzado' ? 'active' : ''}`}
                                        onClick={() => { setActiveSection('respuestas-avanzado'); setIsMobileSidebarOpen(false); }}>
                                        Test avanzado
                                    </button>
                                </div>
                            )}

                            <button className={`admin-nav-item ${activeSection === 'graficas' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('graficas'); setIsMobileSidebarOpen(false); }}>
                                <BarChart2 size={16} /> Gráficas
                            </button>
                            <button className={`admin-nav-item ${activeSection === 'transacciones' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('transacciones'); setIsMobileSidebarOpen(false); }}>
                                <CreditCard size={16} /> Transacciones
                            </button>
                        </div>
                    )}

                    <button 
                        className={`admin-nav-program ${expandedProgram === 'fascinantes' ? 'active' : ''}`}
                        onClick={() => setExpandedProgram(expandedProgram === 'fascinantes' ? null : 'fascinantes')}
                    >
                        FASCINANTES
                        <ChevronDown size={14} style={{ transform: expandedProgram === 'fascinantes' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }} />
                    </button>
                    {expandedProgram === 'fascinantes' && (
                        <div className="admin-nav-program-content">
                            <button className={`admin-nav-item ${activeSection === 'fascinantes-anonimos' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('fascinantes-anonimos'); setIsMobileSidebarOpen(false); }}>
                                <User size={15} /> Usuarios Anónimos
                            </button>
                            <button className={`admin-nav-item ${activeSection === 'fascinantes-registrados' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('fascinantes-registrados'); setIsMobileSidebarOpen(false); }}>
                                <Users size={15} /> Usuarios Registrados
                            </button>
                        </div>
                    )}

                    <button 
                        className={`admin-nav-program ${expandedProgram === 'extraordinarios' ? 'active' : ''}`}
                        onClick={() => setExpandedProgram(expandedProgram === 'extraordinarios' ? null : 'extraordinarios')}
                    >
                        EXTRAORDINARIOS
                        <ChevronDown size={14} style={{ transform: expandedProgram === 'extraordinarios' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }} />
                    </button>
                    {expandedProgram === 'extraordinarios' && (
                        <div className="admin-nav-program-content">
                            <button className={`admin-nav-item ${activeSection === 'extraordinarios-liderazgo' ? 'active' : ''}`}
                                onClick={() => { setActiveSection('extraordinarios-liderazgo'); setIsMobileSidebarOpen(false); }}>
                                <Award size={16} /> Test de Liderazgo
                            </button>
                        </div>
                    )}

                    <button 
                        className={`admin-nav-program admin-nav-program-muted ${expandedProgram === 'trascendentes' ? 'active' : ''}`}
                        onClick={() => setExpandedProgram(expandedProgram === 'trascendentes' ? null : 'trascendentes')}
                    >
                        <span>TRASCENDENTES</span>
                        <span className="admin-nav-soon-pill">Pronto</span>
                    </button>
                    {expandedProgram === 'trascendentes' && (
                        <div className="admin-nav-program-content placeholder">
                            <span>Módulo en preparación.</span>
                        </div>
                    )}

                    <button 
                        className={`admin-nav-program admin-nav-program-muted ${expandedProgram === 'conscientes' ? 'active' : ''}`}
                        onClick={() => setExpandedProgram(expandedProgram === 'conscientes' ? null : 'conscientes')}
                    >
                        <span>CONSCIENTES</span>
                        <span className="admin-nav-soon-pill">Pronto</span>
                    </button>
                    {expandedProgram === 'conscientes' && (
                        <div className="admin-nav-program-content placeholder">
                            <span>Módulo en preparación.</span>
                        </div>
                    )}
                </nav>

                <div 
                    className="admin-sidebar-user-info" 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    title={adminEmail || 'Administrador'}
                >
                    <div className="admin-sidebar-avatar">
                        {adminEmail ? adminEmail.charAt(0).toUpperCase() : 'A'}
                    </div>
                    <div className="admin-sidebar-user-meta">
                        <div className="admin-sidebar-user-label">Administrador</div>
                        <div className="admin-sidebar-user-email">{adminEmail || 'Administrador'}</div>
                    </div>
                    <ChevronDown size={15} style={{ transform: isUserMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: '#94a3b8', flexShrink: 0 }} />
                </div>
                
                {isUserMenuOpen && (
                    <div className="admin-sidebar-user-menu">
                        <button onClick={handleSubscribeToPush} className="admin-sidebar-logout admin-sidebar-action-alert">
                            <Bell size={15} /> Suscribirse a alertas
                        </button>
                        <button onClick={() => navigate('/')} className="admin-sidebar-logout admin-sidebar-action-home">
                            <Home size={15} /> Volver al portal
                        </button>
                        <button onClick={handleLogout} className="admin-sidebar-logout admin-sidebar-logout-danger">
                            <LogOut size={15} /> Cerrar sesión
                        </button>
                    </div>
                )}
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
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingBusiness ? (
                                        <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>Cargando diagnósticos...</td></tr>
                                    ) : filteredBiz.length === 0 ? (
                                        <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>No se han encontrado registros.</td></tr>
                                    ) : (
                                        filteredBiz.map((r) => {
                                            const waHref = buildWhatsAppHref(r.phone);
                                            return (
                                            <tr key={r.id}>
                                                <td style={{ fontWeight: '700', color: '#002d44' }}>{r.company_name}</td>
                                                <td>{r.resp_name} {r.resp_lastname}</td>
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
                                        <h4 className="mobile-card-name">{r.resp_name} {r.resp_lastname}</h4>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Tag size={14}/> <span>{r.resp_role}</span></div>
                                        </div>
                                        <div className="mobile-card-details-row">
                                            <div className="mobile-card-detail-item"><Mail size={14}/> <span>{r.email}</span></div>
                                            <div className="mobile-card-detail-item"><Phone size={14}/> <span>{r.phone}</span></div>
                                        </div>
                                        <div className="mobile-card-actions">
                                            <button 
                                                onClick={() => handleDownloadBusinessPdf(r)}
                                                className="admin-btn-gold-sm"
                                                disabled={isGeneratingBusinessPdf === r.id}
                                                style={{ width: '100%', justifyContent: 'center', height: '38px' }}
                                            >
                                                {isGeneratingBusinessPdf === r.id ? <RefreshCw size={14} className="spinning" /> : <Download size={14} />} 
                                                Descargar PDF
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
                                                <td style={{ fontWeight: 700, color: '#002d44' }}>{r.nombre || 'N/A'}</td>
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
                                                            onClick={() => setSelectedFinanzasReport({ nombre: r.nombre || r.email, email: r.email, text: r.informe_asesor })}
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
                                                        title="Eliminar registro"
                                                        disabled={deletingFinanzasEmail === r.email}
                                                        onClick={() => handleDeleteFinanzas(r)}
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
                                                title="Eliminar registro"
                                                disabled={deletingFinanzasEmail === r.email}
                                                onClick={() => handleDeleteFinanzas(r)}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <h4 className="mobile-card-name">{r.nombre || 'N/A'}</h4>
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
                                                    onClick={() => setSelectedFinanzasReport({ nombre: r.nombre || r.email, email: r.email, text: r.informe_asesor })}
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

                {/* ── SECTION: Códigos de acceso ── */}
                {activeSection === 'codigos' && (
                    <div className="admin-card">
                        <div className="admin-card-header">
                            <h2><Key size={20} /> Códigos de acceso</h2>
                        </div>
                        <div className="code-generator-section">
                            <div className="code-gen-row">
                                <label className="code-gen-label">
                                    <input 
                                        type="checkbox" 
                                        checked={isMultiUse} 
                                        onChange={(e) => setIsMultiUse(e.target.checked)}
                                        style={{ width: '20px', height: '20px', accentColor: '#b89b2d' }}
                                    />
                                    <span>Código Multiuso (Evento)</span>
                                </label>

                                <div className="code-gen-expiry">
                                    <span style={{ color: '#002855', fontSize: '0.95rem', fontWeight: '600' }}>Fecha de caducidad (Opcional):</span>
                                    <input 
                                        type="datetime-local" 
                                        value={expirationDate}
                                        onChange={(e) => setExpirationDate(e.target.value)}
                                        className="select-admin code-gen-date-input"
                                    />
                                </div>
                            </div>

                            <button onClick={handleGenerateCode} disabled={generating} className="btn-generate" style={{ alignSelf: 'flex-start' }}>
                                <Plus size={22} />
                                {generating ? 'Generando...' : 'Nuevo código de acceso'}
                            </button>
                        </div>

                        <div className="codes-list-container">
                            <div className="codes-list-header">
                                <h3>Últimos códigos <span className="admin-count-hint">({codes.length} en total)</span></h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                                    <div className="admin-search-box" style={{ width: '270px', flex: '0 1 270px' }}>
                                        <Search size={14} />
                                        <input
                                            type="text"
                                            placeholder="Buscar código, correo o programa..."
                                            value={filterCodesSearch}
                                            onChange={(e) => setFilterCodesSearch(e.target.value)}
                                        />
                                        {filterCodesSearch && (
                                            <button type="button" className="admin-search-clear" onClick={() => setFilterCodesSearch('')} aria-label="Limpiar búsqueda">
                                                <X size={13} />
                                            </button>
                                        )}
                                    </div>
                                    <button onClick={fetchCodes} className="btn-refresh-boxed" disabled={loading} title="Actualizar" style={{ flexShrink: 0 }}>
                                        <RefreshCw size={16} className={loading ? 'spinning' : ''} />
                                    </button>
                                </div>
                            </div>
                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '460px' }}>
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>Código</th>
                                            <th style={{ textAlign: 'center' }}>Copiar</th>
                                            <th>Tipo</th>
                                            <th>Programa</th>
                                            <th>Estado / Expiración</th>
                                            <th>Uso / Correo</th>
                                            <th>Fecha Uso</th>
                                            <th style={{ textAlign: 'center' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(() => {
                                            const qCode = filterCodesSearch.trim().toLowerCase();
                                            const filteredCodes = codes.filter((item) => {
                                                if (!qCode) return true;
                                                return `${item.code || ''} ${item.used_by || ''} ${item.used_in_program || ''}`.toLowerCase().includes(qCode);
                                            });
                                            if (filteredCodes.length === 0) {
                                                return (
                                                    <tr><td colSpan="8" style={{ textAlign: 'center', padding: '18px' }}>
                                                        {loading ? 'Cargando...' : 'No hay códigos que coincidan.'}
                                                    </td></tr>
                                                );
                                            }
                                            return filteredCodes.slice(0, qCode ? 100 : 50).map((item) => {
                                                const usages = allCodeUsages.filter(u => u.code === item.code);

                                                return (
                                                    <tr key={item.code}>
                                                        <td className="code-cell">{item.code}</td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <button
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(item.code);
                                                                    setCopySuccess(item.code);
                                                                    setTimeout(() => setCopySuccess(''), 2000);
                                                                }}
                                                                className="btn-action-admin"
                                                                title="Copiar código"
                                                                style={{ color: copySuccess === item.code ? '#4ade80' : '#b89b2d', margin: '0 auto' }}
                                                            >
                                                                {copySuccess === item.code ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                                                            </button>
                                                        </td>
                                                        <td>
                                                            <span style={{ 
                                                                fontSize: '0.75rem', 
                                                                padding: '2px 8px', 
                                                                borderRadius: '10px',
                                                                background: item.is_multi_use ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                                                                color: item.is_multi_use ? '#1e40af' : '#334155',
                                                                border: item.is_multi_use ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(148, 163, 184, 0.4)',
                                                                fontWeight: '600'
                                                            }}>
                                                                {item.is_multi_use ? 'Multiuso' : 'Único'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span style={{ 
                                                                fontSize: '0.8rem',
                                                                color: item.used_in_program === 'Fascinantes' ? '#60a5fa' : 
                                                                       item.used_in_program === 'Genuinos' ? '#ddbe3d' : '#94a3b8',
                                                                    fontWeight: item.used_in_program ? '600' : '400'
                                                            }}>
                                                                {item.used_in_program || '-'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                                {(() => {
                                                                    const isDeactivated = item.expires_at && item.expires_at.startsWith('2020-01-01');
                                                                    const isExpired = item.expires_at && new Date(item.expires_at) < new Date() && !isDeactivated;
                                                                    if (item.is_multi_use) {
                                                                        return (
                                                                            <span className={`status-badge ${isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                                                {isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible')}
                                                                            </span>
                                                                        );
                                                                    }
                                                                    return (
                                                                        <span className={`status-badge ${item.is_used || isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                                            {item.is_used ? 'Usado' : (isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible'))}
                                                                        </span>
                                                                    );
                                                                })()}
                                                                {item.expires_at && !item.expires_at.startsWith('2020-01-01') && (
                                                                    <span style={{ fontSize: '0.7rem', color: new Date(item.expires_at) < new Date() ? '#ef4444' : '#94a3b8' }}>
                                                                        Exp: {new Date(item.expires_at).toLocaleDateString()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td style={{ fontSize: '0.8rem', color: '#111827', fontWeight: '500' }}>
                                                            {item.is_multi_use ? (
                                                                <button 
                                                                    onClick={() => setSelectedCodeForUsages(item)}
                                                                    className="btn-view-usages"
                                                                    style={{ 
                                                                        display: 'flex', 
                                                                        alignItems: 'center', 
                                                                        gap: '5px',
                                                                        background: 'none',
                                                                        border: 'none',
                                                                        color: '#1e40af',
                                                                        cursor: 'pointer',
                                                                        padding: '4px 8px',
                                                                        borderRadius: '4px',
                                                                        transition: 'background 0.2s',
                                                                        fontWeight: '600'
                                                                    }}
                                                                >
                                                                    <User size={14} color="#1e40af" />
                                                                    {usages.length} {usages.length === 1 ? 'persona' : 'personas'}
                                                                </button>
                                                            ) : (
                                                                item.used_by || '-'
                                                            )}
                                                        </td>
                                                        <td style={{ fontSize: '0.8rem', color: '#111827', fontWeight: item.used_at ? '500' : '400' }}>
                                                            {item.used_at ? new Date(item.used_at).toLocaleString('es-CO', {
                                                                day: '2-digit',
                                                                month: '2-digit',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            }) : '-'}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            {item.is_multi_use && (!item.expires_at || item.expires_at.startsWith('2020-01-01')) ? (
                                                                <button
                                                                    onClick={() => handleToggleMultiUseCode(item.code, !item.expires_at)}
                                                                    className={`btn-action-admin`}
                                                                    title={!item.expires_at ? 'Desactivar código' : 'Activar código'}
                                                                    style={{ 
                                                                        margin: '0 auto',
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
                                                            ) : '-'}
                                                        </td>
                                                    </tr>
                                                );
                                            });
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {codes.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                        {loading ? 'Cargando...' : 'No hay códigos.'}
                                    </div>
                                ) : (
                                    codes.slice(0, 50).map((item) => {
                                        const usages = allCodeUsages.filter(u => u.code === item.code);
                                        const isDeactivated = item.expires_at && item.expires_at.startsWith('2020-01-01');
                                        const isExpired = item.expires_at && new Date(item.expires_at) < new Date() && !isDeactivated;
                                        
                                        return (
                                            <div className="mobile-card" key={item.code}>
                                                <div className="mobile-card-header">
                                                    <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{item.code}</span>
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(item.code);
                                                            setCopySuccess(item.code);
                                                            setTimeout(() => setCopySuccess(''), 2000);
                                                        }}
                                                        className="btn-action-admin"
                                                        title="Copiar código"
                                                        style={{ color: copySuccess === item.code ? '#4ade80' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                                    >
                                                        {copySuccess === item.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                                    </button>
                                                </div>
                                                
                                                <div className="mobile-card-details-row">
                                                    <span style={{ 
                                                        fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px',
                                                        background: item.is_multi_use ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                                                        color: item.is_multi_use ? '#1e40af' : '#334155',
                                                        border: item.is_multi_use ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(148, 163, 184, 0.4)',
                                                        fontWeight: '600'
                                                    }}>
                                                        {item.is_multi_use ? 'Multiuso' : 'Único'}
                                                    </span>
                                                    
                                                    {item.is_multi_use ? (
                                                        <span className={`status-badge ${isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                            {isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible')}
                                                        </span>
                                                    ) : (
                                                        <span className={`status-badge ${item.is_used || isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                            {item.is_used ? 'Usado' : (isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible'))}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Tag size={14}/> <span>{item.used_in_program || 'Sin programa'}</span></div>
                                                </div>

                                                <div className="mobile-card-details-row">
                                                    {item.is_multi_use ? (
                                                        <button onClick={() => setSelectedCodeForUsages(item)} className="btn-view-usages" style={{ background: 'none', border: 'none', color: '#1e40af', padding: 0, fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                            <User size={14} /> {usages.length} {usages.length === 1 ? 'persona' : 'personas'}
                                                        </button>
                                                    ) : (
                                                        <div className="mobile-card-detail-item"><Mail size={14}/> <span>{item.used_by || 'Sin uso'}</span></div>
                                                    )}
                                                </div>

                                                {item.used_at && (
                                                    <div className="mobile-card-details-row">
                                                        <div className="mobile-card-detail-item"><Calendar size={14}/> <span>Usado: {new Date(item.used_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                    </div>
                                                )}

                                                {item.is_multi_use && (!item.expires_at || item.expires_at.startsWith('2020-01-01')) && (
                                                    <div className="mobile-card-actions">
                                                        <button onClick={() => handleToggleMultiUseCode(item.code, !item.expires_at)} className={`btn-action-admin`} style={{ color: !item.expires_at ? '#ef4444' : '#10b981', border: 'none', background: 'transparent' }}>
                                                            {!item.expires_at ? <EyeOff size={18} /> : <Eye size={18} />} <span style={{fontSize: '0.8rem', fontWeight: '500', marginLeft: '4px'}}>{!item.expires_at ? 'Desactivar' : 'Activar'}</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            <div className="mobile-cards-list">
                                {codes.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                        {loading ? 'Cargando...' : 'No hay códigos.'}
                                    </div>
                                ) : (
                                    codes.slice(0, 50).map((item) => {
                                        const usages = allCodeUsages.filter(u => u.code === item.code);
                                        const isDeactivated = item.expires_at && item.expires_at.startsWith('2020-01-01');
                                        const isExpired = item.expires_at && new Date(item.expires_at) < new Date() && !isDeactivated;
                                        
                                        return (
                                            <div className="mobile-card" key={item.code}>
                                                <div className="mobile-card-header">
                                                    <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{item.code}</span>
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(item.code);
                                                            setCopySuccess(item.code);
                                                            setTimeout(() => setCopySuccess(''), 2000);
                                                        }}
                                                        className="btn-action-admin"
                                                        title="Copiar código"
                                                        style={{ color: copySuccess === item.code ? '#4ade80' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                                    >
                                                        {copySuccess === item.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                                    </button>
                                                </div>
                                                
                                                <div className="mobile-card-details-row">
                                                    <span style={{ 
                                                        fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px',
                                                        background: item.is_multi_use ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                                                        color: item.is_multi_use ? '#1e40af' : '#334155',
                                                        border: item.is_multi_use ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(148, 163, 184, 0.4)',
                                                        fontWeight: '600'
                                                    }}>
                                                        {item.is_multi_use ? 'Multiuso' : 'Único'}
                                                    </span>
                                                    
                                                    {item.is_multi_use ? (
                                                        <span className={`status-badge ${isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                            {isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible')}
                                                        </span>
                                                    ) : (
                                                        <span className={`status-badge ${item.is_used || isExpired || isDeactivated ? 'used' : 'unused'}`}>
                                                            {item.is_used ? 'Usado' : (isDeactivated ? 'Inactivo' : (isExpired ? 'Expirado' : 'Disponible'))}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="mobile-card-details-row">
                                                    <div className="mobile-card-detail-item"><Tag size={14}/> <span>{item.used_in_program || 'Sin programa'}</span></div>
                                                </div>

                                                <div className="mobile-card-details-row">
                                                    {item.is_multi_use ? (
                                                        <button onClick={() => setSelectedCodeForUsages(item)} className="btn-view-usages" style={{ background: 'none', border: 'none', color: '#1e40af', padding: 0, fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                            <User size={14} /> {usages.length} {usages.length === 1 ? 'persona' : 'personas'}
                                                        </button>
                                                    ) : (
                                                        <div className="mobile-card-detail-item"><Mail size={14}/> <span>{item.used_by || 'Sin uso'}</span></div>
                                                    )}
                                                </div>

                                                {item.used_at && (
                                                    <div className="mobile-card-details-row">
                                                        <div className="mobile-card-detail-item"><Calendar size={14}/> <span>Usado: {new Date(item.used_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                                                    </div>
                                                )}

                                                {item.is_multi_use && (!item.expires_at || item.expires_at.startsWith('2020-01-01')) && (
                                                    <div className="mobile-card-actions">
                                                        <button onClick={() => handleToggleMultiUseCode(item.code, !item.expires_at)} className={`btn-action-admin`} style={{ color: !item.expires_at ? '#ef4444' : '#10b981', border: 'none', background: 'transparent' }}>
                                                            {!item.expires_at ? <EyeOff size={18} /> : <Eye size={18} />} <span style={{fontSize: '0.8rem', fontWeight: '500', marginLeft: '4px'}}>{!item.expires_at ? 'Desactivar' : 'Activar'}</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── SECTION: Cupones de descuento ── */}
                {activeSection === 'cupones' && (
                    <div className="admin-card">
                        <div className="admin-card-header">
                            <h2><Ticket size={20} /> Descuentos</h2>
                        </div>

                        <div className="code-generator-section" style={{ background: '#f8fafc', padding: '15px', borderRadius: '12px', marginBottom: '20px' }}>
                            <form onSubmit={handleCreateCoupon} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                    <div className="form-group-admin">
                                        <label>Código</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="text"
                                                value={newCouponCode}
                                                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                                                placeholder="EJ: PROMO20"
                                                className="select-admin"
                                                style={{ background: 'white', padding: '8px', paddingRight: '35px', width: '100%' }}
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setNewCouponCode(generateRandomCoupon())}
                                                title="Generar otro código"
                                                style={{
                                                    position: 'absolute',
                                                    right: '8px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    color: '#b89b2d',
                                                    display: 'flex',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <RefreshCw size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="form-group-admin">
                                        <label>% Desc</label>
                                        <input
                                            type="number"
                                            value={newCouponDiscount}
                                            onChange={(e) => setNewCouponDiscount(e.target.value)}
                                            placeholder="20"
                                            className="select-admin"
                                            style={{ background: 'white', padding: '8px' }}
                                            min="1"
                                            max="100"
                                            required
                                        />
                                    </div>
                                </div>
                                <button type="submit" disabled={generatingCoupon} className="btn-generate">
                                    <Plus size={22} />
                                    {generatingCoupon ? 'Creando...' : 'Nuevo cupón de descuento'}
                                </button>
                            </form>
                        </div>

                        <div className="codes-list-container" style={{ marginTop: '0' }}>
                            <div className="codes-list-header">
                                <h3>Cupones configurados</h3>
                                <button onClick={fetchCoupons} className="btn-refresh" disabled={loadingCoupons} title="Actualizar">
                                    <RefreshCw size={16} className={loadingCoupons ? 'spinning' : ''} />
                                </button>
                            </div>
                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '400px' }}>
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>Código</th>
                                            <th style={{ textAlign: 'center' }}>Copiar</th>
                                            <th style={{ textAlign: 'center' }}>%</th>
                                            <th>Estado</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {coupons.length === 0 ? (
                                            <tr><td colSpan="5" style={{ textAlign: 'center', padding: '10px' }}>
                                                {loadingCoupons ? 'Cargando...' : 'No hay cupones.'}
                                            </td></tr>
                                        ) : (
                                            coupons.map((c) => (
                                                <tr key={c.id}>
                                                    <td className="code-cell">{c.code}</td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <button
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(c.code);
                                                                setCopySuccess(c.code);
                                                                setTimeout(() => setCopySuccess(''), 2000);
                                                            }}
                                                            className="btn-action-admin"
                                                            title="Copiar cupón"
                                                            style={{ color: copySuccess === c.code ? '#4ade80' : '#b89b2d', margin: '0 auto' }}
                                                        >
                                                            {copySuccess === c.code ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                                        </button>
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>{c.discount_percentage}%</td>
                                                    <td>
                                                        <span className={`status-badge ${c.is_active ? 'unused' : 'used'}`}>
                                                            {c.is_active ? 'Activo' : 'Off'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                            <button
                                                                onClick={() => handleToggleCoupon(c.id, c.is_active)}
                                                                className="btn-action-admin refresh"
                                                                title={c.is_active ? 'Desactivar' : 'Activar'}
                                                            >
                                                                <RefreshCw size={14} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteCoupon(c.id)}
                                                                className="btn-action-admin delete"
                                                                title="Eliminar"
                                                            >
                                                                <span style={{ fontSize: '16px', lineHeight: '1' }}>✕</span>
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
                                {coupons.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '10px' }}>
                                        {loadingCoupons ? 'Cargando...' : 'No hay cupones.'}
                                    </div>
                                ) : (
                                    coupons.map((c) => (
                                        <div className="mobile-card" key={c.id}>
                                            <div className="mobile-card-header">
                                                <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{c.code}</span>
                                                <button
                                                    onClick={() => {
                                                        navigator.clipboard.writeText(c.code);
                                                        setCopySuccess(c.code);
                                                        setTimeout(() => setCopySuccess(''), 2000);
                                                    }}
                                                    className="btn-action-admin"
                                                    title="Copiar cupón"
                                                    style={{ color: copySuccess === c.code ? '#4ade80' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                                >
                                                    {copySuccess === c.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                                </button>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Tag size={14}/> <span>{c.discount_percentage}% Descuento</span></div>
                                                <span className={`status-badge ${c.is_active ? 'unused' : 'used'}`}>
                                                    {c.is_active ? 'Activo' : 'Off'}
                                                </span>
                                            </div>
                                            <div className="mobile-card-actions" style={{ justifyContent: 'space-between', padding: '10px', background: '#f8fafc', borderRadius: '8px', marginTop: '10px' }}>
                                                <button
                                                    onClick={() => handleToggleCoupon(c.id, c.is_active)}
                                                    className="btn-action-admin refresh"
                                                    title={c.is_active ? 'Desactivar' : 'Activar'}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none' }}
                                                >
                                                    <RefreshCw size={14} /> <span style={{fontSize: '0.8rem', fontWeight: 500}}>{c.is_active ? 'Desactivar' : 'Activar'}</span>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteCoupon(c.id)}
                                                    className="btn-action-admin delete"
                                                    title="Eliminar"
                                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', color: '#ef4444' }}
                                                >
                                                    <Trash2 size={14} /> <span style={{fontSize: '0.8rem', fontWeight: 500}}>Eliminar</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── SECTION: Afiliados ── */}
                {activeSection === 'afiliados' && (
                    <div className="admin-card">
                        <div className="admin-card-header">
                            <h2><Plus size={20} /> Códigos de Afiliados / Comerciales</h2>
                        </div>

                        <div className="code-generator-section" style={{ background: '#f8fafc', padding: '15px', borderRadius: '12px', marginBottom: '20px' }}>
                            <form onSubmit={handleCreateAffiliate} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                                    <div className="form-group-admin">
                                        <label>Código</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="text"
                                                value={newAffiliateCode}
                                                onChange={(e) => setNewAffiliateCode(e.target.value.toUpperCase())}
                                                placeholder="EJ: COMERCIAL01"
                                                className="select-admin"
                                                style={{ background: 'white', padding: '8px', paddingRight: '35px', width: '100%' }}
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setNewAffiliateCode(generateRandomCoupon())}
                                                title="Generar otro código"
                                                style={{
                                                    position: 'absolute',
                                                    right: '8px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    color: '#b89b2d',
                                                    display: 'flex',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <RefreshCw size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="form-group-admin">
                                        <label>Nombre Comercial</label>
                                        <input
                                            type="text"
                                            value={newAffiliateName}
                                            onChange={(e) => setNewAffiliateName(e.target.value)}
                                            placeholder="Nombre de la persona"
                                            className="select-admin"
                                            style={{ background: 'white', padding: '8px', width: '100%' }}
                                            required
                                        />
                                    </div>
                                    <div className="form-group-admin">
                                        <label>% Descuento</label>
                                        <input
                                            type="number"
                                            value={newAffiliateDiscount}
                                            onChange={(e) => setNewAffiliateDiscount(e.target.value)}
                                            placeholder="20"
                                            className="select-admin"
                                            style={{ background: 'white', padding: '8px', width: '100%' }}
                                            min="1"
                                            max="100"
                                            required
                                        />
                                    </div>
                                </div>
                                <button type="submit" disabled={generatingAffiliate} className="btn-generate">
                                    <Plus size={22} />
                                    {generatingAffiliate ? 'Creando...' : 'Crear código de afiliado'}
                                </button>
                            </form>
                        </div>

                        <div className="codes-list-container" style={{ marginTop: '0' }}>
                            <div className="codes-list-header">
                                <h3>Afiliados configurados</h3>
                                <button onClick={fetchAffiliates} className="btn-refresh" disabled={loadingAffiliates} title="Actualizar">
                                    <RefreshCw size={16} className={loadingAffiliates ? 'spinning' : ''} />
                                </button>
                            </div>
                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '400px' }}>
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>Código</th>
                                            <th style={{ textAlign: 'center' }}>Copiar</th>
                                            <th>Comercial</th>
                                            <th style={{ textAlign: 'center' }}>%</th>
                                            <th>Estado</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {affiliates.length === 0 ? (
                                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '10px' }}>
                                                {loadingAffiliates ? 'Cargando...' : 'No hay afiliados configurados.'}
                                            </td></tr>
                                        ) : (
                                            affiliates.map((a) => (
                                                <tr key={a.id}>
                                                    <td className="code-cell">{a.code}</td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <button
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(a.code);
                                                                setCopySuccess(a.code);
                                                                setTimeout(() => setCopySuccess(''), 2000);
                                                            }}
                                                            className="btn-action-admin"
                                                            title="Copiar código"
                                                            style={{ color: copySuccess === a.code ? '#4ade80' : '#b89b2d', margin: '0 auto' }}
                                                        >
                                                            {copySuccess === a.code ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                                        </button>
                                                    </td>
                                                    <td style={{ fontWeight: '600' }}>{a.commercial_name}</td>
                                                    <td style={{ textAlign: 'center' }}>{a.discount_percentage}%</td>
                                                    <td>
                                                        <span className={`status-badge ${a.is_active ? 'unused' : 'used'}`}>
                                                            {a.is_active ? 'Activo' : 'Off'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                            <button
                                                                onClick={() => handleToggleAffiliate(a.id, a.is_active)}
                                                                className="btn-action-admin refresh"
                                                                title={a.is_active ? 'Desactivar' : 'Activar'}
                                                            >
                                                                <RefreshCw size={14} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteAffiliate(a.id)}
                                                                className="btn-action-admin delete"
                                                                title="Eliminar"
                                                            >
                                                                <span style={{ fontSize: '16px', lineHeight: '1' }}>✕</span>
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
                                {affiliates.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '10px' }}>
                                        {loadingAffiliates ? 'Cargando...' : 'No hay afiliados configurados.'}
                                    </div>
                                ) : (
                                    affiliates.map((a) => (
                                        <div className="mobile-card" key={a.id}>
                                            <div className="mobile-card-header">
                                                <span className="mobile-card-badge" style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{a.code}</span>
                                                <button
                                                    onClick={() => {
                                                        navigator.clipboard.writeText(a.code);
                                                        setCopySuccess(a.code);
                                                        setTimeout(() => setCopySuccess(''), 2000);
                                                    }}
                                                    className="btn-action-admin"
                                                    title="Copiar código"
                                                    style={{ color: copySuccess === a.code ? '#4ade80' : '#b89b2d', border: 'none', background: 'transparent', padding: 0 }}
                                                >
                                                    {copySuccess === a.code ? <CheckCircle2 size={20} /> : <Copy size={20} />}
                                                </button>
                                            </div>
                                            <h4 className="mobile-card-name" style={{ marginBottom: '10px' }}>{a.commercial_name}</h4>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Tag size={14}/> <span>{a.discount_percentage}% Descuento</span></div>
                                                <span className={`status-badge ${a.is_active ? 'unused' : 'used'}`}>
                                                    {a.is_active ? 'Activo' : 'Off'}
                                                </span>
                                            </div>
                                            <div className="mobile-card-actions" style={{ justifyContent: 'space-between', padding: '10px', background: '#f8fafc', borderRadius: '8px', marginTop: '10px' }}>
                                                <button
                                                    onClick={() => handleToggleAffiliate(a.id, a.is_active)}
                                                    className="btn-action-admin refresh"
                                                    title={a.is_active ? 'Desactivar' : 'Activar'}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none' }}
                                                >
                                                    <RefreshCw size={14} /> <span style={{fontSize: '0.8rem', fontWeight: 500}}>{a.is_active ? 'Desactivar' : 'Activar'}</span>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteAffiliate(a.id)}
                                                    className="btn-action-admin delete"
                                                    title="Eliminar"
                                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', color: '#ef4444' }}
                                                >
                                                    <Trash2 size={14} /> <span style={{fontSize: '0.8rem', fontWeight: 500}}>Eliminar</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── SECTION: Plan de Acción ── */}
                {activeSection === 'plan' && (
                    <>
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <h2><Download size={20} /> Generador plan de acción</h2>
                            </div>
                            <div className="pdf-generator-section">
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', marginBottom: '15px' }}>
                                    Descarga el PDF completo para cualquier eneatipo.
                                </p>
                                <div className="form-group-admin" style={{ marginBottom: '15px' }}>
                                    <label htmlFor="type-select">Selecciona el Eneatipo:</label>
                                    <select id="type-select" className="select-admin" value={selectedType}
                                        onChange={(e) => setSelectedType(e.target.value)} disabled={isGeneratingPdf}>
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                            <option key={num} value={num.toString()}>Eneatipo {num}</option>
                                        ))}
                                    </select>
                                </div>
                                <button className="btn-download-pdf" onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
                                    {isGeneratingPdf ? <RefreshCw size={18} className="spinning" /> :
                                        pdfSuccess ? <CheckCircle2 size={18} color="#4ade80" /> : <Download size={18} />}
                                    {isGeneratingPdf ? ' Generando...' : pdfSuccess ? ' ¡Listo!' : ' Descargar PDF'}
                                </button>
                            </div>

                            <div className="pdf-static-manager">
                                <h3 style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Download size={18} /> Pdfs estáticos para descarga del usuario
                                </h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', marginBottom: '15px' }}>
                                    Los archivos PDF estáticos se sirven actualmente desde el bucket dedicado <code style={{ background: '#f0f0f0', padding: '2px 6px', borderRadius: '4px', color: '#002d44' }}>enesencia-media</code> en Cloudflare R2 (sin consumo de ancho de banda). Si regeneras algún PDF aquí, súbelo con el mismo nombre a ese bucket para actualizar la descarga de los usuarios.
                                </p>
                                <div className="static-pdfs-grid">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                        <div key={num} className="static-pdf-card">
                                            <div className="static-pdf-info">
                                                <span className="pdf-type-badge">Tipo {num}</span>
                                                <span className="pdf-filename">Plan-de-Accion-Eneatipo-{num}.pdf</span>
                                            </div>
                                            <button
                                                className="btn-ver-static"
                                                onClick={() => window.open(getEnesenciaMediaUrl(`pdfs/Plan-de-Accion-Eneatipo-${num}.pdf`), '_blank')}
                                                title="Ver PDF guardado actualmente en el servidor"
                                            >
                                                <ExternalLink size={16} /> Ver actual
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* ── SECTION: Modo de Prueba (Global) ── */}
                        <div className="admin-card" style={{ marginTop: '20px' }}>
                            <div className="admin-card-header">
                                <h2><Eye size={20} /> Modo de prueba: Visualización de recuadros</h2>
                            </div>
                            <div style={{ padding: '20px' }}>
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', marginBottom: '15px' }}>
                                    Activa o desactiva estos recuadros para probar su visualización en la página de resultados de <strong>este navegador</strong>.
                                </p>
                                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                                    <button
                                        className={`btn-generate`}
                                        style={{
                                            background: isTestModeActive ? '#dc2626' : 'linear-gradient(135deg, var(--color-primary) 0%, #b89b2d 100%)',
                                            flex: '1',
                                            minWidth: '250px'
                                        }}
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
                                        {isTestModeActive ? (
                                            <><EyeOff size={18} /> Ocultar Plan de Acción</>
                                        ) : (
                                            <><Eye size={18} /> Mostrar Plan de Acción</>
                                        )}
                                    </button>

                                    <button
                                        className={`btn-generate`}
                                        style={{
                                            background: !isProgramTestActive ? 'linear-gradient(135deg, var(--color-primary) 0%, #b89b2d 100%)' : '#dc2626',
                                            flex: '1',
                                            minWidth: '250px'
                                        }}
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
                                        {isProgramTestActive ? (
                                            <><EyeOff size={18} /> Ocultar Programa Avanzado</>
                                        ) : (
                                            <><Eye size={18} /> Mostrar Programa Avanzado</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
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
                                <h2><Link size={20} /> Links oficiales para compartir</h2>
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

                {/* ── SECTION: Preguntas Test Inicial ── */}
                {
                    activeSection === 'preguntas-inicial' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><HelpCircle size={20} /> Preguntas test inicial</h2>
                                <div className="header-actions-group">
                                    <span className="registros-badge">
                                        {adminQuestions.length} activas
                                    </span>
                                </div>
                            </div>
                            <div className="questions-list">
                                {loadingQuestions ? (
                                    <p style={{ padding: '20px', textAlign: 'center' }}>Cargando preguntas...</p>
                                ) : (
                                    initialGroupsOrder.map(groupKey => {
                                        const groupQ = groupedInitialQuestions[groupKey] || [];
                                        const isExpanded = expandedInitialGroup === groupKey;
                                        return (
                                            <div key={groupKey} className="question-group">
                                                <div className={`question-group-header ${isExpanded ? 'active' : ''}`}
                                                    onClick={() => toggleInitialGroup(groupKey)}>
                                                    <span>{initialGroupLabels[groupKey]} ({groupQ.length})</span>
                                                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                </div>
                                                <div className={`question-group-content ${isExpanded ? 'expanded' : ''}`}>
                                                    {groupQ.map(q => (
                                                        <div key={q.id} className="question-item">
                                                            <div className="question-item-top">
                                                                <span className="q-id" style={{ fontSize: '0.85rem' }}>{q.id}.</span>
                                                                {editingId === q.id ? (
                                                                    <textarea className="edit-q-textarea" value={editValue}
                                                                        onChange={(e) => setEditValue(e.target.value)} autoFocus />
                                                                ) : (
                                                                    <span className="q-text" style={{ fontSize: '0.85rem' }}>{q.text}</span>
                                                                )}
                                                            </div>
                                                            <div className="q-actions" style={{ marginTop: '10px' }}>
                                                                {editingId === q.id ? (
                                                                    <>
                                                                        <button onClick={() => handleSaveQuestion(q.id)} className="btn-save-q"
                                                                            disabled={savingId === q.id}>
                                                                            {savingId === q.id ? '...' : 'Guardar'}
                                                                        </button>
                                                                        <button onClick={() => setEditingId(null)} className="btn-cancel-q">Cancelar</button>
                                                                    </>
                                                                ) : (
                                                                    <button onClick={() => handleEditStart(q.id, q.text)} className="btn-edit-q">Editar</button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Preguntas Test Avanzado ── */}
                {
                    activeSection === 'preguntas-avanzado' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><HelpCircle size={20} /> Preguntas test avanzado</h2>
                                <div className="header-actions-group">
                                    <span className="registros-badge">
                                        {adminAdvancedQuestions.length} activas
                                    </span>
                                </div>
                            </div>
                            <div className="questions-list">
                                {loadingQuestions ? (
                                    <p style={{ padding: '20px', textAlign: 'center' }}>Cargando preguntas...</p>
                                ) : (
                                    [1, 2, 3, 4, 5, 6, 7, 8, 9].map(typeNum => {
                                        const typeStr = typeNum.toString();
                                        const groupQ = groupedAdvancedQuestions[typeStr] || [];
                                        const isExpanded = expandedGroup === typeStr;
                                        return (
                                            <div key={typeStr} className="question-group">
                                                <div className={`question-group-header ${isExpanded ? 'active' : ''}`}
                                                    onClick={() => toggleGroup(typeStr)}>
                                                    <span>Eneatipo {typeStr} ({groupQ.length})</span>
                                                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                </div>
                                                <div className={`question-group-content ${isExpanded ? 'expanded' : ''}`}>
                                                    {groupQ.map(q => (
                                                        <div key={q.id} className="question-item">
                                                            <div className="question-item-top">
                                                                <span className="q-id" style={{ fontSize: '0.85rem' }}>{q.id}.</span>
                                                                {editingId === q.id ? (
                                                                    <textarea className="edit-q-textarea" value={editValue}
                                                                        onChange={(e) => setEditValue(e.target.value)} autoFocus />
                                                                ) : (
                                                                    <span className="q-text" style={{ fontSize: '0.85rem' }}>{q.text}</span>
                                                                )}
                                                            </div>
                                                            <div className="q-actions" style={{ marginTop: '10px' }}>
                                                                {editingId === q.id ? (
                                                                    <>
                                                                        <button onClick={() => handleSaveQuestion(q.id, true)} className="btn-save-q"
                                                                            disabled={savingId === q.id}>
                                                                            {savingId === q.id ? '...' : 'Guardar'}
                                                                        </button>
                                                                        <button onClick={() => setEditingId(null)} className="btn-cancel-q">Cancelar</button>
                                                                    </>
                                                                ) : (
                                                                    <button onClick={() => handleEditStart(q.id, q.text)} className="btn-edit-q">Editar</button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Respuestas Avanzado ── */}
                {
                    activeSection === 'respuestas-avanzado' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><Lightbulb size={20} /> Respuestas test avanzado</h2>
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

                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '500px' }}>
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
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingResponses ? (
                                            <tr><td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>Cargando...</td></tr>
                                        ) : testResponses.length === 0 ? (
                                            <tr><td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>No hay respuestas registradas aún.</td></tr>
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
                                                        <td>{r.user_name || '-'}</td>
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
                                                <h4 className="mobile-card-name" style={{ margin: '10px 0' }}>{r.user_name || 'Sin nombre'}</h4>
                                                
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
                                                <div className="mobile-card-actions">
                                                    <button 
                                                        className="btn-ver-respuestas" 
                                                        onClick={() => setSelectedResponse(r)}
                                                        style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '6px' }}
                                                    >
                                                        Ver respuestas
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
                                <h2><Lightbulb size={20} /> Respuestas test inicial</h2>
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

                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '500px' }}>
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
                                                        <button className="btn-ver-respuestas" onClick={() => fetchInitialResponseDetails(r.session_id)} disabled={loadingInitialDetails}>
                                                            {loadingInitialDetails ? 'Cargando...' : 'Ver respuestas'}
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
                                            <div className="mobile-card-actions">
                                                <button 
                                                    className="btn-ver-respuestas" 
                                                    onClick={() => fetchInitialResponseDetails(r.session_id)} 
                                                    disabled={loadingInitialDetails}
                                                    style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '6px' }}
                                                >
                                                    {loadingInitialDetails ? 'Cargando...' : 'Ver respuestas'}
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
                                                                <strong className="admin-person-name">{r.full_name || 'Sin nombre'}</strong>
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
                                            <h4 className="mobile-card-name">{r.full_name || '-'}</h4>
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
                                                        <strong className="admin-person-name">{r.full_name || '-'}</strong>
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
                                        <h4 className="mobile-card-name">{r.full_name || '-'}</h4>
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
                                    </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* ── SECTION: Gráficas ── */}
                {
                    activeSection === 'graficas' && (
                        <div className="charts-main-container">
                            {/* ── PRIMERA GRÁFICA: TEST INICIAL ── */}
                            <div className="admin-card chart-card">
                                <div className="admin-card-header responses-header-flex">
                                    <h2><BarChart2 size={22} /> Actividad test inicial</h2>
                                    <div className="header-actions-group">
                                        <span className="registros-badge">{initialResponses.length} registros totales</span>
                                    </div>
                                </div>

                                <div className="chart-period-tabs">
                                    {[
                                        { id: 'days7', label: '7 días' },
                                        { id: 'month', label: 'Meses' },
                                        { id: 'year', label: 'Años' }
                                    ].map(p => (
                                        <button
                                            key={p.id}
                                            className={`chart-period-btn ${chartPeriod === p.id ? 'active' : ''}`}
                                            onClick={() => setChartPeriod(p.id)}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="chart-wrapper">
                                    {initialChartData.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
                                            No hay datos de sesiones para mostrar.
                                        </div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height={400}>
                                            <BarChart data={initialChartData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                                                <defs>
                                                    <linearGradient id="barGradientInitial" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#b89b2d" />
                                                        <stop offset="100%" stopColor="#8c7a22" />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                                <XAxis
                                                    dataKey="label"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#666', fontSize: 13, dy: 10 }}
                                                    height={60}
                                                />
                                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#666', fontSize: 11 }} allowDecimals={false} />
                                                <Tooltip
                                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', padding: '12px' }}
                                                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                                                />
                                                <Legend verticalAlign="top" align="center" iconType="rect" wrapperStyle={{ paddingBottom: '20px' }} />
                                                <Bar
                                                    name="Usuarios"
                                                    dataKey="usuarios"
                                                    fill="url(#barGradientInitial)"
                                                    radius={[6, 6, 0, 0]}
                                                    barSize={45}
                                                />
                                                <Line
                                                    type="monotone"
                                                    dataKey="usuarios"
                                                    stroke="#002d44"
                                                    strokeWidth={3}
                                                    dot={{ fill: '#002d44', strokeWidth: 2, r: 4 }}
                                                    activeDot={{ r: 6 }}
                                                    name="Tendencia"
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>

                                {initialChartData.length > 0 && (
                                    <div className="chart-metrics">
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{initialChartData.reduce((acc, curr) => acc + curr.usuarios, 0)}</div>
                                            <div className="chart-metric-label">TOTAL SESIONES</div>
                                        </div>
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{(initialChartData.reduce((acc, curr) => acc + curr.usuarios, 0) / initialChartData.length).toFixed(1)}</div>
                                            <div className="chart-metric-label">PROMEDIO / PERÍODO</div>
                                        </div>
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{Math.max(...initialChartData.map(d => d.usuarios))}</div>
                                            <div className="chart-metric-label">MÁXIMO</div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ── SEGUNDA GRÁFICA: TEST AVANZADO ── */}
                            <div className="admin-card chart-card" style={{ marginTop: '30px' }}>
                                <div className="admin-card-header responses-header-flex">
                                    <h2><BarChart2 size={22} /> Actividad test avanzado</h2>
                                    <div className="header-actions-group">
                                        <span className="registros-badge">{testResponses.length} registros totales</span>
                                    </div>
                                </div>

                                <div className="chart-wrapper">
                                    {chartData.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
                                            No hay datos suficientes para mostrar la gráfica.
                                        </div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height={400}>
                                            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                                <XAxis
                                                    dataKey="label"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#666', fontSize: 13, dy: 10 }}
                                                    height={60}
                                                />
                                                <YAxis
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#666', fontSize: 11 }}
                                                    allowDecimals={false}
                                                />
                                                <Tooltip
                                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', padding: '12px' }}
                                                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                                                />
                                                <Legend verticalAlign="top" align="center" iconType="rect" wrapperStyle={{ paddingBottom: '20px' }} />
                                                <Bar
                                                    name="Usuarios"
                                                    dataKey="usuarios"
                                                    fill="#002d44"
                                                    radius={[6, 6, 0, 0]}
                                                    barSize={45}
                                                />
                                                <Line
                                                    type="monotone"
                                                    dataKey="usuarios"
                                                    stroke="#ddbe3d"
                                                    strokeWidth={3}
                                                    dot={{ fill: '#ddbe3d', strokeWidth: 2, r: 4 }}
                                                    activeDot={{ r: 6 }}
                                                    name="Tendencia"
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>

                                {chartData.length > 0 && (
                                    <div className="chart-metrics">
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{chartData.reduce((acc, curr) => acc + curr.usuarios, 0)}</div>
                                            <div className="chart-metric-label">TOTAL USUARIOS</div>
                                        </div>
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{(chartData.reduce((acc, curr) => acc + curr.usuarios, 0) / chartData.length).toFixed(1)}</div>
                                            <div className="chart-metric-label">PROMEDIO / PERÍODO</div>
                                        </div>
                                        <div className="chart-metric-card">
                                            <div className="chart-metric-value">{Math.max(...chartData.map(d => d.usuarios))}</div>
                                            <div className="chart-metric-label">MÁXIMO</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Transacciones ── */}
                {
                    activeSection === 'transacciones' && (
                        <div className="admin-card">
                            <div className="admin-card-header transactions-header">
                                <h2><CreditCard size={20} /> Transacciones Mercado Pago</h2>
                                <div className="transaction-filters">
                                    <div className="filter-group">
                                        <label><Calendar size={14} /> Desde: </label>
                                        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                                    </div>
                                    <div className="filter-group">
                                        <label><Calendar size={14} /> Hasta: </label>
                                        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                                    </div>
                                    <button onClick={() => fetchTransactions()} className="btn-refresh transactions-apply" disabled={loadingTransactions}>
                                        <Filter size={16} /> Aplicar
                                    </button>
                                    <button onClick={() => { setDateFrom(''); setDateTo(''); fetchTransactions('', ''); }} className="btn-refresh transactions-clear" title="Limpiar">
                                        <RefreshCw size={16} className={loadingTransactions ? 'spinning' : ''} />
                                    </button>
                                </div>
                            </div>

                            <div className="transactions-table-wrapper desktop-table-view">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Estado</th>
                                            <th>Monto</th>
                                            <th>Usuario</th>
                                            <th>Correo</th>
                                            <th>Datos del pago</th>
                                            <th>Hora y Fecha</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingTransactions ? (
                                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>Cargando transacciones...</td></tr>
                                        ) : transactions.length === 0 ? (
                                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>No se encontraron transacciones en este período.</td></tr>
                                        ) : (
                                            transactions.map((tr) => (
                                                <tr key={tr.id}>
                                                    <td style={{ padding: '15px' }}>
                                                        <span className={`status-badge-premium ${tr.status?.toLowerCase() || ''}`}>
                                                            {tr.status === 'APPROVED' ? 'Pagada' : tr.status === 'DECLINED' ? 'Declinada' : tr.status}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '15px' }}>
                                                        <div style={{ fontWeight: '600', color: '#002d44', fontSize: '1.05rem' }}>
                                                            {tr.currency} ${(tr.amount_in_cents / 100).toLocaleString('es-CO')}
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '15px' }}>
                                                        <div style={{ fontWeight: '600', color: '#002d44' }}>{tr.customer_name || '—'}</div>
                                                    </td>
                                                    <td style={{ padding: '15px' }}>
                                                        <div style={{ fontSize: '0.85rem', color: '#666' }}>{tr.customer_email}</div>
                                                    </td>
                                                    <td style={{ padding: '15px' }}>
                                                        <div style={{ fontSize: '0.85rem', fontFamily: 'monospace', color: '#002d44' }}>#{tr.transaction_id}</div>
                                                        <div style={{ fontSize: '0.75rem', color: '#999' }}>Ref: {tr.reference}</div>
                                                        {tr.payment_method_brand && (
                                                            <div style={{ fontSize: '0.75rem', marginTop: '4px', fontWeight: 'bold', color: '#b89b2d' }}>
                                                                {tr.payment_method_brand} {tr.payment_method_type === 'CARD' ? '💳' : ''}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td style={{ padding: '15px' }}>
                                                        <div style={{ fontSize: '0.9rem', color: '#002d44', fontWeight: '500' }}>
                                                            {new Date(tr.created_at).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                        </div>
                                                        <div style={{ fontSize: '0.8rem', color: '#999' }}>
                                                            {new Date(tr.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mobile-cards-list">
                                {loadingTransactions ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Cargando transacciones...</div>
                                ) : transactions.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No se encontraron transacciones en este período.</div>
                                ) : (
                                    transactions.map((tr) => (
                                        <div className="mobile-card" key={tr.id}>
                                            <div className="mobile-card-header">
                                                <span className="mobile-card-badge">Ref: {tr.reference}</span>
                                                <span className={`status-badge-premium mobile-card-status ${tr.status?.toLowerCase() || ''}`}>
                                                    {tr.status === 'APPROVED' ? 'Pagada' : tr.status === 'DECLINED' ? 'Declinada' : tr.status}
                                                </span>
                                            </div>
                                            <h4 className="mobile-card-name" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '1rem' }}>{tr.customer_name || '—'}</span>
                                                <span style={{ color: '#002d44', fontSize: '1.05rem' }}>{tr.currency} ${(tr.amount_in_cents / 100).toLocaleString('es-CO')}</span>
                                            </h4>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Mail size={14}/> <span>{tr.customer_email}</span></div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><CreditCard size={14}/> <span>#{tr.transaction_id} {tr.payment_method_brand ? `(${tr.payment_method_brand})` : ''}</span></div>
                                            </div>
                                            <div className="mobile-card-details-row">
                                                <div className="mobile-card-detail-item"><Calendar size={14}/> <span>{new Date(tr.created_at).toLocaleString('es-ES', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</span></div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )
                }

                {/* ── SECTION: Fascinantes Resultados Anónimos ── */}
                {
                    activeSection === 'fascinantes-anonimos' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><User size={20} /> Usuarios anónimos - Autodiagnóstico</h2>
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
                                            className="btn-ver-respuestas" 
                                            style={{ height: '38px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                        >
                                            <Download size={16} /> Excel
                                        </button>
                                    </div>
                                    <span className="registros-badge">
                                        {fascinantesResults.filter(r => r.is_anonymous).length} registros
                                    </span>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '600px' }}>
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th># Usuario</th>
                                            <th>Fecha</th>
                                            <th>Nivel Obtenido</th>

                                            <th style={{ textAlign: 'center' }}>C.</th>
                                            <th style={{ textAlign: 'center' }}>M.</th>
                                            <th style={{ textAlign: 'center' }}>E.</th>
                                            <th style={{ textAlign: 'center' }}>S.</th>
                                            <th style={{ textAlign: 'center' }}>Es.</th>
                                            <th style={{ textAlign: 'center' }}>F.</th>
                                            <th style={{ textAlign: 'center' }}>Reporte</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingFascinantes ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '20px' }}>Cargando resultados...</td></tr>
                                        ) : fascinantesResults.filter(r => r.is_anonymous).length === 0 ? (
                                            <tr><td colSpan="10" style={{ textAlign: 'center', padding: '20px' }}>No hay resultados registrados aún.</td></tr>
                                        ) : (() => {
                                            const anonData = fascinantesResults.filter(r => r.is_anonymous);
                                            // Ensure unique by ID or email for safety
                                            const uniqueAnon = [];
                                            const seenAnon = new Set();
                                            anonData.forEach(r => {
                                                if (!seenAnon.has(r.id)) {
                                                    seenAnon.add(r.id);
                                                    uniqueAnon.push(r);
                                                }
                                            });
                                            return uniqueAnon.map((r, index) => (
                                                <tr key={r.id}>
                                                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{uniqueAnon.length - index}</td>
                                                    <td style={{ fontSize: '0.85rem' }}>
                                                        {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                    </td>
                                                    <td style={{ fontWeight: '600', color: '#b89b2d' }}>{calculateFascinantesLevel(r)}</td>

                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_corporal}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_mental}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_emocional}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_social}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_espiritual}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_financiero}</td>
                                                     <td style={{ textAlign: 'center' }}>
                                                         <button 
                                                             className="btn-ver-respuestas" 
                                                             style={{ padding: '4px 8px', fontSize: '0.75rem', height: 'auto' }}
                                                             onClick={() => handleDownloadFascinantesPdf(r)}
                                                             disabled={isGeneratingFascinantesPdf === r.id}
                                                         >
                                                             {isGeneratingFascinantesPdf === r.id ? (
                                                                 <RefreshCw size={14} className="spinning" />
                                                             ) : (
                                                                 <><Download size={14} /> PDF</>
                                                             )}
                                                         </button>
                                                     </td>

                                                </tr>
                                            ));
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
                                            <div className="mobile-card-actions">
                                                <button 
                                                    className="btn-ver-respuestas" 
                                                    style={{ padding: '8px 12px', fontSize: '0.85rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '6px', width: '100%', justifyContent: 'center' }}
                                                    onClick={() => handleDownloadFascinantesPdf(r)}
                                                    disabled={isGeneratingFascinantesPdf === r.id}
                                                >
                                                    {isGeneratingFascinantesPdf === r.id ? (
                                                        <RefreshCw size={14} className="spinning" />
                                                    ) : (
                                                        <><Download size={14} /> Descargar PDF</>
                                                    )}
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
                    activeSection === 'fascinantes-registrados' && (
                        <div className="admin-card">
                            <div className="admin-card-header responses-header-flex">
                                <h2><User size={20} /> Usuarios registrados - Autodiagnóstico</h2>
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
                                            onClick={() => handleDownloadFascinantesExcel(fascinantesResults.filter(r => !r.is_anonymous), 'Reporte_Fascinantes_Registrados')} 
                                            className="btn-ver-respuestas" 
                                            style={{ height: '38px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                        >
                                            <Download size={16} /> Excel
                                        </button>
                                    </div>
                                    <span className="registros-badge">
                                        {fascinantesResults.filter(r => !r.is_anonymous).length} registros
                                    </span>
                                </div>
                            </div>

                            <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '600px' }}>
                                <table className="codes-table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Nombre</th>
                                            <th>F. Nacimiento</th>
                                            <th>Email</th>
                                            <th>Fecha Realización</th>
                                            <th>Nivel Obtenido</th>
                                            <th style={{ textAlign: 'center' }}>Acceso</th>
                                            <th style={{ textAlign: 'center' }}>Comercial</th>

                                            <th style={{ textAlign: 'center' }}>C.</th>
                                            <th style={{ textAlign: 'center' }}>M.</th>
                                            <th style={{ textAlign: 'center' }}>E.</th>
                                            <th style={{ textAlign: 'center' }}>S.</th>
                                            <th style={{ textAlign: 'center' }}>Es.</th>
                                            <th style={{ textAlign: 'center' }}>F.</th>
                                            <th style={{ textAlign: 'center' }}>Reporte</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loadingFascinantes ? (
                                            <tr><td colSpan="12" style={{ textAlign: 'center', padding: '20px' }}>Cargando resultados...</td></tr>
                                        ) : fascinantesResults.filter(r => !r.is_anonymous).length === 0 ? (
                                            <tr><td colSpan="12" style={{ textAlign: 'center', padding: '20px' }}>No hay resultados registrados aún.</td></tr>
                                        ) : (() => {
                                            const regData = fascinantesResults.filter(r => !r.is_anonymous);
                                            // FORCED DE-DUPLICATION BY EMAIL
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

                                            return uniqueReg.map((r, index) => {
                                                // Find if they used an access code
                                                const usage = allCodeUsages.find(u => 
                                                    u.user_email?.toLowerCase() === r.email?.toLowerCase() &&
                                                    (u.program === 'Fascinantes' || !u.program) // fallback to any if program not set historically
                                                );

                                                return (
                                                <tr key={r.id}>
                                                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{uniqueReg.length - index}</td>
                                                    <td style={{ fontWeight: '500' }}>{r.full_name}</td>
                                                    <td style={{ fontSize: '0.85rem' }}>{r.birth_date}</td>
                                                    <td style={{ fontSize: '0.85rem' }}>{r.email}</td>
                                                    <td style={{ fontSize: '0.85rem' }}>
                                                        {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                    </td>
                                                    <td style={{ fontWeight: '600', color: '#b89b2d' }}>{calculateFascinantesLevel(r)}</td>

                                                    <td style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                                                        {usage ? (
                                                            <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#b89b2d' }} title="Ingreso con código">
                                                                {usage.code}
                                                            </span>
                                                        ) : (
                                                            <span style={{ color: '#2ecc71', fontWeight: 500 }} title="Ingreso con pago">
                                                                Pagado
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                                                        {r.commercial_name ? (
                                                            <span style={{ color: '#b89b2d', fontWeight: 600 }}>{r.commercial_name}</span>
                                                        ) : (
                                                            <span style={{ color: '#9ca3af' }}>-</span>
                                                        )}
                                                    </td>

                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_corporal}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_mental}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_emocional}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_social}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_espiritual}</td>
                                                    <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_financiero}</td>
                                                     <td style={{ textAlign: 'center' }}>
                                                         <button 
                                                             className="btn-ver-respuestas" 
                                                             style={{ padding: '4px 8px', fontSize: '0.75rem', height: 'auto' }}
                                                             onClick={() => handleDownloadFascinantesPdf(r)}
                                                             disabled={isGeneratingFascinantesPdf === r.id}
                                                         >
                                                             {isGeneratingFascinantesPdf === r.id ? (
                                                                 <RefreshCw size={14} className="spinning" />
                                                             ) : (
                                                                 <><Download size={14} /> PDF</>
                                                             )}
                                                         </button>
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
                                ) : fascinantesResults.filter(r => !r.is_anonymous).length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No hay resultados registrados aún.</div>
                                ) : (() => {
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

                                    return uniqueReg.map((r, index) => {
                                        const usage = allCodeUsages.find(u => 
                                            u.user_email?.toLowerCase() === r.email?.toLowerCase() &&
                                            (u.program === 'Fascinantes' || !u.program)
                                        );

                                        return (
                                            <div className="mobile-card" key={r.id}>
                                                <div className="mobile-card-header">
                                                    <span className="mobile-card-badge">Nivel: {calculateFascinantesLevel(r)}</span>
                                                    <span className="status-badge-premium unused mobile-card-status" style={{ fontFamily: 'monospace' }}>#{uniqueReg.length - index}</span>
                                                </div>
                                                <h4 className="mobile-card-name">{r.full_name}</h4>
                                                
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
                                                <div className="mobile-card-actions">
                                                    <button 
                                                        className="btn-ver-respuestas" 
                                                        style={{ padding: '8px 12px', fontSize: '0.85rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '6px', width: '100%', justifyContent: 'center' }}
                                                        onClick={() => handleDownloadFascinantesPdf(r)}
                                                        disabled={isGeneratingFascinantesPdf === r.id}
                                                    >
                                                        {isGeneratingFascinantesPdf === r.id ? (
                                                            <RefreshCw size={14} className="spinning" />
                                                        ) : (
                                                            <><Download size={14} /> Descargar PDF</>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    )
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
                                    <h2><Award size={20} /> Resultados - Test de Liderazgo (Extraordinarios)</h2>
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
                                                className="btn-ver-respuestas" 
                                                style={{ height: '38px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                            >
                                                <Download size={16} /> Excel
                                            </button>
                                        </div>
                                        <span className="registros-badge">
                                            {filteredLiderazgo.length} registros
                                        </span>
                                    </div>
                                </div>

                                <div className="codes-table-wrapper desktop-table-view" style={{ maxHeight: '600px' }}>
                                    <table className="codes-table">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Nombre</th>
                                                <th>F. Nacimiento</th>
                                                <th>Email</th>
                                                <th>Teléfono</th>
                                                <th>Organización</th>
                                                <th>Fecha Realización</th>
                                                <th>Nivel Obtenido</th>
                                                <th style={{ textAlign: 'center' }}>Total</th>

                                                <th style={{ textAlign: 'center' }} title="Liderazgo Personal">Pers.</th>
                                                <th style={{ textAlign: 'center' }} title="Liderazgo Estratégico">Est.</th>
                                                <th style={{ textAlign: 'center' }} title="Liderazgo Relacional">Rel.</th>
                                                <th style={{ textAlign: 'center' }} title="Liderazgo Multiplicador">Mult.</th>
                                                <th style={{ textAlign: 'center' }} title="Liderazgo Trascendente">Trasc.</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loadingLiderazgo ? (
                                                <tr><td colSpan="14" style={{ textAlign: 'center', padding: '20px' }}>Cargando resultados...</td></tr>
                                            ) : filteredLiderazgo.length === 0 ? (
                                                <tr><td colSpan="14" style={{ textAlign: 'center', padding: '20px' }}>No hay resultados registrados aún.</td></tr>
                                            ) : (
                                                filteredLiderazgo.map((r, index) => {
                                                    const isAnon = r.is_anonymous || (!r.full_name && !r.email);
                                                    return (
                                                        <tr key={r.id}>
                                                            <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{filteredLiderazgo.length - index}</td>
                                                            <td style={{ fontWeight: '500' }}>
                                                                {isAnon ? (
                                                                    <span style={{ color: '#64748b', fontStyle: 'italic', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                                        <User size={13} style={{ opacity: 0.6 }} /> Anónimo
                                                                    </span>
                                                                ) : (
                                                                    r.full_name
                                                                )}
                                                            </td>
                                                            <td style={{ fontSize: '0.85rem' }}>{r.birth_date || <span style={{ color: '#94a3b8' }}>-</span>}</td>
                                                            <td style={{ fontSize: '0.85rem' }}>{r.email || <span style={{ color: '#94a3b8' }}>-</span>}</td>
                                                            <td style={{ fontSize: '0.85rem' }}>
                                                                {buildWhatsAppHref(r.phone) ? (
                                                                    <a href={buildWhatsAppHref(r.phone)} target="_blank" rel="noopener noreferrer" className="admin-phone-link">
                                                                        <Phone size={12} /> {r.phone}
                                                                    </a>
                                                                ) : (r.phone || <span style={{ color: '#94a3b8' }}>-</span>)}
                                                            </td>
                                                            <td style={{ fontSize: '0.85rem' }}>
                                                                {r.organization ? (
                                                                    <span style={{
                                                                        background: '#e0f2fe',
                                                                        color: '#0369a1',
                                                                        border: '1px solid #bae6fd',
                                                                        padding: '3px 8px',
                                                                        borderRadius: '6px',
                                                                        fontWeight: '600',
                                                                        fontSize: '0.8rem',
                                                                        display: 'inline-flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}>
                                                                        <Building2 size={12} />
                                                                        {r.organization}
                                                                    </span>
                                                                ) : (
                                                                    <span style={{ color: '#94a3b8' }}>-</span>
                                                                )}
                                                            </td>
                                                            <td style={{ fontSize: '0.85rem' }}>
                                                                {new Date(r.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                            </td>
                                                            <td style={{ fontWeight: '600', color: '#b89b2d' }}>{r.level_label || 'Liderazgo sólido'}</td>
                                                            <td style={{ textAlign: 'center', fontWeight: '700', color: '#002d44' }}>{r.total_score || '-'}</td>

                                                            <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_personal ?? '-'}</td>
                                                            <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_estrategico ?? '-'}</td>
                                                            <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_relacional ?? '-'}</td>
                                                            <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_multiplicador ?? '-'}</td>
                                                            <td style={{ textAlign: 'center', fontWeight: '500' }}>{r.score_trascendente ?? '-'}</td>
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
                                                        {isAnon ? 'Usuario Anónimo' : (r.full_name || 'Sin nombre')}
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
                                        <strong>{selectedResponse.user_name || 'Sin nombre'}</strong> &nbsp;·&nbsp;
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
                                    <button className="btn-ver-respuestas"
                                        onClick={() => handleDownloadExcel(selectedResponse)}
                                        title="Descargar en Excel"
                                        style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        ↓ Excel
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
                            <div><strong>Participante:</strong> {workshopToDelete.full_name || 'Sin nombre'}</div>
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
                                    <span><strong>{r.full_name || r.email || 'Sin nombre'}</strong> · {r.workshop_name || 'Taller'}</span>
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
                                <h3 style={{ margin: 0 }}>Lectura Integrada — {selectedFinanzasReport.nombre}</h3>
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
        </div>
    );
};

export default Admin;
