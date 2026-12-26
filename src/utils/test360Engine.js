/**
 * Motor matemático completo del Test 360 de competencias de liderazgo (v2.0)
 * - Sin redondeo en cálculos internos; 1 decimal en pantalla, 2 en detalle.
 * - Tolerancia 1e-9 para comparaciones exactas de umbrales (T06, T08).
 * - Reglas excluyentes en orden 1..5 con protección de dispersión D(c) > MAX_DISPERSION (T07).
 * - Competencias dobles C04, C14, C17 siempre separadas en 23 filas (T13).
 * - Protección de confidencialidad MIN_GRUPO, MIN_TERCEROS y BAJA_VISIBILIDAD (T10, T11, T12).
 */

import {
  TOLERANCIA,
  DEFAULT_PARAMETROS,
  FAMILIAS_T360,
  NOTAS_DESBALANCE_COMPONENTES,
  formatComponenteNombre,
} from './test360Utils.js';

export const CATEGORIAS_BRECHA = {
  FORTALEZA_VISIBLE: {
    codigo: 'FORTALEZA_VISIBLE',
    etiqueta: 'Lo que ya se nota',
    texto: 'Tú y las personas que te rodean coinciden en que esta conducta se ve con frecuencia. Piensa qué la sostiene para cuidarla.',
  },
  PUNTO_CIEGO: {
    codigo: 'PUNTO_CIEGO',
    etiqueta: 'Lo que aún no ves',
    texto: 'Tú ves esta conducta con más frecuencia que quienes te rodean. Pregunta en qué situaciones la notan y en cuáles no.',
  },
  FORTALEZA_OCULTA: {
    codigo: 'FORTALEZA_OCULTA',
    etiqueta: 'Lo que no te estás reconociendo',
    texto: 'Quienes te rodean ven esta conducta con más frecuencia de la que tú te reconoces. Pregúntate qué te impide darte crédito.',
  },
  AREA_PRIORITARIA: {
    codigo: 'AREA_PRIORITARIA',
    etiqueta: 'Lo que ambos queremos cultivar',
    texto: 'Tú y quienes te rodean ven que esta conducta aparece poco. Es un buen lugar para practicar con apoyo.',
  },
  EN_CONSOLIDACION: {
    codigo: 'EN_CONSOLIDACION',
    etiqueta: 'En construcción',
    texto: 'La conducta aparece, aunque no siempre. Mira en qué situaciones se sostiene y en cuáles no.',
  },
  EVIDENCIA_INSUFICIENTE: {
    codigo: 'EVIDENCIA_INSUFICIENTE',
    etiqueta: 'Evidencia insuficiente',
    texto: 'Pocas personas han visto esta conducta. No se saca ninguna lectura.',
  },
};

export const TEXTO_PERCEPCIONES_DIVIDIDAS =
  'Las personas que respondieron no coinciden entre sí. Mira las respuestas por grupo antes de sacar conclusiones.';

/**
 * Desviación estándar poblacional de un arreglo numérico.
 */
export function stddevPop(values = []) {
  if (!values || values.length === 0) return null;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Evalúa la matriz de brechas en orden estricto (1..5) para una fila.
 * @param {number|null} pLider
 * @param {number|null} pTerceros
 * @param {number|null} dispersion D(c)
 * @param {object} params
 */
export function classifyRow(pLider, pTerceros, dispersion, params = DEFAULT_PARAMETROS) {
  if (pLider === null || pLider === undefined || pTerceros === null || pTerceros === undefined) {
    return {
      categoria: 'EVIDENCIA_INSUFICIENTE',
      etiqueta: CATEGORIAS_BRECHA.EVIDENCIA_INSUFICIENTE.etiqueta,
      texto: CATEGORIAS_BRECHA.EVIDENCIA_INSUFICIENTE.texto,
      percepcionesDivididas: false,
    };
  }

  const nivelAlto = Number(params.NIVEL_ALTO ?? 4.0);
  const nivelBajo = Number(params.NIVEL_BAJO ?? 3.5);
  const umbralBrecha = Number(params.UMBRAL_BRECHA ?? 1.0);
  const maxDispersion = Number(params.MAX_DISPERSION ?? 1.0);

  const percepcionesDivididas =
    dispersion !== null && dispersion !== undefined && dispersion > maxDispersion + TOLERANCIA;

  let categoria = 'EN_CONSOLIDACION';

  // Regla 1: FORTALEZA_VISIBLE
  if (pLider >= nivelAlto - TOLERANCIA && pTerceros >= nivelAlto - TOLERANCIA) {
    categoria = 'FORTALEZA_VISIBLE';
  }
  // Regla 2: PUNTO_CIEGO (solo si NO hay percepciones divididas)
  else if (
    !percepcionesDivididas &&
    pLider >= nivelBajo - TOLERANCIA &&
    pLider - pTerceros >= umbralBrecha - TOLERANCIA
  ) {
    categoria = 'PUNTO_CIEGO';
  }
  // Regla 3: FORTALEZA_OCULTA (solo si NO hay percepciones divididas)
  else if (
    !percepcionesDivididas &&
    pTerceros >= nivelBajo - TOLERANCIA &&
    pTerceros - pLider >= umbralBrecha - TOLERANCIA
  ) {
    categoria = 'FORTALEZA_OCULTA';
  }
  // Regla 4: AREA_PRIORITARIA
  else if (pLider < nivelBajo - TOLERANCIA && pTerceros < nivelBajo - TOLERANCIA) {
    categoria = 'AREA_PRIORITARIA';
  }
  // Regla 5: EN_CONSOLIDACION
  else {
    categoria = 'EN_CONSOLIDACION';
  }

  return {
    categoria,
    etiqueta: CATEGORIAS_BRECHA[categoria].etiqueta,
    texto: CATEGORIAS_BRECHA[categoria].texto,
    percepcionesDivididas,
  };
}

/**
 * Promedio S(r, c) de un evaluador r en los ítems de una fila c (excluyendo NULL).
 */
export function computeEvaluatorRowScore(respuestasMap = {}, itemIds = []) {
  const vals = [];
  for (const id of itemIds) {
    const raw = respuestasMap[id];
    if (raw !== null && raw !== undefined && !Number.isNaN(Number(raw))) {
      vals.push(Number(raw));
    }
  }
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/**
 * Calcula el reporte individual 360 completo a partir de:
 * - items: catálogo t360_item
 * - sesiones: [{ id, grupo ('L','J','P','E','A','F'), respuestas: { [item_id]: 1..5|null }, abiertas: { [item_id]: { texto, texto_moderado, revisada_facilitador } } }]
 * - params: parámetros configurables
 */
export function calculate360Report({ items = [], sesiones = [], params = DEFAULT_PARAMETROS }) {
  const minGrupo = Number(params.MIN_GRUPO ?? 3);
  const minTerceros = Number(params.MIN_TERCEROS ?? 3);
  const bajaVisibilidad = Number(params.BAJA_VISIBILIDAD ?? 0.5);
  const umbralContexto = Number(params.UMBRAL_CONTEXTO ?? 1.0);
  const umbralComponentes = Number(params.UMBRAL_COMPONENTES ?? 1.0);
  const topN = Number(params.TOP_N ?? 3);
  const b111Active = Boolean(params.B1_11_ACTIVO);
  const mostrarJefeSeparado = Boolean(params.MOSTRAR_JEFE_SEPARADO);

  const sesionLider = sesiones.find((s) => s.grupo === 'L') || null;
  const sesionesTerceros = sesiones.filter((s) => s.grupo !== 'L');
  const totalTerceros = sesionesTerceros.length;

  // Conteo de respondientes por grupo (para portada, sin nombres ni revelar si < MIN_GRUPO)
  const conteosBrutos = { L: sesionLider ? 1 : 0, J: 0, P: 0, E: 0, A: 0, F: 0 };
  for (const s of sesionesTerceros) {
    if (conteosBrutos[s.grupo] !== undefined) conteosBrutos[s.grupo]++;
  }

  // Ítems que conforman las 23 filas (excluye B4-11, piloto y abiertas)
  const scorableItems = items
    .filter((it) => !it.es_abierta && !it.piloto && !it.solo_lider)
    .filter((it) => (it.id === 'B1-11' ? b111Active : true))
    .sort((a, b) => (a.bloque !== b.bloque ? a.bloque - b.bloque : a.orden - b.orden));

  // Construir definición de las 23 filas
  const rowDefs = [];
  const rowDefMap = new Map();
  for (const it of scorableItems) {
    const rowId = it.componente_codigo || it.competencia_codigo;
    if (!rowDefMap.has(rowId)) {
      const isComp = Boolean(it.componente_codigo);
      const def = {
        id: rowId,
        bloque: it.bloque,
        familia: FAMILIAS_T360[it.bloque]?.nombre || '',
        competenciaCodigo: it.competencia_codigo,
        competenciaNombre: it.competencia_nombre,
        componenteCodigo: it.componente_codigo,
        componenteNombre: it.componente_nombre,
        nombre: isComp
          ? formatComponenteNombre(it.componente_codigo, it.componente_nombre, it.competencia_nombre)
          : it.competencia_nombre,
        tieneVersionHogar: false,
        items: [],
      };
      rowDefMap.set(rowId, def);
      rowDefs.push(def);
    }
    const def = rowDefMap.get(rowId);
    if (it.texto_hogar) def.tieneVersionHogar = true;
    def.items.push(it);
  }

  const tieneSuficientesTercerosGlobal = totalTerceros >= minTerceros;

  // Calcular cada una de las 23 filas
  const filas = rowDefs.map((def) => {
    const itemIds = def.items.map((i) => i.id);
    const pLider = sesionLider ? computeEvaluatorRowScore(sesionLider.respuestas, itemIds) : null;

    // Calcular S(r, c) para cada tercero
    const scoresPorGrupo = { J: [], P: [], E: [], A: [], F: [] };
    const scoresTerceros = [];
    const scoresLaboral = [];

    for (const s of sesionesTerceros) {
      const sc = computeEvaluatorRowScore(s.respuestas, itemIds);
      if (sc !== null) {
        scoresTerceros.push(sc);
        if (scoresPorGrupo[s.grupo]) scoresPorGrupo[s.grupo].push(sc);
        if (s.grupo === 'P' || s.grupo === 'E' || s.grupo === 'A' || (!mostrarJefeSeparado && s.grupo === 'J')) {
          scoresLaboral.push(sc);
        }
      }
    }

    const avg = (arr) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

    // Baja visibilidad de la fila (pág. 20)
    const sinValorCount = totalTerceros - scoresTerceros.length;
    const proporcionSinValor = totalTerceros > 0 ? sinValorCount / totalTerceros : 1;
    const evidenciaInsuficiente =
      !tieneSuficientesTercerosGlobal ||
      scoresTerceros.length < minTerceros ||
      proporcionSinValor > bajaVisibilidad + TOLERANCIA;

    const pTerceros = evidenciaInsuficiente ? null : avg(scoresTerceros);
    const dispersion = evidenciaInsuficiente ? null : stddevPop(scoresTerceros);
    const minTercerosVal = evidenciaInsuficiente ? null : Math.min(...scoresTerceros);
    const maxTercerosVal = evidenciaInsuficiente ? null : Math.max(...scoresTerceros);

    // Series por grupo respetando MIN_GRUPO y MOSTRAR_JEFE_SEPARADO
    const seriesGrupos = {};
    if (mostrarJefeSeparado && scoresPorGrupo.J.length >= 1) {
      seriesGrupos.J = {
        valor: avg(scoresPorGrupo.J),
        n: scoresPorGrupo.J.length,
        avisoNoAnonimo: true,
      };
    }
    for (const g of ['P', 'E', 'A', 'F']) {
      if (scoresPorGrupo[g].length >= minGrupo) {
        seriesGrupos[g] = {
          valor: avg(scoresPorGrupo[g]),
          n: scoresPorGrupo[g].length,
          min: Math.min(...scoresPorGrupo[g]),
          max: Math.max(...scoresPorGrupo[g]),
        };
      }
    }

    const pLaboral = scoresLaboral.length >= minGrupo ? avg(scoresLaboral) : null;
    const pPersonal = scoresPorGrupo.F.length >= minGrupo ? avg(scoresPorGrupo.F) : null;

    // Clasificación en matriz de brechas
    const clasificacion = evidenciaInsuficiente
      ? {
          categoria: 'EVIDENCIA_INSUFICIENTE',
          etiqueta: CATEGORIAS_BRECHA.EVIDENCIA_INSUFICIENTE.etiqueta,
          texto: CATEGORIAS_BRECHA.EVIDENCIA_INSUFICIENTE.texto,
          percepcionesDivididas: false,
        }
      : classifyRow(pLider, pTerceros, dispersion, params);

    // Detalle por ítem (con regla de baja visibilidad por grupo > 50% NULL)
    const detalleItems = def.items.map((it) => {
      const valLider = sesionLider?.respuestas?.[it.id] ?? null;
      const porGrupo = {};

      const evalGrupoItem = (gKey, grupoSesiones) => {
        if (grupoSesiones.length === 0) return;
        const minReq = gKey === 'J' && mostrarJefeSeparado ? 1 : minGrupo;
        if (grupoSesiones.length < minReq) return;

        const validVals = grupoSesiones
          .map((s) => s.respuestas?.[it.id])
          .filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)))
          .map(Number);

        const nullRatio = (grupoSesiones.length - validVals.length) / grupoSesiones.length;
        if (nullRatio > bajaVisibilidad + TOLERANCIA || validVals.length < minReq) {
          porGrupo[gKey] = { valor: null, pocoObservable: true };
        } else {
          porGrupo[gKey] = { valor: avg(validVals), pocoObservable: false };
        }
      };

      if (mostrarJefeSeparado) {
        evalGrupoItem('J', sesionesTerceros.filter((s) => s.grupo === 'J'));
      }
      evalGrupoItem(
        'Laboral',
        sesionesTerceros.filter(
          (s) => s.grupo === 'P' || s.grupo === 'E' || s.grupo === 'A' || (!mostrarJefeSeparado && s.grupo === 'J')
        )
      );
      evalGrupoItem('Personal', sesionesTerceros.filter((s) => s.grupo === 'F'));

      return {
        id: it.id,
        foco: it.foco,
        textoLider: it.texto_lider,
        valorLider: valLider === null || valLider === undefined ? null : Number(valLider),
        porGrupo,
      };
    });

    return {
      id: def.id,
      bloque: def.bloque,
      familia: def.familia,
      competenciaCodigo: def.competenciaCodigo,
      competenciaNombre: def.competenciaNombre,
      componenteCodigo: def.componenteCodigo,
      componenteNombre: def.componenteNombre,
      nombre: def.nombre,
      tieneVersionHogar: def.tieneVersionHogar,
      pLider,
      pTerceros,
      pLaboral,
      pPersonal,
      dispersion,
      minTerceros: minTercerosVal,
      maxTerceros: maxTercerosVal,
      nTercerosValidos: scoresTerceros.length,
      seriesGrupos,
      evidenciaInsuficiente,
      ...clasificacion,
      notaContexto: null,
      notaDesbalance: null,
      items: detalleItems,
    };
  });

  // Alerta 1: Brecha de contexto (máximo TOP_N notas, las de mayor diferencia — pág. 21, T14)
  const candidatosContexto = filas
    .filter((f) => !f.evidenciaInsuficiente && f.pLaboral !== null && f.pPersonal !== null)
    .map((f) => ({ fila: f, diff: Math.abs(f.pLaboral - f.pPersonal) }))
    .filter((x) => x.diff >= umbralContexto - TOLERANCIA)
    .sort((a, b) => b.diff - a.diff)
    .slice(0, topN);

  for (const { fila } of candidatosContexto) {
    const sufijoHogar = fila.tieneVersionHogar ? ' (con textos adaptados a cada entorno).' : '';
    fila.notaContexto = `Esta conducta se ve distinta en el trabajo y fuera de él. ¿Qué cambia de un entorno a otro?${sufijoHogar}`;
  }

  // Alerta 2: Desbalance entre componentes (C04, C14, C17 — pág. 21, T13)
  const desbalances = [];
  Object.entries(NOTAS_DESBALANCE_COMPONENTES).forEach(([compKey, cfg]) => {
    const rowA = filas.find((f) => f.id === cfg.compA);
    const rowB = filas.find((f) => f.id === cfg.compB);
    if (!rowA || !rowB) return;

    const valA = tieneSuficientesTercerosGlobal ? rowA.pTerceros : rowA.pLider;
    const valB = tieneSuficientesTercerosGlobal ? rowB.pTerceros : rowB.pLider;

    if (valA !== null && valB !== null) {
      const diff = valA - valB;
      if (Math.abs(diff) >= umbralComponentes - TOLERANCIA) {
        const nota = diff > 0 ? cfg.aMayorQueB : cfg.bMayorQueA;
        rowA.notaDesbalance = nota;
        rowB.notaDesbalance = nota;
        desbalances.push({
          competenciaCodigo: compKey,
          nombre: cfg.nombre,
          valorA: valA,
          valorB: valB,
          nota,
        });
      }
    }
  });

  // 4 Listas "Lo que conviene conversar" (hasta TOP_N filas cada una — pág. 23)
  const listasConversacion = {
    FORTALEZA_VISIBLE: filas
      .filter((f) => f.categoria === 'FORTALEZA_VISIBLE')
      .sort((a, b) => Math.min(b.pLider, b.pTerceros) - Math.min(a.pLider, a.pTerceros))
      .slice(0, topN),
    PUNTO_CIEGO: filas
      .filter((f) => f.categoria === 'PUNTO_CIEGO')
      .sort((a, b) => (b.pLider - b.pTerceros) - (a.pLider - a.pTerceros))
      .slice(0, topN),
    FORTALEZA_OCULTA: filas
      .filter((f) => f.categoria === 'FORTALEZA_OCULTA')
      .sort((a, b) => (b.pTerceros - b.pLider) - (a.pTerceros - a.pLider))
      .slice(0, topN),
    AREA_PRIORITARIA: filas
      .filter((f) => f.categoria === 'AREA_PRIORITARIA')
      .sort((a, b) => Math.max(a.pLider, a.pTerceros) - Math.max(b.pLider, b.pTerceros))
      .slice(0, topN),
  };

  // Ítem B4-11 aparte (autopercepción — T16)
  const itemB411 = items.find((it) => it.id === 'B4-11');
  const rawB411 = sesionLider?.respuestas?.['B4-11'];
  const autopercepcionB411 = itemB411
    ? {
        id: 'B4-11',
        textoLider: itemB411.texto_lider,
        valor: rawB411 === null || rawB411 === undefined ? null : Number(rawB411),
      }
    : null;

  // Comentarios abiertos (CB y AB): solo si hay >= MIN_GRUPO por pregunta, sin grupo y orden aleatorio
  const recogerComentarios = (itemIdsList) => {
    const out = {};
    for (const qId of itemIdsList) {
      const textos = sesiones
        .map((s) => s.abiertas?.[qId])
        .filter(Boolean)
        .map((a) => (typeof a === 'string' ? a : a.texto_moderado || a.texto || '').trim())
        .filter((t) => t.length > 0);

      if (textos.length >= minGrupo) {
        // Mezcla determinista-aleatoria simple para no revelar orden de envío
        const shuffled = [...textos].sort(() => Math.random() - 0.5);
        out[qId] = shuffled;
      } else {
        out[qId] = null; // No se muestra ni revela cuántos hubo
      }
    }
    return out;
  };

  const comentariosCondiciones = recogerComentarios(['CB-1', 'CB-2', 'CB-3', 'CB-4']);
  const comentariosVozEntorno = recogerComentarios(['AB-01', 'AB-02']);

  // Resumen de grupos visibles (sin delatar conteo exacto de grupos < MIN_GRUPO — pág. 24, T11)
  const gruposVisibles = {
    J: mostrarJefeSeparado && conteosBrutos.J >= 1 ? conteosBrutos.J : null,
    P: conteosBrutos.P >= minGrupo ? conteosBrutos.P : null,
    E: conteosBrutos.E >= minGrupo ? conteosBrutos.E : null,
    A: conteosBrutos.A >= minGrupo ? conteosBrutos.A : null,
    F: conteosBrutos.F >= minGrupo ? conteosBrutos.F : null,
    totalTerceros,
  };

  return {
    versionReglas: 'v2.0',
    tieneMatrizBrechas: tieneSuficientesTercerosGlobal,
    gruposVisibles,
    filas,
    listasConversacion,
    desbalances,
    autopercepcionB411,
    comentariosCondiciones,
    comentariosVozEntorno,
    calculadoEn: new Date().toISOString(),
  };
}

/**
 * Calcula el Reporte B2B Agregado y el cambio observado M0 -> M1 (pág. 26-27).
 * - Sin nombres, sin ranking de líderes, sin comentarios abiertos.
 * - Dice "cambio observado", nunca "efecto del programa".
 */
export function aggregateB2BReport(reportesM0 = [], reportesM1 = []) {
  const rowStats = new Map();

  for (const rep of reportesM0) {
    for (const f of rep?.filas || []) {
      if (!rowStats.has(f.id)) {
        rowStats.set(f.id, {
          id: f.id,
          nombre: f.nombre,
          familia: f.familia,
          bloque: f.bloque,
          liderVals: [],
          tercVals: [],
          puntoCiegoCount: 0,
          fortalezaOcultaCount: 0,
          validMatrizCount: 0,
          m1TercVals: [],
        });
      }
      const st = rowStats.get(f.id);
      if (f.pLider !== null && f.pLider !== undefined) st.liderVals.push(Number(f.pLider));
      if (!f.evidenciaInsuficiente && f.pTerceros !== null && f.pTerceros !== undefined) {
        st.tercVals.push(Number(f.pTerceros));
        st.validMatrizCount++;
        if (f.categoria === 'PUNTO_CIEGO') st.puntoCiegoCount++;
        if (f.categoria === 'FORTALEZA_OCULTA') st.fortalezaOcultaCount++;
      }
    }
  }

  for (const rep of reportesM1) {
    for (const f of rep?.filas || []) {
      const st = rowStats.get(f.id);
      if (st && !f.evidenciaInsuficiente && f.pTerceros !== null && f.pTerceros !== undefined) {
        st.m1TercVals.push(Number(f.pTerceros));
      }
    }
  }

  const avg = (arr) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  const filas = Array.from(rowStats.values()).map((st) => {
    const pLiderM0 = avg(st.liderVals);
    const pTercerosM0 = avg(st.tercVals);
    const pTercerosM1 = avg(st.m1TercVals);
    const cambioObservado =
      pTercerosM0 !== null && pTercerosM1 !== null ? pTercerosM1 - pTercerosM0 : null;

    return {
      id: st.id,
      nombre: st.nombre,
      familia: st.familia,
      bloque: st.bloque,
      pLiderM0,
      pTercerosM0,
      pTercerosM1,
      cambioObservado,
      pctPuntoCiego: st.validMatrizCount > 0 ? Math.round((st.puntoCiegoCount / st.validMatrizCount) * 100) : 0,
      pctFortalezaOculta: st.validMatrizCount > 0 ? Math.round((st.fortalezaOcultaCount / st.validMatrizCount) * 100) : 0,
    };
  });

  const conTerceros = filas.filter((f) => f.pTercerosM0 !== null);
  const top5 = [...conTerceros].sort((a, b) => b.pTercerosM0 - a.pTercerosM0).slice(0, 5);
  const bottom5 = [...conTerceros].sort((a, b) => a.pTercerosM0 - b.pTercerosM0).slice(0, 5);

  return { filas, top5, bottom5 };
}
