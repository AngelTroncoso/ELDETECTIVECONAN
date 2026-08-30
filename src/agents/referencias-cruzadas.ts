/**
 * Agente 3 — Referencias Cruzadas
 * Encuentra acuerdos, contradicciones y detalles únicos entre testigos.
 */

import type { DetectiveState, ReferenciasOutput } from "./state";
import { chat, parsearJSON } from "./llm";

const PROMPT_SISTEMA = `Eres el AGENTE DE REFERENCIAS CRUZADAS de DetectIVE.

ENTRADA: las afirmaciones atómicas de TODOS los testigos, ya evaluadas físicamente.

TAREA:
1. Identifica ACUERDOS: afirmaciones de distintos testigos que describen el mismo hecho.
2. Identifica CONTRADICCIONES: afirmaciones incompatibles entre testigos sobre el mismo hecho.
3. Identifica DETALLES ÚNICOS: observaciones que solo un testigo reportó (ni confirmadas
   ni refutadas por otros).
4. Para cada contradicción, indica si el desacuerdo se explica por diferencias en
   condiciones de observación (ángulo, distancia, momento).

FORMATO DE SALIDA (JSON):
{
  "acuerdos": [ { "hecho": "...", "testigos": ["T1","T2"] } ],
  "contradicciones": [ { "hecho": "...", "version_a": {...}, "version_b": {...}, "posible_causa": "..." } ],
  "detalles_unicos": [ { "hecho": "...", "testigo": "T3" } ]
}`;

export async function runReferencias(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control === "DETENIDO" || state.control === "PAUSADO") return state;

  const entrada = JSON.stringify(
    {
      afirmaciones: state.afirmaciones,
      evaluaciones_fisicas: state.evaluaciones_fisicas,
    },
    null,
    2
  );

  const respuesta = await chat(PROMPT_SISTEMA, `DATOS:\n${entrada}`, true, "referenciasCruzadas");
  const parsed = parsearJSON<ReferenciasOutput>(respuesta);

  if (!parsed) {
    return {
      ...state,
      error: "[referencias_cruzadas] No se pudo parsear el análisis de referencias.",
    };
  }

  return {
    ...state,
    referencias: parsed,
    paso_actual: "referencias_cruzadas",
    error: null,
  };
}
