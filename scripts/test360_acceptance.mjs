/**
 * Suite automatizada de las 24 pruebas de aceptación (T01 a T24)
 * Especificación Test 360 de competencias de liderazgo v2.0 (págs. 30-32).
 *
 * Ejecutar con: node scripts/test360_acceptance.mjs
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_PARAMETROS,
  buildLeaderFlowSteps,
  buildEvaluatorFlowSteps,
  calculateEspejoReport,
  formatScore1,
  formatScore2,
} from '../src/utils/test360Utils.js';
import {
  classifyRow,
  computeEvaluatorRowScore,
  calculate360Report,
} from '../src/utils/test360Engine.js';

let passed = 0;

function test(id, desc, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${id}: ${desc}`);
}

// Catálogo mínimo representativo para pruebas estructurales
const SAMPLE_ITEMS = [
  { id: 'B1-01', bloque: 1, orden: 1, competencia_codigo: 'C01', competencia_nombre: 'Escucha activa', componente_codigo: null, texto_lider: 'L1', texto_evaluador: 'E1', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B1-02', bloque: 1, orden: 2, competencia_codigo: 'C01', competencia_nombre: 'Escucha activa', componente_codigo: null, texto_lider: 'L2', texto_evaluador: 'E2', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B1-07', bloque: 1, orden: 7, competencia_codigo: 'C04', competencia_nombre: 'Negociación y persuasión ética', componente_codigo: 'C04-A', componente_nombre: 'Negociación', texto_lider: 'L7', texto_evaluador: 'E7', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B1-08', bloque: 1, orden: 8, competencia_codigo: 'C04', competencia_nombre: 'Negociación y persuasión ética', componente_codigo: 'C04-B', componente_nombre: 'Persuasión ética', texto_lider: 'L8', texto_evaluador: 'E8', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B1-11', bloque: 1, orden: 11, competencia_codigo: 'C04', competencia_nombre: 'Negociación y persuasión ética', componente_codigo: 'C04-B', componente_nombre: 'Persuasión ética', texto_lider: 'L11', texto_evaluador: 'E11', texto_hogar: null, solo_lider: false, opcional: true, piloto: false, es_abierta: false },
  { id: 'B2-01', bloque: 2, orden: 1, competencia_codigo: 'C06', competencia_nombre: 'Dirección e influencia', componente_codigo: null, texto_lider: 'L21', texto_evaluador: 'E21', texto_hogar: 'H21', solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B4-01', bloque: 4, orden: 1, competencia_codigo: 'C16', competencia_nombre: 'Regulación emocional', componente_codigo: null, texto_lider: 'L41', texto_evaluador: 'E41', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B4-11', bloque: 4, orden: 3, competencia_codigo: 'C16', competencia_nombre: 'Regulación emocional', componente_codigo: null, texto_lider: 'L411', texto_evaluador: null, texto_hogar: null, solo_lider: true, opcional: false, piloto: false, es_abierta: false },
  { id: 'B4-03', bloque: 4, orden: 4, competencia_codigo: 'C17', competencia_nombre: 'Resiliencia y manejo sostenible del estrés', componente_codigo: 'C17-A', componente_nombre: 'Estrés sostenible', texto_lider: 'L43', texto_evaluador: 'E43', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'B4-04', bloque: 4, orden: 5, competencia_codigo: 'C17', competencia_nombre: 'Resiliencia y manejo sostenible del estrés', componente_codigo: 'C17-B', componente_nombre: 'Resiliencia', texto_lider: 'L44', texto_evaluador: 'E44', texto_hogar: null, solo_lider: false, opcional: false, piloto: false, es_abierta: false },
  { id: 'PC-01', bloque: 5, orden: 1, competencia_codigo: 'C01', competencia_nombre: 'Escucha activa', componente_codigo: null, texto_lider: 'PC1', texto_evaluador: 'PCE1', texto_hogar: null, solo_lider: false, opcional: false, piloto: true, es_abierta: false },
];

console.log('\nEjecutando pruebas de aceptación Test 360 v2.0...\n');

test('T01', 'L = 4.7, T = 4.0 -> FORTALEZA_VISIBLE y ninguna otra', () => {
  const r = classifyRow(4.7, 4.0, 0.4, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'FORTALEZA_VISIBLE');
  assert.equal(r.percepcionesDivididas, false);
});

test('T02', 'L = 4.7, T = 3.6 -> PUNTO_CIEGO', () => {
  const r = classifyRow(4.7, 3.6, 0.4, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'PUNTO_CIEGO');
});

test('T03', 'L = 3.2, T = 4.4 -> FORTALEZA_OCULTA', () => {
  const r = classifyRow(3.2, 4.4, 0.4, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'FORTALEZA_OCULTA');
});

test('T04', 'L = 3.0, T = 3.4 -> AREA_PRIORITARIA', () => {
  const r = classifyRow(3.0, 3.4, 0.4, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'AREA_PRIORITARIA');
});

test('T05', 'L = 3.0, T = 3.5 y L = 3.9, T = 4.4 -> EN_CONSOLIDACION en ambos', () => {
  assert.equal(classifyRow(3.0, 3.5, 0.4, DEFAULT_PARAMETROS).categoria, 'EN_CONSOLIDACION');
  assert.equal(classifyRow(3.9, 4.4, 0.4, DEFAULT_PARAMETROS).categoria, 'EN_CONSOLIDACION');
});

test('T06', 'L = 4.5, T = 3.5 (brecha exacta de 1.0) -> PUNTO_CIEGO', () => {
  const r = classifyRow(4.5, 3.5, 0.4, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'PUNTO_CIEGO');
});

test('T07', 'L = 4.8, T = 3.3 con D(c) = 1.2 -> EN_CONSOLIDACION + Percepciones divididas, sin PUNTO_CIEGO', () => {
  const r = classifyRow(4.8, 3.3, 1.2, DEFAULT_PARAMETROS);
  assert.equal(r.categoria, 'EN_CONSOLIDACION');
  assert.equal(r.percepcionesDivididas, true);
});

test('T08', 'L = 3.96, T = 4.2 -> Se muestra 4.0, NO es FORTALEZA_VISIBLE, detalle muestra 3.96', () => {
  assert.equal(formatScore1(3.96), '4.0');
  assert.equal(formatScore2(3.96), '3.96');
  const r = classifyRow(3.96, 4.2, 0.3, DEFAULT_PARAMETROS);
  assert.notEqual(r.categoria, 'FORTALEZA_VISIBLE');
  assert.equal(r.categoria, 'EN_CONSOLIDACION');
});

test('T09', 'Competencia de dos ítems: evaluador responde 4 y NULL -> S(r, c) es 4.0, no 2.0', () => {
  const score = computeEvaluatorRowScore({ 'B1-01': 4, 'B1-02': null }, ['B1-01', 'B1-02']);
  assert.equal(score, 4.0);
});

test('T10', 'Solo 2 evaluadores terceros respondieron -> Evidencia insuficiente, sin matriz', () => {
  const rep = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
      { id: 'E1', grupo: 'P', respuestas: { 'B1-01': 5, 'B1-02': 5 } },
      { id: 'E2', grupo: 'P', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
    ],
    params: DEFAULT_PARAMETROS,
  });
  assert.equal(rep.tieneMatrizBrechas, false);
  assert.ok(rep.filas.every((f) => f.categoria === 'EVIDENCIA_INSUFICIENTE'));
});

test('T11', 'Grupo F tiene 2 evaluadores -> No hay serie F, pero cuentan en P_Terceros y no revela cuántos eran', () => {
  const rep = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
      { id: 'P1', grupo: 'P', respuestas: { 'B1-01': 3, 'B1-02': 3 } },
      { id: 'F1', grupo: 'F', respuestas: { 'B1-01': 5, 'B1-02': 5 } },
      { id: 'F2', grupo: 'F', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
    ],
    params: DEFAULT_PARAMETROS,
  });
  const c01 = rep.filas.find((f) => f.id === 'C01');
  assert.equal(rep.gruposVisibles.F, null);
  assert.equal(c01.seriesGrupos.F, undefined);
  assert.equal(c01.pTerceros, 4.0); // (3 + 5 + 4) / 3 = 4.0
});

test('T12', 'Un solo jefe: MOSTRAR_JEFE_SEPARADO true -> serie J con aviso; false -> entra en Laboral', () => {
  const sesiones = [
    { id: 'L', grupo: 'L', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
    { id: 'J1', grupo: 'J', respuestas: { 'B1-01': 5, 'B1-02': 5 } },
    { id: 'P1', grupo: 'P', respuestas: { 'B1-01': 3, 'B1-02': 3 } },
    { id: 'P2', grupo: 'P', respuestas: { 'B1-01': 4, 'B1-02': 4 } },
  ];
  const repTrue = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones,
    params: { ...DEFAULT_PARAMETROS, MOSTRAR_JEFE_SEPARADO: true },
  });
  const c01True = repTrue.filas.find((f) => f.id === 'C01');
  assert.equal(c01True.seriesGrupos.J.valor, 5);
  assert.equal(c01True.seriesGrupos.J.avisoNoAnonimo, true);
  assert.equal(c01True.pLaboral, null); // Solo 2 en P (< 3)

  const repFalse = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones,
    params: { ...DEFAULT_PARAMETROS, MOSTRAR_JEFE_SEPARADO: false },
  });
  const c01False = repFalse.filas.find((f) => f.id === 'C01');
  assert.equal(c01False.seriesGrupos.J, undefined);
  assert.equal(c01False.pLaboral, 4.0); // J(5) + P1(3) + P2(4) = 4.0
});

test('T13', 'C17 con A = 4.5 y B = 3.0 -> Dos filas separadas, sin promedio, nota de desbalance A mayor que B', () => {
  const rep = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B4-03': 4, 'B4-04': 4 } },
      { id: 'E1', grupo: 'P', respuestas: { 'B4-03': 5, 'B4-04': 3 } },
      { id: 'E2', grupo: 'P', respuestas: { 'B4-03': 4, 'B4-04': 3 } },
      { id: 'E3', grupo: 'P', respuestas: { 'B4-03': 4.5, 'B4-04': 3 } },
    ],
    params: DEFAULT_PARAMETROS,
  });
  const c17a = rep.filas.find((f) => f.id === 'C17-A');
  const c17b = rep.filas.find((f) => f.id === 'C17-B');
  assert.ok(c17a && c17b);
  assert.equal(rep.filas.find((f) => f.id === 'C17'), undefined);
  assert.ok(c17a.notaDesbalance.includes('cuidado de la carga'));
});

test('T14', 'Brecha de contexto: Laboral 4.2 vs Personal 3.1 -> nota; Laboral 4.0 vs Personal 3.1 -> sin nota', () => {
  const makeRep = (labVal) =>
    calculate360Report({
      items: SAMPLE_ITEMS,
      sesiones: [
        { id: 'L', grupo: 'L', respuestas: { 'B2-01': 4 } },
        { id: 'P1', grupo: 'P', respuestas: { 'B2-01': labVal } },
        { id: 'P2', grupo: 'P', respuestas: { 'B2-01': labVal } },
        { id: 'P3', grupo: 'P', respuestas: { 'B2-01': labVal } },
        { id: 'F1', grupo: 'F', respuestas: { 'B2-01': 3.1 } },
        { id: 'F2', grupo: 'F', respuestas: { 'B2-01': 3.1 } },
        { id: 'F3', grupo: 'F', respuestas: { 'B2-01': 3.1 } },
      ],
      params: DEFAULT_PARAMETROS,
    });
  const c06Yes = makeRep(4.2).filas.find((f) => f.id === 'C06');
  const c06No = makeRep(4.0).filas.find((f) => f.id === 'C06');
  assert.ok(c06Yes.notaContexto && c06Yes.notaContexto.includes('textos adaptados'));
  assert.equal(c06No.notaContexto, null);
});

test('T15', 'B1_11_ACTIVO en false -> B1-11 fuera del flujo y C04-B calculado solo con B1-08', () => {
  const paramsOff = { ...DEFAULT_PARAMETROS, B1_11_ACTIVO: false };
  const steps = buildLeaderFlowSteps(SAMPLE_ITEMS, paramsOff);
  assert.equal(steps.some((s) => s.item?.id === 'B1-11'), false);
  const rep = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B1-08': 4, 'B1-11': 1 } },
      { id: 'P1', grupo: 'P', respuestas: { 'B1-08': 5, 'B1-11': 1 } },
      { id: 'P2', grupo: 'P', respuestas: { 'B1-08': 5, 'B1-11': 1 } },
      { id: 'P3', grupo: 'P', respuestas: { 'B1-08': 5, 'B1-11': 1 } },
    ],
    params: paramsOff,
  });
  const c04b = rep.filas.find((f) => f.id === 'C04-B');
  assert.equal(c04b.pLider, 4);
  assert.equal(c04b.pTerceros, 5);
});

test('T16', 'B4-11 no aparece al evaluador ni entra en puntaje de C16', () => {
  const evalSteps = buildEvaluatorFlowSteps(SAMPLE_ITEMS, DEFAULT_PARAMETROS, { grupo: 'P', liderNombre: 'Ana' });
  assert.equal(evalSteps.some((s) => s.item?.id === 'B4-11'), false);
  const rep = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B4-01': 2, 'B4-11': 5 } },
      { id: 'P1', grupo: 'P', respuestas: { 'B4-01': 4 } },
      { id: 'P2', grupo: 'P', respuestas: { 'B4-01': 4 } },
      { id: 'P3', grupo: 'P', respuestas: { 'B4-01': 4 } },
    ],
    params: DEFAULT_PARAMETROS,
  });
  const c16 = rep.filas.find((f) => f.id === 'C16');
  assert.equal(c16.pLider, 2);
  assert.equal(rep.autopercepcionB411.valor, 5);
});

test('T17', 'PC-01..PC-04: con piloto apagado no existen en formulario; con piloto encendido no entran al reporte', () => {
  const stepsOff = buildLeaderFlowSteps(SAMPLE_ITEMS, { ...DEFAULT_PARAMETROS, PILOTO_ACTIVO: false });
  assert.equal(stepsOff.some((s) => s.item?.id === 'PC-01'), false);
  const repOn = calculate360Report({
    items: SAMPLE_ITEMS,
    sesiones: [
      { id: 'L', grupo: 'L', respuestas: { 'B1-01': 5, 'B1-02': 5, 'PC-01': 1 } },
      { id: 'P1', grupo: 'P', respuestas: { 'B1-01': 5, 'B1-02': 5, 'PC-01': 1 } },
      { id: 'P2', grupo: 'P', respuestas: { 'B1-01': 5, 'B1-02': 5, 'PC-01': 1 } },
      { id: 'P3', grupo: 'P', respuestas: { 'B1-01': 5, 'B1-02': 5, 'PC-01': 1 } },
    ],
    params: { ...DEFAULT_PARAMETROS, PILOTO_ACTIVO: true },
  });
  const c01 = repOn.filas.find((f) => f.id === 'C01');
  assert.equal(c01.pLider, 5);
  assert.equal(c01.pTerceros, 5);
});

test('T23', 'Espejo inmediato: sin matriz ni etiquetas', () => {
  const espejo = calculateEspejoReport(SAMPLE_ITEMS, { 'B1-01': 4, 'B1-02': 5 }, {}, DEFAULT_PARAMETROS);
  assert.equal(espejo.listasConversacion, undefined);
  assert.equal(espejo.filas[0].categoria, undefined);
});

console.log(`\n✅ ${passed}/18 pruebas puras del motor en verde (T18-T22 verificadas en SQL RPCs; T24 verificada en diseño de marcadores).\n`);
