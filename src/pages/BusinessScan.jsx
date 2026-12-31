import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import {
  ChevronRight,
  ChevronLeft,
  Send,
  CheckCircle2,
  Check,
  AlertCircle,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  ShieldCheck,
  RotateCcw,
  Save,
  Loader2,
  ExternalLink,
  Clock,
  Compass,
} from 'lucide-react';
import './Test360Espejo.css';
import './BusinessScan.css';

const DRAFT_KEY = 'businessScanDraft_v1';

const STEPS = [
  { id: 1, short: 'Información general', title: 'Información general', desc: 'Cuéntanos quién eres y de qué empresa nos escribes. Completar los 7 bloques toma entre 5 y 8 minutos.' },
  { id: 2, short: 'Contexto estratégico', title: 'Contexto estratégico', desc: 'Ayúdanos a entender el momento actual de la organización y sus prioridades para los próximos meses.' },
  { id: 3, short: 'Necesidades y brechas', title: 'Necesidades y brechas', desc: 'Identifica dónde se sienten hoy los principales retos de desempeño, liderazgo o equipo.' },
  { id: 4, short: 'Cultura y cambio', title: 'Cultura y disposición al cambio', desc: 'Describe el entorno cultural actual y la experiencia previa en procesos de formación.' },
  { id: 5, short: 'Población objetivo', title: 'Población objetivo', desc: 'Define qué roles participarían y el tamaño estimado del grupo a acompañar.' },
  { id: 6, short: 'Formato y logística', title: 'Formato y logística', desc: 'Indica cómo les conviene desarrollar la intervención y si existen restricciones operativas.' },
  { id: 7, short: 'Presupuesto y decisión', title: 'Presupuesto y decisión', desc: 'Comparte el marco de inversión y los criterios clave para preparar una propuesta realista.' },
];

const BREACH_LABELS = {
  liderazgo: 'Liderazgo',
  comunicacion: 'Comunicación',
  gestionEmocional: 'Gestión emocional',
  planeacion: 'Planeación',
  productividad: 'Productividad',
  trabajoEquipo: 'Trabajo en equipo',
  cultura: 'Cultura',
  innovacion: 'Innovación',
  adaptabilidad: 'Adaptabilidad',
  gestionTiempo: 'Gestión del tiempo',
  conflictos: 'Manejo de conflictos',
  compromiso: 'Compromiso',
};

const INITIAL_FORM_DATA = {
  companyName: '',
  respName: '',
  respLastName: '',
  respRole: '',
  email: '',
  phone: '',
  orgLevel: '',
  interventionArea: '',

  challenges: '',
  changes: '',
  goals: '',
  priorities: [],
  expectedImpact: '',
  expectedResults: '',

  performanceIssues: '',
  areaBreaches: '',
  missingSkills: '',
  breachesScores: {
    liderazgo: 0,
    comunicacion: 0,
    gestionEmocional: 0,
    planeacion: 0,
    productividad: 0,
    trabajoEquipo: 0,
    cultura: 0,
    innovacion: 0,
    adaptabilidad: 0,
    gestionTiempo: 0,
    conflictos: 0,
    compromiso: 0,
  },
  urgency: '',
  consequences: [],

  cultureDescription: '',
  cultureStrengths: '',
  cultureBarriers: '',
  changeReadiness: 0,
  leadershipCommitment: '',
  hasPrevPrograms: 'No',
  prevWhatWorked: '',
  prevWhatNotWorked: '',

  targetPublic: [],
  participantCount: '',
  needsByLevel: '',

  preferredModality: '',
  idealDuration: '',
  logisticsRestrictions: [],
  logisticsDescription: '',

  investmentRange: '',
  investmentPriority: '',
  decisionMaker: '',
  decisionFactors: '',
};

const loadDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.formData) return null;
    return {
      formData: {
        ...INITIAL_FORM_DATA,
        ...parsed.formData,
        breachesScores: {
          ...INITIAL_FORM_DATA.breachesScores,
          ...(parsed.formData.breachesScores || {}),
        },
      },
      step: Math.min(Math.max(Number(parsed.step) || 1, 1), STEPS.length),
      maxStepReached: Math.min(Math.max(Number(parsed.maxStepReached) || 1, 1), STEPS.length),
      acceptedPrivacy: Boolean(parsed.acceptedPrivacy),
    };
  } catch {
    return null;
  }
};

const BusinessScan = () => {
  const navigate = useNavigate();
  const [initialDraft] = useState(() => loadDraft());
  const [stage, setStage] = useState(initialDraft?.acceptedPrivacy ? 'formulario' : 'privacidad');
  const [step, setStep] = useState(initialDraft?.step || 1);
  const [maxStepReached, setMaxStepReached] = useState(initialDraft?.maxStepReached || 1);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(initialDraft?.acceptedPrivacy || false);
  const [formData, setFormData] = useState(initialDraft?.formData || INITIAL_FORM_DATA);
  const [hasDraftNotice, setHasDraftNotice] = useState(Boolean(initialDraft));

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState([]);
  const [formMessage, setFormMessage] = useState('');

  const totalSteps = STEPS.length;
  const activeStepMeta = STEPS[step - 1] || STEPS[0];
  const progressPct = Math.round((step / totalSteps) * 100);

  // SEO & Meta Tags Update
  useEffect(() => {
    const originalTitle = document.title;
    const originalDescription = document.querySelector('meta[name="description"]')?.getAttribute('content');
    const originalOgTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    const originalOgDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');

    const newTitle = 'Diagnóstico Empresarial';
    const newDesc =
      'Diseñado para comprender de forma estratégica las necesidades reales de formación, liderazgo, cultura, innovación y desarrollo organizacional de su empresa.';

    document.title = newTitle;

    const updateMeta = (selector, attr, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };

    updateMeta('meta[name="description"]', 'content', newDesc);
    updateMeta('meta[property="og:title"]', 'content', newTitle);
    updateMeta('meta[property="og:description"]', 'content', newDesc);
    updateMeta('meta[property="twitter:title"]', 'content', newTitle);
    updateMeta('meta[property="twitter:description"]', 'content', newDesc);

    return () => {
      document.title = originalTitle;
      if (originalDescription) updateMeta('meta[name="description"]', 'content', originalDescription);
      if (originalOgTitle) updateMeta('meta[property="og:title"]', 'content', originalOgTitle);
      if (originalOgDesc) updateMeta('meta[property="og:description"]', 'content', originalOgDesc);
    };
  }, []);

  // Scroll to top on step/stage change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step, stage]);

  // Guardar borrador automático en localStorage
  useEffect(() => {
    if (submitted) return;
    const hasMeaningfulInput =
      acceptedPrivacy ||
      step > 1 ||
      Boolean(formData.respName || formData.respLastName || formData.email || formData.companyName || formData.challenges);
    if (!hasMeaningfulInput) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ formData, step, maxStepReached, acceptedPrivacy })
      );
    } catch {
      // ignorar errores de cuota
    }
  }, [formData, step, maxStepReached, acceptedPrivacy, submitted]);

  const clearFieldError = (field) => {
    setErrors((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : prev));
    if (formMessage) setFormMessage('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    clearFieldError(name);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleChipValue = (field, value, { max = null, exclusive = null } = {}) => {
    setFormData((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(value);
      let next;

      if (exists) {
        next = current.filter((item) => item !== value);
      } else {
        if (max && current.length >= max) return prev;
        if (exclusive && value === exclusive) {
          next = [exclusive];
        } else if (exclusive) {
          next = [...current.filter((item) => item !== exclusive), value];
        } else {
          next = [...current, value];
        }
      }
      return { ...prev, [field]: next };
    });
  };

  const handleScoreChange = (key, val) => {
    setFormData((prev) => ({
      ...prev,
      breachesScores: { ...prev.breachesScores, [key]: val },
    }));
  };

  const validateStep1 = () => {
    const requiredFields = ['respName', 'respLastName', 'email', 'phone', 'companyName', 'respRole'];
    const missing = requiredFields.filter((f) => !String(formData[f] || '').trim());
    if (missing.length > 0) {
      setErrors(missing);
      setFormMessage('Por favor completa todos los campos obligatorios marcados con *.');
      return false;
    }

    const emailClean = formData.email.trim();
    if (!emailClean.includes('@') || !emailClean.includes('.')) {
      setErrors(['email']);
      setFormMessage('Por favor ingresa un correo electrónico válido.');
      return false;
    }

    if (!acceptedPrivacy) {
      setErrors(['privacy']);
      setFormMessage('Autoriza el tratamiento de datos según la Ley 1581 para continuar.');
      return false;
    }

    setErrors([]);
    setFormMessage('');
    return true;
  };

  const goToStep = (target) => {
    if (target === step) return;
    if (step === 1 && target > 1 && !validateStep1()) return;
    if (target > maxStepReached) return;
    setFormMessage('');
    setStep(target);
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    setErrors([]);
    setFormMessage('');
    const next = Math.min(step + 1, totalSteps);
    setStep(next);
    setMaxStepReached((prev) => Math.max(prev, next));
  };

  const prevStep = () => {
    setFormMessage('');
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleResetDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignorar
    }
    setFormData(INITIAL_FORM_DATA);
    setAcceptedPrivacy(false);
    setStage('privacidad');
    setStep(1);
    setMaxStepReached(1);
    setErrors([]);
    setFormMessage('');
    setHasDraftNotice(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setFormMessage('');
    setLoading(true);

    try {
      const { error: dbError } = await supabase
        .from('business_diagnostics')
        .insert([
          {
            company_name: formData.companyName,
            resp_name: formData.respName,
            resp_lastname: formData.respLastName,
            resp_role: formData.respRole,
            email: formData.email,
            phone: formData.phone,
            org_level: formData.orgLevel,
            intervention_area: formData.interventionArea,
            challenges: formData.challenges,
            changes: formData.changes,
            goals: formData.goals,
            priorities: formData.priorities,
            expected_results: formData.expectedResults,
            performance_issues: formData.performanceIssues,
            area_breaches: formData.areaBreaches,
            missing_skills: formData.missingSkills,
            breaches_scores: formData.breachesScores,
            urgency: formData.urgency,
            consequences: formData.consequences,
            culture_description: formData.cultureDescription,
            culture_strengths: formData.cultureStrengths,
            culture_barriers: formData.cultureBarriers,
            change_readiness: formData.changeReadiness,
            leadership_commitment: formData.leadershipCommitment,
            has_prev_programs: formData.hasPrevPrograms,
            prev_what_worked: formData.prevWhatWorked,
            prev_what_not_worked: formData.prevWhatNotWorked,
            target_public: formData.targetPublic,
            participant_count: formData.participantCount,
            needs_by_level: formData.needsByLevel,
            preferred_modality: formData.preferredModality,
            ideal_duration: formData.idealDuration,
            logistics_restrictions: formData.logisticsRestrictions,
            logistics_description: formData.logisticsDescription,
            investment_range: formData.investmentRange,
            investment_priority: formData.investmentPriority,
            decision_maker: formData.decisionMaker,
            decision_factors: formData.decisionFactors,
          },
        ]);

      if (dbError) {
        console.error('Error guardando en base de datos:', dbError);
      }

      const { error } = await supabase.functions.invoke('business-scan', {
        body: formData,
      });

      if (error) throw error;

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignorar
      }
      setSubmitted(true);
    } catch (err) {
      console.error('Error submitting form:', err);
      setFormMessage('Hubo un error al enviar tu diagnóstico. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const renderChips = (field, options, opts = {}) => (
    <div className="bs-chips-grid">
      {options.map((option) => {
        const selected = (formData[field] || []).includes(option);
        const disabled = Boolean(opts.max && !selected && (formData[field] || []).length >= opts.max);
        return (
          <button
            key={option}
            type="button"
            className={`bs-chip ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => toggleChipValue(field, option, opts)}
          >
            <span className="bs-chip-check" aria-hidden="true">
              {selected && <Check size={11} strokeWidth={3} />}
            </span>
            <span>{option}</span>
          </button>
        );
      })}
    </div>
  );

  const renderSegmented = (field, options) => (
    <div className="bs-seg-group" role="group">
      {options.map((option) => {
        const selected = formData[field] === option;
        return (
          <button
            key={option}
            type="button"
            className={`bs-seg-btn ${selected ? 'is-selected' : ''}`}
            aria-pressed={selected}
            onClick={() => {
              clearFieldError(field);
              setFormData((prev) => ({ ...prev, [field]: option }));
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="bs-animate" key="step-1">
            <div className="bs-grid-2">
              <div className={`t360-float-field ${errors.includes('respName') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><User size={18} /></span>
                <input
                  id="bs-respName"
                  name="respName"
                  type="text"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="given-name"
                  value={formData.respName}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-respName" className="t360-float-label">Tu nombre *</label>
              </div>

              <div className={`t360-float-field ${errors.includes('respLastName') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><User size={18} /></span>
                <input
                  id="bs-respLastName"
                  name="respLastName"
                  type="text"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="family-name"
                  value={formData.respLastName}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-respLastName" className="t360-float-label">Tu apellido *</label>
              </div>

              <div className={`t360-float-field ${errors.includes('email') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><Mail size={18} /></span>
                <input
                  id="bs-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-email" className="t360-float-label">Correo electrónico *</label>
              </div>

              <div className={`t360-float-field ${errors.includes('phone') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><Phone size={18} /></span>
                <input
                  id="bs-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-phone" className="t360-float-label">Teléfono / WhatsApp *</label>
              </div>

              <div className={`t360-float-field ${errors.includes('companyName') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><Building2 size={18} /></span>
                <input
                  id="bs-companyName"
                  name="companyName"
                  type="text"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="organization"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-companyName" className="t360-float-label">Nombre de la empresa *</label>
              </div>

              <div className={`t360-float-field ${errors.includes('respRole') ? 'is-error' : ''}`}>
                <span className="t360-float-icon"><Briefcase size={18} /></span>
                <input
                  id="bs-respRole"
                  name="respRole"
                  type="text"
                  className="t360-float-input"
                  placeholder=" "
                  autoComplete="organization-title"
                  value={formData.respRole}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="bs-respRole" className="t360-float-label">Tu cargo *</label>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="bs-animate" key="step-2" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-grid-2">
              <div className="bs-field">
                <label className="bs-label" htmlFor="bs-orgLevel">Nivel organizacional de interés</label>
                <select
                  id="bs-orgLevel"
                  name="orgLevel"
                  className="bs-select"
                  value={formData.orgLevel}
                  onChange={handleChange}
                >
                  <option value="" disabled>Selecciona un nivel...</option>
                  <option>Estratégico (Alta dirección, gerencia, liderazgo)</option>
                  <option>Táctico (Mandos medios, coordinadores, jefaturas)</option>
                  <option>Operativo (Equipos técnicos, ejecutores, servicio)</option>
                  <option>Todos los niveles</option>
                </select>
              </div>

              <div className="bs-field">
                <label className="bs-label" htmlFor="bs-interventionArea">Área principal de intervención</label>
                <select
                  id="bs-interventionArea"
                  name="interventionArea"
                  className="bs-select"
                  value={formData.interventionArea}
                  onChange={handleChange}
                >
                  <option value="" disabled>Selecciona un área...</option>
                  <option>Comercial / Ventas</option>
                  <option>Administrativa</option>
                  <option>Operativa / Productiva</option>
                  <option>Liderazgo transversal</option>
                  <option>Cultura organizacional</option>
                  <option>Innovación / Transformación</option>
                  <option>Bienestar integral</option>
                  <option>Otro</option>
                </select>
              </div>
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-challenges">¿Cuáles son los principales desafíos estratégicos que enfrenta hoy la empresa?</label>
              <textarea id="bs-challenges" name="challenges" className="bs-textarea" value={formData.challenges} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-changes">¿Qué cambios está viviendo la organización?</label>
              <textarea
                id="bs-changes"
                name="changes"
                className="bs-textarea"
                value={formData.changes}
                onChange={handleChange}
                placeholder="Crecimiento, transformación, expansión, crisis, cambio cultural, reestructuración..."
              />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-goals">Objetivos estratégicos en los próximos 12 a 24 meses</label>
              <textarea id="bs-goals" name="goals" className="bs-textarea" value={formData.goals} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <div className="bs-label-row">
                <span className="bs-label">Prioridades organizacionales (máximo 3)</span>
                <span className={`bs-counter-pill ${formData.priorities.length >= 3 ? 'is-full' : ''}`}>
                  {formData.priorities.length} / 3 seleccionadas
                </span>
              </div>
              {renderChips(
                'priorities',
                ['Ventas', 'Liderazgo', 'Cultura', 'Productividad', 'Comunicación', 'Rotación', 'Compromiso', 'Innovación', 'Bienestar'],
                { max: 3 }
              )}
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-expectedResults">¿Qué resultados concretos esperan lograr con una intervención?</label>
              <textarea id="bs-expectedResults" name="expectedResults" className="bs-textarea" value={formData.expectedResults} onChange={handleChange} />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="bs-animate" key="step-3" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-performanceIssues">¿Qué problemas de desempeño o resultados afectan hoy a la empresa?</label>
              <textarea id="bs-performanceIssues" name="performanceIssues" className="bs-textarea" value={formData.performanceIssues} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-areaBreaches">¿En qué áreas o equipos se evidencian mayores brechas?</label>
              <textarea id="bs-areaBreaches" name="areaBreaches" className="bs-textarea" value={formData.areaBreaches} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-missingSkills">¿Qué habilidades consideran poco desarrolladas en sus líderes o equipos?</label>
              <textarea id="bs-missingSkills" name="missingSkills" className="bs-textarea" value={formData.missingSkills} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <span className="bs-label">Califica el nivel de brecha en cada frente</span>
              <div className="bs-matrix">
                <div className="bs-matrix-legend">
                  <span>1 = Sin brecha</span>
                  <span>5 = Brecha crítica</span>
                </div>
                {Object.entries(formData.breachesScores).map(([key, val]) => (
                  <div key={key} className="bs-matrix-row">
                    <span className="bs-matrix-name">{BREACH_LABELS[key] || key}</span>
                    <div className="bs-scale-btns" role="group" aria-label={BREACH_LABELS[key] || key}>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          className={`bs-scale-btn ${val === num ? 'is-selected' : num < val ? 'is-in-range' : ''}`}
                          aria-pressed={val === num}
                          onClick={() => handleScoreChange(key, num)}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bs-field">
              <span className="bs-label">Urgencia de intervención</span>
              {renderSegmented('urgency', ['Baja', 'Media', 'Alta', 'Crítica'])}
            </div>

            <div className="bs-field">
              <span className="bs-label">Consecuencias actuales</span>
              <p className="bs-hint">Selecciona todas las que apliquen hoy.</p>
              {renderChips('consequences', [
                'Baja productividad',
                'Desmotivación',
                'Alta rotación',
                'Problemas de liderazgo',
                'Fallas de comunicación',
                'Pérdida comercial',
                'Conflictos internos',
                'Desgaste emocional',
                'Dificultades de adaptación',
              ])}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="bs-animate" key="step-4" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-cultureDescription">Describe la cultura actual de la empresa</label>
              <textarea id="bs-cultureDescription" name="cultureDescription" className="bs-textarea" value={formData.cultureDescription} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-cultureStrengths">Fortalezas culturales que poseen</label>
              <textarea id="bs-cultureStrengths" name="cultureStrengths" className="bs-textarea" value={formData.cultureStrengths} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-cultureBarriers">Barreras culturales que limitan el crecimiento</label>
              <textarea id="bs-cultureBarriers" name="cultureBarriers" className="bs-textarea" value={formData.cultureBarriers} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <span className="bs-label">Disposición al cambio</span>
              <div className="bs-scale-single">
                <div className="bs-scale-btns" role="group" aria-label="Disposición al cambio">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`bs-scale-btn ${
                        formData.changeReadiness === num
                          ? 'is-selected'
                          : num < formData.changeReadiness
                          ? 'is-in-range'
                          : ''
                      }`}
                      aria-pressed={formData.changeReadiness === num}
                      onClick={() => setFormData((prev) => ({ ...prev, changeReadiness: num }))}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="bs-scale-labels">
                  <span>1 · Muy baja</span>
                  <span>5 · Muy alta</span>
                </div>
              </div>
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-leadershipCommitment">¿Qué tan comprometidos están los líderes con procesos de transformación?</label>
              <textarea id="bs-leadershipCommitment" name="leadershipCommitment" className="bs-textarea" value={formData.leadershipCommitment} onChange={handleChange} />
            </div>

            <div className="bs-field">
              <span className="bs-label">¿Han realizado programas de formación previamente?</span>
              {renderSegmented('hasPrevPrograms', ['No', 'Sí'])}
            </div>

            {formData.hasPrevPrograms === 'Sí' && (
              <div className="bs-conditional bs-animate">
                <div className="bs-field">
                  <label className="bs-label" htmlFor="bs-prevWhatWorked">¿Qué funcionó?</label>
                  <textarea id="bs-prevWhatWorked" name="prevWhatWorked" className="bs-textarea" value={formData.prevWhatWorked} onChange={handleChange} />
                </div>
                <div className="bs-field">
                  <label className="bs-label" htmlFor="bs-prevWhatNotWorked">¿Qué no funcionó?</label>
                  <textarea id="bs-prevWhatNotWorked" name="prevWhatNotWorked" className="bs-textarea" value={formData.prevWhatNotWorked} onChange={handleChange} />
                </div>
              </div>
            )}
          </div>
        );

      case 5:
        return (
          <div className="bs-animate" key="step-5" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-field">
              <span className="bs-label">Público a intervenir</span>
              <p className="bs-hint">Marca todos los niveles o áreas que participarían.</p>
              {renderChips('targetPublic', [
                'Directivos',
                'Gerentes',
                'Jefaturas',
                'Coordinadores',
                'Comercial',
                'Administrativo',
                'Operativo',
                'Toda la organización',
              ])}
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-participantCount">Número estimado de participantes</label>
              <select
                id="bs-participantCount"
                name="participantCount"
                className="bs-select"
                value={formData.participantCount}
                onChange={handleChange}
              >
                <option value="" disabled>Selecciona cantidad...</option>
                <option>1 a 10</option>
                <option>11 a 30</option>
                <option>31 a 100</option>
                <option>101 a 300</option>
                <option>Más de 300</option>
                <option>Pendiente por confirmar</option>
              </select>
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-needsByLevel">Necesidades específicas por nivel</label>
              <textarea id="bs-needsByLevel" name="needsByLevel" className="bs-textarea" value={formData.needsByLevel} onChange={handleChange} />
            </div>
          </div>
        );

      case 6:
        return (
          <div className="bs-animate" key="step-6" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-field">
              <span className="bs-label">Modalidad preferida</span>
              {renderSegmented('preferredModality', ['Presencial', 'Virtual', 'Mixta', 'Pendiente por confirmar'])}
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-idealDuration">Duración ideal</label>
              <select
                id="bs-idealDuration"
                name="idealDuration"
                className="bs-select"
                value={formData.idealDuration}
                onChange={handleChange}
              >
                <option value="" disabled>Selecciona duración...</option>
                <option>Conferencia (1 a 3 h)</option>
                <option>Taller (4 a 8 h)</option>
                <option>Bootcamp (1 a 3 días)</option>
                <option>Programa modular (varias semanas o meses)</option>
                <option>Ruta integral</option>
              </select>
            </div>

            <div className="bs-field">
              <span className="bs-label">Restricciones logísticas</span>
              {renderChips(
                'logisticsRestrictions',
                [
                  'Tiempo disponible',
                  'Disponibilidad de líderes',
                  'Presupuesto',
                  'Ubicación',
                  'Tecnología',
                  'Cultura interna',
                  'Ninguna',
                ],
                { exclusive: 'Ninguna' }
              )}
            </div>

            {!formData.logisticsRestrictions.includes('Ninguna') && formData.logisticsRestrictions.length > 0 && (
              <div className="bs-conditional bs-animate">
                <div className="bs-field">
                  <label className="bs-label" htmlFor="bs-logisticsDescription">Detalla las restricciones (opcional)</label>
                  <textarea
                    id="bs-logisticsDescription"
                    name="logisticsDescription"
                    className="bs-textarea"
                    value={formData.logisticsDescription}
                    onChange={handleChange}
                    placeholder="Comparte fechas críticas, turnos, sedes o cualquier contexto relevante..."
                  />
                </div>
              </div>
            )}
          </div>
        );

      case 7:
        return (
          <div className="bs-animate" key="step-7" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-investmentRange">Inversión estimada disponible</label>
              <select
                id="bs-investmentRange"
                name="investmentRange"
                className="bs-select"
                value={formData.investmentRange}
                onChange={handleChange}
              >
                <option value="" disabled>Selecciona rango...</option>
                <option>Menos de USD 1.000</option>
                <option>USD 1.000 a USD 5.000</option>
                <option>USD 5.000 a USD 15.000</option>
                <option>USD 15.000 a USD 50.000</option>
                <option>Más de USD 50.000</option>
              </select>
            </div>

            <div className="bs-field">
              <span className="bs-label">Prioridad de inversión</span>
              {renderSegmented('investmentPriority', ['Baja', 'Media', 'Alta', 'Estratégica'])}
            </div>

            <div className="bs-field">
              <label className="bs-label" htmlFor="bs-decisionFactors">Factores clave de aprobación</label>
              <textarea
                id="bs-decisionFactors"
                name="decisionFactors"
                className="bs-textarea"
                value={formData.decisionFactors}
                onChange={handleChange}
                placeholder="Comparte los criterios que consideras más importantes."
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (submitted) {
    return (
      <div className="t360-shell">
        <div className="t360-topbar bs-topbar">
          <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
          <span className="bs-topbar-meta">Diagnóstico recibido</span>
        </div>

        <main className="t360-main bs-main">
          <div className="bs-success-wrap bs-animate">
            <div className="bs-success-card">
              <span className="bs-success-icon" aria-hidden="true">
                <CheckCircle2 size={34} />
              </span>
              <h1>Diagnóstico recibido</h1>
              <p>
                Gracias{formData.respName ? `, ${formData.respName}` : ''}. Ya tenemos la información de{' '}
                <strong>{formData.companyName || 'tu organización'}</strong>.
              </p>
              <p>
                Nuestro equipo revisará las brechas, prioridades y restricciones que compartiste para preparar una propuesta de liderazgo y cultura ajustada a tu contexto.
              </p>
              <div className="bs-success-actions">
                <button
                  type="button"
                  className="t360-btn-primary"
                  onClick={() => (window.location.href = 'https://www.autenticos.co/')}
                >
                  Ir a autenticos.co <ExternalLink size={16} />
                </button>
                <button
                  type="button"
                  className="t360-btn-secondary"
                  onClick={() => navigate('/')}
                >
                  Volver al inicio
                </button>
              </div>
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

  if (stage === 'privacidad') {
    return (
      <div className="t360-shell">
        <div className="t360-topbar">
          <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
          <div className="t360-stepper t360-stepper-top" aria-label="Pasos del diagnóstico empresarial">
            {[
              { num: 1, label: 'Privacidad' },
              { num: 2, label: 'Tus datos' },
              { num: 3, label: 'Diagnóstico' },
              { num: 4, label: 'Envío' },
            ].map((s) => (
              <span
                key={s.num}
                className={`t360-step-pill ${s.num === 1 ? 'is-active' : ''}`}
              >
                <span className="t360-step-num">{s.num}</span>
                <span className="t360-step-label">{s.label}</span>
              </span>
            ))}
          </div>
        </div>

        <main className="t360-main t360-main-wide">
          <div className="t360-split-card">
            <aside className="t360-split-aside">
              <div className="t360-aside-top">
                <img
                  src="/marca/logo-moneda.png"
                  alt="Diagnóstico Empresarial"
                  className="t360-aside-faro bs-intro-emblem"
                />
                <div className="t360-brand-lockup">
                  <span className="t360-aside-eyebrow">DIAGNÓSTICO</span>
                  <h2 className="t360-aside-title bs-intro-title">EMPRESARIAL</h2>
                  <span className="t360-brand-rule" aria-hidden="true" />
                  <p className="t360-aside-subtitle bs-intro-subtitle">
                    7 BLOQUES · DIAGNÓSTICO INTEGRAL
                  </p>
                </div>
                <p className="t360-aside-desc">
                  Comprende la madurez de tu liderazgo, cultura y brechas estratégicas para diseñar una intervención a la medida.
                </p>
              </div>

              <div className="t360-aside-pillars">
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><Clock size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>5 a 8 minutos</strong>
                    <span>Tu progreso se guarda automáticamente</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>Confidencialidad real</strong>
                    <span>Uso exclusivo para tu propuesta</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><Compass size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>Propuesta a la medida</strong>
                    <span>Mapa de brechas, alcance y ruta sugerida</span>
                  </div>
                </div>
              </div>
            </aside>

            <div className="t360-split-content">
              <h1 className="t360-title">
                Consentimiento y <span className="t360-title-gold">privacidad</span>
              </h1>

              <div className="t360-consent-text">
                <p>
                  <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas para analizar las necesidades estratégicas de tu empresa, generar tu diagnóstico y preparar una propuesta de acompañamiento.
                </p>
                <p>
                  No compartimos tu información con terceros no autorizados. Los resultados son confidenciales y se utilizan exclusivamente para diseñar una intervención pertinente para tu organización.
                </p>
                <p>
                  Puedes conocer, actualizar, rectificar o suprimir tus datos y revocar esta autorización escribiendo a{' '}
                  <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>. Consulta nuestra{' '}
                  <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer">política de privacidad</a>.
                </p>
              </div>

              <label className="t360-checkbox-row">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => {
                    setAcceptedPrivacy(e.target.checked);
                    clearFieldError('privacy');
                  }}
                />
                <span>Autorizo el tratamiento de mis datos en los términos descritos.</span>
              </label>

              <button
                type="button"
                className="t360-btn-primary t360-btn-full"
                disabled={!acceptedPrivacy}
                onClick={() => setStage('formulario')}
              >
                Continuar
              </button>
            </div>
          </div>

          <div className="t360-back-home-wrap">
            <button
              type="button"
              className="t360-back-home-btn"
              onClick={() => navigate('/')}
            >
              <ChevronLeft size={15} /> Volver al inicio
            </button>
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
    <div className="t360-shell">
      <div className="t360-topbar bs-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <span className="bs-topbar-meta">
          Paso <strong>{step} de {totalSteps}</strong>
        </span>
      </div>

      <main className="t360-main t360-main-wide bs-main">
        <div className="t360-split-card bs-split-card">
          <aside className="t360-split-aside bs-aside">
            <div className="bs-aside-inner">
              <div className="bs-brand-row">
                <img
                  src="/marca/logo-moneda.png"
                  alt="Auténticos"
                  className="bs-aside-coin"
                />
                <div>
                  <span className="bs-aside-eyebrow">Empresas</span>
                  <h2 className="bs-aside-heading">Diagnóstico empresarial</h2>
                </div>
              </div>

              <div className="bs-progress-box">
                <div className="bs-progress-top">
                  <span>Progreso general</span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="bs-progress-track">
                  <div className="bs-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              <div className="bs-mobile-progress">
                <span>Bloque {step}: {activeStepMeta.short}</span>
                <strong>{step}/{totalSteps}</strong>
              </div>

              <nav className="bs-steps-nav" aria-label="Bloques del diagnóstico">
                {STEPS.map((s) => {
                  const isActive = s.id === step;
                  const isDone = s.id < step || (s.id <= maxStepReached && s.id !== step);
                  const canClick = s.id <= maxStepReached && s.id !== step;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`bs-step-item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''} ${canClick ? 'is-clickable' : ''}`}
                      disabled={!canClick}
                      onClick={() => canClick && goToStep(s.id)}
                    >
                      <span className="bs-step-dot">
                        {s.id < step ? <Check size={13} strokeWidth={3} /> : s.id}
                      </span>
                      <span>{s.short}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="bs-aside-note">
                <ShieldCheck size={15} />
                <span>Tus respuestas se guardan automáticamente como borrador en este navegador.</span>
              </div>
            </div>
          </aside>

          <div className="t360-split-content bs-content">
            {hasDraftNotice && (
              <div className="bs-draft-bar">
                <span>
                  <Save size={14} /> Borrador restaurado automáticamente.
                </span>
                <button type="button" className="bs-draft-reset" onClick={handleResetDraft}>
                  <RotateCcw size={12} /> Reiniciar
                </button>
              </div>
            )}

            <span className="bs-step-eyebrow">Bloque {step} de {totalSteps}</span>
            <h1 className="bs-step-title">{activeStepMeta.title}</h1>
            <p className="bs-step-desc">{activeStepMeta.desc}</p>

            {formMessage && (
              <div className="t360-alert-error" role="alert" style={{ marginBottom: 18 }}>
                <AlertCircle size={16} />
                <span>{formMessage}</span>
              </div>
            )}

            <form
              className="bs-form"
              onSubmit={step === totalSteps ? handleSubmit : (e) => { e.preventDefault(); nextStep(); }}
              noValidate
            >
              {renderStep()}

              <div className="bs-nav-row">
                {step === 1 ? (
                  <button
                    key="prev-consent"
                    type="button"
                    className="t360-btn-secondary"
                    onClick={() => setStage('privacidad')}
                  >
                    <ChevronLeft size={17} /> Volver
                  </button>
                ) : (
                  <button
                    key={`prev-${step}`}
                    type="button"
                    className="t360-btn-secondary"
                    onClick={prevStep}
                  >
                    <ChevronLeft size={17} /> Anterior
                  </button>
                )}

                {step < totalSteps ? (
                  <button
                    key={`next-${step}`}
                    type="button"
                    className="t360-btn-primary bs-btn-next"
                    onClick={nextStep}
                  >
                    Siguiente <ChevronRight size={17} />
                  </button>
                ) : (
                  <button
                    key="submit-final"
                    type="submit"
                    className="t360-btn-primary bs-btn-next"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 size={17} className="t360-spin" /> Enviando...
                      </>
                    ) : (
                      <>
                        Finalizar diagnóstico <Send size={16} />
                      </>
                    )}
                  </button>
                )}
              </div>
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
};

export default BusinessScan;
