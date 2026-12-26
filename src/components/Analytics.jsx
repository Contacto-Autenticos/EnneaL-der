import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function sanitizePagePath(pathname) {
    // Enmascarar tokens personales en rutas de Test 360 y nunca incluir query params con PII (email, name, etc.)
    return String(pathname || '/')
        .replace(/\/test-360\/(evaluar|baja|seguimiento)\/[^/]+/i, '/test-360/$1/[token]');
}

const Analytics = () => {
    const location = useLocation();

    useEffect(() => {
        const cleanPath = sanitizePagePath(location.pathname);

        // Enviar evento de vista de página para Google Analytics 4 (sin PII)
        if (typeof window.gtag === 'function') {
            window.gtag('event', 'page_view', {
                page_path: cleanPath,
                page_title: document.title,
                send_to: 'G-8GMEDNBSZP'
            });
        }

        // Enviar evento custom "pageview" a Google Tag Manager (sin PII)
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
            event: 'pageview',
            page_path: cleanPath,
            page_title: document.title,
        });
    }, [location.pathname]);

    return null;
};

export default Analytics;
