import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import './LegalPage.css';

const LegalPage = ({ type = 'privacidad' }) => {
  const isPrivacy = type === 'privacidad';

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = isPrivacy
      ? 'Política de Privacidad y Tratamiento de Datos | Auténticos'
      : 'Términos y Condiciones | Auténticos';
  }, [isPrivacy]);

  return (
    <div className="legal-shell">
      <header className="legal-header">
        <div className="legal-header-inner">
          <Link to="/" className="legal-back-link">
            <ArrowLeft size={16} /> Volver al inicio
          </Link>
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="legal-logo" />
        </div>
      </header>

      <main className="legal-main">
        <article className="legal-card">
          <div className="legal-title-row">
            <span className="legal-icon-badge">
              {isPrivacy ? <ShieldCheck size={20} /> : <FileText size={20} />}
            </span>
            <div>
              <span className="legal-kicker">DO IT COLOMBIA S.A.S. · NIT 901160468-7</span>
              <h1>
                {isPrivacy
                  ? 'Política de Privacidad y Tratamiento de Datos Personales'
                  : 'Términos y Condiciones de Uso'}
              </h1>
              <p className="legal-updated">Última actualización: Diciembre de 2026</p>
            </div>
          </div>

          {isPrivacy ? (
            <div className="legal-body">
              <h2>1. Responsable del tratamiento</h2>
              <p>
                <strong>DO IT COLOMBIA S.A.S.</strong> (marca comercial <strong>Auténticos</strong>), identificada con{' '}
                <strong>NIT 901160468-7</strong>, con domicilio en Colombia y correo oficial de contacto{' '}
                <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>, es responsable del tratamiento de los datos personales recolectados en{' '}
                <code>enesencia.autenticos.co</code>, en cumplimiento de la <strong>Ley 1581 de 2012</strong> y el Decreto 1377 de 2013.
              </p>

              <h2>2. Datos recolectados y finalidades</h2>
              <ul>
                <li>
                  <strong>Diagnósticos y autoevaluaciones (Eneagrama, 6 Dominios, Liderazgo, Test 360, Temperamento, Diagnóstico Empresarial y Diagnóstico Financiero):</strong>{' '}
                  nombre, correo electrónico, celular y respuestas de evaluación, usados exclusivamente para generar tus reportes personalizados, coordinar procesos formativos y enviar el enlace de tus resultados.
                </li>
                <li>
                  <strong>Confidencialidad especial en Test 360:</strong> las respuestas de evaluadores se desvinculan irreversiblemente de su identidad al finalizar. El líder nunca ve quién respondió ni puntajes individuales cuando un grupo no alcanza el mínimo de confidencialidad. Los evaluadores pueden solicitar la baja en cualquier momento mediante el enlace incluido en su invitación.
                </li>
                <li>
                  <strong>Pagos e inscripciones:</strong> los pagos son procesados por <strong>Mercado Pago</strong>. Auténticos no almacena números de tarjetas de crédito ni códigos CVV.
                </li>
              </ul>

              <h2>3. Derechos de los titulares (Habeas Data)</h2>
              <p>
                Como titular tienes derecho a conocer, actualizar, rectificar y suprimir tus datos personales, así como a revocar la autorización otorgada. Puedes ejercer estos derechos escribiendo a{' '}
                <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a> con el asunto <em>«Solicitud Habeas Data»</em>. Responderemos en los términos establecidos por la ley colombiana.
              </p>

              <h2>4. Cookies y analítica</h2>
              <p>
                Utilizamos cookies técnicas estrictamente necesarias para guardar tu progreso en los tests y tu sesión. Las cookies analíticas (Google Analytics / Tag Manager) solo se activan si otorgas tu consentimiento expreso en el banner de cookies, sin transmitir correos ni tokens personales.
              </p>

              <h2>5. Seguridad y conservación</h2>
              <p>
                Protegemos tu información mediante cifrado en tránsito (HTTPS/TLS), políticas de aislamiento por fila (Row Level Security) y control de acceso restringido. Conservamos tus datos únicamente por el tiempo necesario para la finalidad formativa o mientras no solicites su supresión.
              </p>
            </div>
          ) : (
            <div className="legal-body">
              <h2>1. Objeto y alcance</h2>
              <p>
                El presente documento regula el acceso y uso de la plataforma <code>enesencia.autenticos.co</code>, operada por{' '}
                <strong>DO IT COLOMBIA S.A.S. (Auténticos, NIT 901160468-7)</strong>. Al navegar o realizar cualquier diagnóstico aceptas estos términos.
              </p>

              <h2>2. Naturaleza formativa de los diagnósticos</h2>
              <p>
                Todos los tests y reportes de Auténticos (Eneagrama, 6 Dominios, Test 360 de Competencias de Liderazgo, Temperamento, Diagnóstico Empresarial y Diagnóstico Financiero) tienen un carácter <strong>estrictamente formativo y de autoconocimiento</strong>. No sustituyen diagnósticos médicos, psicológicos clínicos ni constituyen decisiones automáticas de empleo, desvinculación o compensación.
              </p>

              <h2>3. Pagos, cupones y derecho de retracto</h2>
              <ul>
                <li>Los precios se expresan en pesos colombianos (COP) y se procesan a través de <strong>Mercado Pago</strong>.</li>
                <li>Para compras de productos o servicios digitales no consumidos, el usuario podrá ejercer su derecho de retracto conforme al artículo 47 de la <strong>Ley 1480 de 2011</strong> escribiendo a <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a> dentro de los cinco (5) días hábiles siguientes a la compra, siempre que el servicio o reporte digital personalizado no haya sido ejecutado o entregado en su totalidad.</li>
              </ul>

              <h2>4. Propiedad intelectual</h2>
              <p>
                Los textos, metodologías, preguntas, algoritmos de cálculo, diseños gráficos, reportes PDF y marcas de <strong>Auténticos</strong> son propiedad de DO IT COLOMBIA S.A.S. Queda prohibida su reproducción comercial o distribución no autorizada.
              </p>

              <h2>5. Contacto</h2>
              <p>
                Para soporte, dudas o solicitudes relacionadas con estos términos, escríbenos a{' '}
                <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>.
              </p>
            </div>
          )}

          <div className="legal-footer-nav">
            <Link to={isPrivacy ? '/terminos-y-condiciones' : '/politica-privacidad'}>
              {isPrivacy ? 'Ver Términos y Condiciones' : 'Ver Política de Privacidad'}
            </Link>
            <span>·</span>
            <Link to="/">Ir al Ecosistema de Diagnósticos</Link>
          </div>
        </article>
      </main>
    </div>
  );
};

export default LegalPage;
