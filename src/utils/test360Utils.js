/**
 * Utilidades y motor de cálculo para el Test 360 de competencias de liderazgo (v2.0)
 * - Sin redondeo en cálculos internos; 1 decimal en pantalla, 2 decimales en detalle.
 * - Tolerancia 1e-9 para comparaciones exactas de umbrales.
 * - NULL ("No se me ha presentado" / "No lo he observado") se excluye de numerador y denominador.
 */

export const TOLERANCIA = 1e-9;

export const DEFAULT_PARAMETROS = {
  MIN_GRUPO: 3,
  MIN_TERCEROS: 3,
  UMBRAL_BRECHA: 1.0,
  NIVEL_ALTO: 4.0,
  NIVEL_BAJO: 3.5,
  MAX_DISPERSION: 1.0,
  UMBRAL_CONTEXTO: 1.0,
  UMBRAL_COMPONENTES: 1.0,
  BAJA_VISIBILIDAD: 0.5,
  TOP_N: 3,
  B1_11_ACTIVO: true,
  MOSTRAR_JEFE_SEPARADO: true,
  INVITADOS_MIN: 3,
  INVITADOS_MAX: 10,
  VENTANA_DIAS: 10,
  RECORDATORIO_DIA: 3,
  ABIERTA_MAX_CAR: 300,
  SEGUIMIENTO_DIAS: 30,
  RETENCION_MESES: 'por_definir',
  MINUTOS_ESTIMADOS: 12,
  PILOTO_ACTIVO: true,
  LIBERACION_FACILITADOR: true,
  ESPEJO_VIGENCIA_DIAS: 30,
  MIN_LIDERES_B2B: 5,
  PROGRAMA_MESES: 6,
};

export const FAMILIAS_T360 = {
  1: {
    id: 1,
    nombre: 'Comunicación y relación interpersonal',
    corto: 'Comunicación',
    pausaTitulo: 'Primer bloque completado (25%)',
    pausaTextoLider:
      'Toma un respiro breve. Acabas de revisar cómo te comunicas; ahora pasamos a cómo coordinas, resuelves tensiones y construyes con otras personas.',
  },
  2: {
    id: 2,
    nombre: 'Dirección y trabajo en equipo',
    corto: 'Dirección y equipo',
    pausaTitulo: '¡Vas por la mitad! (50%)',
    pausaTextoLider:
      'Suelta los hombros y tómate diez segundos. Recuerda responder por hechos recientes, no por intenciones. Sigue el bloque sobre cómo analizas, decides y te adaptas.',
  },
  3: {
    id: 3,
    nombre: 'Pensamiento crítico y resolución de problemas',
    corto: 'Pensamiento crítico',
    pausaTitulo: 'Último tramo (75%)',
    pausaTextoLider:
      'Gracias por tu honestidad hasta aquí. En este bloque final revisamos cómo manejas tus emociones, tu tiempo y tus compromisos.',
  },
  4: {
    id: 4,
    nombre: 'Autogestión y regulación emocional',
    corto: 'Autogestión',
    pausaTitulo: null,
    pausaTextoLider: null,
  },
};

export const ESCALA_FRECUENCIA = [
  { valor: 1, etiqueta: 'Nunca', ayudaLider: 'No lo hago.', ayudaEvaluador: 'No lo he visto hacerlo.' },
  { valor: 2, etiqueta: 'Rara vez', ayudaLider: 'Lo hago pocas veces.', ayudaEvaluador: 'Lo he visto pocas veces.' },
  { valor: 3, etiqueta: 'A veces', ayudaLider: 'Lo hago en algunas ocasiones y en otras no.', ayudaEvaluador: 'Lo veo en algunas ocasiones y en otras no.' },
  { valor: 4, etiqueta: 'Casi siempre', ayudaLider: 'Lo hago en la mayoría de las ocasiones.', ayudaEvaluador: 'Lo veo en la mayoría de las ocasiones.' },
  { valor: 5, etiqueta: 'Siempre', ayudaLider: 'Lo hago en todas o casi todas las ocasiones.', ayudaEvaluador: 'Lo veo en todas o casi todas las ocasiones.' },
];

export const OPCION_NULL = {
  valor: null,
  etiquetaLider: 'No se me ha presentado',
  ayudaLider: 'No tuve ocasión de hacerlo.',
  etiquetaEvaluador: 'No lo he observado',
  ayudaEvaluador: 'No he tenido ocasión de observarlo.',
};

export const NOTAS_DESBALANCE_COMPONENTES = {
  C04: {
    nombre: 'Negociación y persuasión ética',
    compA: 'C04-A',
    compB: 'C04-B',
    aMayorQueB: 'Se ve más la búsqueda de acuerdos que la forma de proponer ideas y de aceptar el no.',
    bMayorQueA: 'Se ve más la forma de proponer ideas con razones que la búsqueda de acuerdos que sirvan a ambas partes.',
  },
  C14: {
    nombre: 'Creatividad e innovación aplicada',
    compA: 'C14-A',
    compB: 'C14-B',
    aMayorQueB: 'Se generan ideas con facilidad; hay espacio para probarlas y llevarlas al uso.',
    bMayorQueA: 'Se llevan ideas a la práctica; hay espacio para explorar más alternativas antes de decidir.',
  },
  C17: {
    nombre: 'Resiliencia y manejo sostenible del estrés',
    compA: 'C17-A',
    compB: 'C17-B',
    aMayorQueB: 'Se ve cuidado de la carga y los descansos; hay espacio para reconstruir un plan después de un golpe.',
    bMayorQueA: 'Se ve recuperación después de los golpes; hay espacio para pedir ayuda y ajustar el ritmo antes de llegar al límite.',
  },
};

export const COMPONENT_SHORT_LABELS = {
  'C04-A': 'Negociación',
  'C04-B': 'Persuasión ética',
  'C14-A': 'Creatividad',
  'C14-B': 'Innovación aplicada',
  'C17-A': 'Manejo sostenible del estrés',
  'C17-B': 'Resiliencia',
};

export function formatComponenteNombre(componenteCodigo, componenteNombre, competenciaNombre) {
  if (componenteCodigo && COMPONENT_SHORT_LABELS[componenteCodigo]) {
    return COMPONENT_SHORT_LABELS[componenteCodigo];
  }
  return componenteNombre || competenciaNombre || '';
}

export function parseParametros(rows = []) {
  const result = { ...DEFAULT_PARAMETROS };
  for (const row of rows) {
    if (!row?.nombre) continue;
    if (row.tipo === 'number') {
      const parsed = Number(row.valor);
      if (!Number.isNaN(parsed)) result[row.nombre] = parsed;
    } else if (row.tipo === 'boolean') {
      result[row.nombre] = String(row.valor).toLowerCase() === 'true';
    } else {
      result[row.nombre] = row.valor;
    }
  }
  return result;
}

/**
 * Construye la secuencia exacta de pantallas del Líder según parámetros activos:
 * - Bloques 1..4 en orden de tabla (sin aleatorizar).
 * - B1-11 solo si B1_11_ACTIVO = true (T15).
 * - CB-1..4 al final de cada bloque + pausas al terminar bloques 1, 2 y 3.
 * - PC-01..04 + pantalla de experiencia solo si PILOTO_ACTIVO = true (T17).
 */
export function buildLeaderFlowSteps(items = [], params = DEFAULT_PARAMETROS) {
  const steps = [];
  const b111Active = Boolean(params.B1_11_ACTIVO);
  const pilotoActive = Boolean(params.PILOTO_ACTIVO);

  for (const bloque of [1, 2, 3, 4]) {
    const blockItems = items
      .filter((it) => it.bloque === bloque && !it.es_abierta && !it.piloto)
      .filter((it) => (it.id === 'B1-11' ? b111Active : true))
      .sort((a, b) => a.orden - b.orden);

    blockItems.forEach((item, idx) => {
      steps.push({
        type: 'item',
        bloque,
        indexInBlock: idx + 1,
        totalInBlock: blockItems.length,
        item,
      });
    });

    const cbItem = items.find((it) => it.bloque === bloque && it.es_abierta && it.tipo_abierta === 'CB');
    if (cbItem) {
      steps.push({
        type: 'abierta_cb',
        bloque,
        item: cbItem,
      });
    }

    if (bloque < 4) {
      steps.push({
        type: 'pausa',
        bloque,
        porcentaje: bloque * 25,
        titulo: FAMILIAS_T360[bloque].pausaTitulo,
        texto: FAMILIAS_T360[bloque].pausaTextoLider,
      });
    }
  }

  if (pilotoActive) {
    const pilotItems = items
      .filter((it) => it.piloto && !it.es_abierta)
      .sort((a, b) => a.orden - b.orden);

    pilotItems.forEach((item, idx) => {
      steps.push({
        type: 'item_piloto',
        bloque: 5,
        indexInBlock: idx + 1,
        totalInBlock: pilotItems.length,
        item,
      });
    });

    steps.push({
      type: 'experiencia_piloto',
      bloque: 5,
    });
  }

  return steps;
}

export function formatScore1(val) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return Number(val).toFixed(1);
}

export function formatScore2(val) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return Number(val).toFixed(2);
}

/**
 * Calcula el Reporte Espejo Inmediato (solo serie del Líder).
 * - Produce las 23 filas (17 competencias + 6 componentes) sin promedio por familia ni puntaje total.
 * - Excluye B4-11 de C16 y lo entrega aparte como autopercepción.
 * - Excluye PC-01..04 de cualquier puntaje.
 * - Excluye NULL de numerador y denominador (T09).
 * - Sin matriz de brechas ni etiquetas (T23).
 */
export function calculateEspejoReport(items = [], respuestas = {}, abiertas = {}, params = DEFAULT_PARAMETROS) {
  const b111Active = Boolean(params.B1_11_ACTIVO);
  const umbralComp = Number(params.UMBRAL_COMPONENTES ?? 1.0);
  const topN = Number(params.TOP_N ?? 3);

  // Ítems que alimentan las 23 filas (excluye B4-11, piloto y abiertas)
  const scorableItems = items
    .filter((it) => !it.es_abierta && !it.piloto && !it.solo_lider)
    .filter((it) => (it.id === 'B1-11' ? b111Active : true))
    .sort((a, b) => (a.bloque !== b.bloque ? a.bloque - b.bloque : a.orden - b.orden));

  // Agrupar en las 23 filas preservando el orden exacto de la spec
  const rowMap = new Map();

  for (const item of scorableItems) {
    const rowId = item.componente_codigo || item.competencia_codigo;
    const isComponent = Boolean(item.componente_codigo);
    const nombre = isComponent
      ? formatComponenteNombre(item.componente_codigo, item.componente_nombre, item.competencia_nombre)
      : item.competencia_nombre;

    if (!rowMap.has(rowId)) {
      rowMap.set(rowId, {
        id: rowId,
        bloque: item.bloque,
        familia: FAMILIAS_T360[item.bloque]?.nombre || '',
        competenciaCodigo: item.competencia_codigo,
        competenciaNombre: item.competencia_nombre,
        componenteCodigo: item.componente_codigo,
        componenteNombre: item.componente_nombre,
        nombre,
        items: [],
      });
    }

    const rawVal = respuestas[item.id];
    const validVal = rawVal === null || rawVal === undefined ? null : Number(rawVal);

    rowMap.get(rowId).items.push({
      id: item.id,
      foco: item.foco,
      textoLider: item.texto_lider,
      valor: validVal,
    });
  }

  const filas = Array.from(rowMap.values()).map((row) => {
    const validValues = row.items.map((i) => i.valor).filter((v) => v !== null && !Number.isNaN(v));
    const pLider = validValues.length > 0
      ? validValues.reduce((acc, v) => acc + v, 0) / validValues.length
      : null;

    return {
      ...row,
      pLider,
      validCount: validValues.length,
      totalItems: row.items.length,
      evidenciaInsuficiente: validValues.length === 0,
      notaDesbalance: null,
    };
  });

  // Alertas de desbalance entre componentes (C04, C14, C17) usando P_Lider en Espejo (pág. 21)
  const desbalances = [];
  Object.entries(NOTAS_DESBALANCE_COMPONENTES).forEach(([compKey, cfg]) => {
    const rowA = filas.find((f) => f.id === cfg.compA);
    const rowB = filas.find((f) => f.id === cfg.compB);
    if (rowA?.pLider !== null && rowB?.pLider !== null && rowA && rowB) {
      const diff = rowA.pLider - rowB.pLider;
      if (Math.abs(diff) + TOLERANCIA >= umbralComp) {
        const nota = diff > 0 ? cfg.aMayorQueB : cfg.bMayorQueA;
        rowA.notaDesbalance = nota;
        rowB.notaDesbalance = nota;
        desbalances.push({
          competenciaCodigo: compKey,
          nombre: cfg.nombre,
          valorA: rowA.pLider,
          valorB: rowB.pLider,
          nota,
        });
      }
    }
  });

  // Ítem B4-11 (solo Líder) mostrado aparte
  const itemB411 = items.find((it) => it.id === 'B4-11');
  const valB411 = respuestas['B4-11'] === null || respuestas['B4-11'] === undefined
    ? null
    : Number(respuestas['B4-11']);

  const autopercepcionB411 = itemB411
    ? {
        id: 'B4-11',
        textoLider: itemB411.texto_lider,
        valor: valB411,
      }
    : null;

  // Tres conductas que más y tres que menos se reconoce (pág. 25)
  const filasConValor = filas.filter((f) => f.pLider !== null);
  const ordenDesc = [...filasConValor].sort((a, b) => b.pLider - a.pLider);
  const ordenAsc = [...filasConValor].sort((a, b) => a.pLider - b.pLider);

  const masReconocidas = ordenDesc.slice(0, topN);
  const topIds = new Set(masReconocidas.map((f) => f.id));
  const menosReconocidas = ordenAsc.filter((f) => !topIds.has(f.id)).slice(0, topN);

  // Condiciones escritas por el líder en CB-1..4
  const condiciones = [1, 2, 3, 4]
    .map((b) => ({
      bloque: b,
      familia: FAMILIAS_T360[b].nombre,
      texto: (abiertas[`CB-${b}`] || '').trim(),
    }))
    .filter((c) => c.texto.length > 0);

  return {
    versionReglas: 'v2.0',
    filas,
    masReconocidas,
    menosReconocidas,
    desbalances,
    autopercepcionB411,
    condiciones,
    calculadoEn: new Date().toISOString(),
  };
}

export const T360_STORAGE_KEY = 't360_espejo_token';

export const GRUPOS_EVALUADOR = [
  { codigo: 'J', nombre: 'Jefe directo', desc: 'Se muestra como serie aparte (no anónima).' },
  { codigo: 'P', nombre: 'Pares laborales', desc: 'Colegas de tu mismo nivel.' },
  { codigo: 'E', nombre: 'Equipo directo', desc: 'Personas que te reportan.' },
  { codigo: 'A', nombre: 'Aliados laborales', desc: 'Clientes internos, socios o proveedores.' },
  { codigo: 'F', nombre: 'Familia y amigos cercanos', desc: 'Entorno personal (6 preguntas adaptadas al hogar).' },
];

export const CONTEXTO_ANTIGUEDAD = [
  'Menos de 6 meses',
  '6 meses a 1 año',
  '1 a 3 años',
  'Más de 3 años',
];

export const CONTEXTO_FRECUENCIA = [
  'A diario',
  'Varias veces por semana',
  'Algunas veces al mes',
  'Pocas veces al año',
];

/**
 * Secuencia de pantallas para Evaluadores (J, P, E, A, F):
 * - Excluye B4-11 (solo_lider = true — T16).
 * - Respeta B1_11_ACTIVO (T15) y PILOTO_ACTIVO (T17).
 * - Para grupo F usa texto_hogar donde exista (los 6 ítems †).
 * - Incluye CB-1..4 al final de cada bloque, pausas 25/50/75% con [Nombre],
 *   y preguntas abiertas finales AB-01 y AB-02.
 */
export function buildEvaluatorFlowSteps(items = [], params = DEFAULT_PARAMETROS, { grupo = 'P', liderNombre = '' } = {}) {
  const steps = [];
  const b111Active = Boolean(params.B1_11_ACTIVO);
  const pilotoActive = Boolean(params.PILOTO_ACTIVO);
  const nombre = liderNombre || 'esta persona';

  const replaceName = (txt) => String(txt || '').replace(/\[Nombre\]/g, nombre);

  const pausasEval = {
    1: `Toma un respiro breve. Acabas de responder sobre cómo se comunica ${nombre}; ahora pasamos a cómo coordina, resuelve tensiones y construye con otras personas.`,
    2: `Suelta los hombros y tómate diez segundos. Recuerda responder por hechos recientes que hayas visto en ${nombre}. Sigue el bloque sobre cómo analiza, decide y se adapta.`,
    3: `Gracias por tu honestidad hasta aquí; cada respuesta le da claridad a ${nombre}. En este bloque final respondes sobre cómo maneja sus emociones, su tiempo y sus compromisos.`,
  };

  for (const bloque of [1, 2, 3, 4]) {
    const blockItems = items
      .filter((it) => it.bloque === bloque && !it.es_abierta && !it.piloto && !it.solo_lider)
      .filter((it) => (it.id === 'B1-11' ? b111Active : true))
      .sort((a, b) => a.orden - b.orden);

    blockItems.forEach((item, idx) => {
      const texto = grupo === 'F' && item.texto_hogar ? item.texto_hogar : item.texto_evaluador;
      steps.push({
        type: 'item',
        bloque,
        indexInBlock: idx + 1,
        totalInBlock: blockItems.length,
        item: { ...item, textoDisplay: replaceName(texto) },
      });
    });

    const cbItem = items.find((it) => it.bloque === bloque && it.es_abierta && it.tipo_abierta === 'CB');
    if (cbItem) {
      steps.push({
        type: 'abierta_cb',
        bloque,
        item: { ...cbItem, textoDisplay: replaceName(cbItem.texto_evaluador) },
      });
    }

    if (bloque < 4) {
      steps.push({
        type: 'pausa',
        bloque,
        porcentaje: bloque * 25,
        titulo: FAMILIAS_T360[bloque].pausaTitulo,
        texto: pausasEval[bloque],
      });
    }
  }

  // Preguntas abiertas finales AB-01 y AB-02
  const abItems = items
    .filter((it) => it.es_abierta && it.tipo_abierta === 'AB')
    .sort((a, b) => a.orden - b.orden);

  abItems.forEach((item, idx) => {
    steps.push({
      type: 'abierta_ab',
      bloque: 5,
      indexInBlock: idx + 1,
      totalInBlock: abItems.length,
      item: { ...item, textoDisplay: replaceName(item.texto_evaluador) },
    });
  });

  if (pilotoActive) {
    const pilotItems = items
      .filter((it) => it.piloto && !it.es_abierta)
      .sort((a, b) => a.orden - b.orden);

    pilotItems.forEach((item, idx) => {
      steps.push({
        type: 'item_piloto',
        bloque: 5,
        indexInBlock: idx + 1,
        totalInBlock: pilotItems.length,
        item: { ...item, textoDisplay: replaceName(item.texto_evaluador) },
      });
    });

    steps.push({
      type: 'experiencia_piloto',
      bloque: 5,
    });
  }

  return steps;
}
