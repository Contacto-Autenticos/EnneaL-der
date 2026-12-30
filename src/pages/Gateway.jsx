import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Lock,
  Building2,
  Wallet,
  User,
  Users,
  Award,
  Radar,
  Layers,
  Flame,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import './Gateway.css';

const EMPRESAS_ITEMS = [
  {
    title: 'Test 360',
    desc: 'Evaluación 360° de competencias',
    icon: Radar,
    badge: 'Nuevo',
    badgeType: 'gold',
    to: '/test-360',
  },
  {
    title: 'Liderazgo',
    desc: 'Perfil y estilo de liderazgo',
    icon: Award,
    to: '/liderazgo-test-intro',
  },
  {
    title: 'Diag. Empresarial',
    desc: 'Salud y madurez de tu empresa',
    icon: Building2,
    to: '/diagnostico-empresarial',
  },
  {
    title: 'Eneagrama Empresas',
    desc: 'Dinámica y roles de equipo',
    icon: Users,
    to: '/eneagrama-empresas',
  },
];

const PERSONAL_ITEMS = [
  {
    title: '6 Dominios',
    desc: 'Mapa integral de 6 áreas de vida',
    icon: Layers,
    badge: 'Gratis',
    badgeType: 'green',
    to: '/dominios-landing',
  },
  {
    title: 'Eneagrama Personas',
    desc: 'Autoconocimiento y personalidad',
    icon: User,
    to: '/eneagrama',
  },
  {
    title: 'Diag. Financiero',
    desc: 'Claridad y orden financiero',
    icon: Wallet,
    href: 'https://finanzas.autenticos.co/',
  },
  {
    title: 'Temperamento',
    desc: 'Tendencias naturales de conducta',
    icon: Flame,
    to: '/test-temperamento-intro',
  },
];

const Gateway = () => {
  const navigate = useNavigate();

  const handleOpen = (item) => {
    if (item.href) {
      window.location.href = item.href;
    } else if (item.to) {
      navigate(item.to);
    }
  };

  const renderCard = (item) => {
    const Icon = item.icon;
    return (
      <button
        key={item.title}
        type="button"
        className="gw-tool-card"
        onClick={() => handleOpen(item)}
      >
        <span className="gw-tool-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <div className="gw-tool-body">
          <div className="gw-tool-title-row">
            <span className="gw-tool-title">{item.title}</span>
            {item.badge && (
              <span className={`gw-tool-badge gw-badge-${item.badgeType}`}>
                {item.badge}
              </span>
            )}
          </div>
          <span className="gw-tool-desc">{item.desc}</span>
        </div>
        <ChevronRight size={16} className="gw-tool-arrow" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="gateway-container">
      <div className="gateway-overlay" />

      <main className="gw-main">
        <div className="gw-split-card">
          {/* Columna izquierda: Identidad Auténticos */}
          <aside className="gw-aside">
            <div className="gw-aside-top">
              <a
                href="https://www.autenticos.co/"
                target="_blank"
                rel="noopener noreferrer"
                className="gw-logo-link"
              >
                <img
                  src="/marca/logo-moneda.png"
                  alt="Auténticos Global Leadership"
                  className="gw-logo"
                />
              </a>
              <h1 className="gw-aside-title">
                Ecosistema de <span>Diagnósticos</span>
              </h1>
              <p className="gw-aside-desc">
                Herramientas diseñadas para medir con claridad tu liderazgo, tu empresa y tu desarrollo personal.
              </p>
            </div>

            <div className="gw-aside-pillars">
              <div className="gw-pillar">
                <span className="gw-pillar-icon"><Sparkles size={15} /></span>
                <span>Metodología oficial Auténticos</span>
              </div>
              <div className="gw-pillar">
                <span className="gw-pillar-icon"><BarChart3 size={15} /></span>
                <span>Reportes visuales y accionables</span>
              </div>
              <div className="gw-pillar">
                <span className="gw-pillar-icon"><ShieldCheck size={15} /></span>
                <span>Proceso privado y confidencial</span>
              </div>
            </div>
          </aside>

          {/* Columna derecha: Catálogo categorizado */}
          <section className="gw-panel" aria-label="Herramientas disponibles">
            <div className="gw-group">
              <div className="gw-group-head">
                <span className="gw-group-kicker">Liderazgo y Empresas</span>
                <span className="gw-group-line" aria-hidden="true" />
              </div>
              <div className="gw-tools-grid">
                {EMPRESAS_ITEMS.map(renderCard)}
              </div>
            </div>

            <div className="gw-group">
              <div className="gw-group-head">
                <span className="gw-group-kicker">Desarrollo Personal y Finanzas</span>
                <span className="gw-group-line" aria-hidden="true" />
              </div>
              <div className="gw-tools-grid">
                {PERSONAL_ITEMS.map(renderCard)}
              </div>
            </div>
          </section>
        </div>

        <footer className="gw-footer">
          <span>© {new Date().getFullYear()} Auténticos</span>
          <span aria-hidden="true">·</span>
          <Link to="/politica-privacidad" className="gw-footer-link">Privacidad</Link>
          <span aria-hidden="true">·</span>
          <Link to="/terminos-y-condiciones" className="gw-footer-link">Términos</Link>
        </footer>
      </main>

      {/* Acceso discreto para administradores */}
      <button
        type="button"
        className="gw-admin-trigger"
        onClick={() => navigate('/admin')}
        title="Acceso administrador"
        aria-label="Acceso administrador"
      >
        <Lock size={15} />
      </button>
    </div>
  );
};

export default Gateway;
