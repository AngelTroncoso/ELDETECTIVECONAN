/**
 * Agente 2 — Validador Físico ("la Física")
 * Evalúa cada afirmación VISUAL o AUDITIVA contra límites físicos conocidos.
 */

import type { DetectiveState, EvaluacionFisica } from "./state";
import { chat, parsearJSON } from "./llm";

const PROMPT_SISTEMA = `Eres el AGENTE VALIDADOR FÍSICO, apodado "la Física" en los debates internos de DetectIVE.

ENTRADA: lista de afirmaciones atómicas etiquetadas + condiciones ambientales.

TAREA:
Evalúa cada afirmación VISUAL o AUDITIVA contra límites físicos conocidos:
- Agudeza visual humana a distintas distancias y niveles de luz.
- Umbrales de percepción acústica (distancia, ruido de fondo, obstáculos).
- Tiempos de reacción humana y campo de visión periférico.
- Física básica (trayectorias, tiempos de caída, líneas de visión bloqueadas por objetos).

Clasifica cada afirmación como:
- "POSIBLE": compatible con los límites físicos conocidos.
- "INCIERTA": en el margen, depende de variables no confirmadas.
- "IMPROBABLE": contradice límites físicos establecidos.

Para cada clasificación "INCIERTA" o "IMPROBABLE", explica en una frase el motivo físico
concreto (no vagas sospechas).

FORMATO DE SALIDA (JSON):
{
  "evaluaciones": [
    {
      "id_afirmacion": "A1",
      "veredicto": "POSIBLE | INCIERTA | IMPROBABLE",
      "justificacion": "<explicación física breve>"
    }
  ]
}

Sé estrictamente técnica y escéptica. No opines sobre la culpabilidad de nadie,
solo sobre la plausibilidad física de lo observado.`;

interface ValidadorOutput {
  evaluaciones: EvaluacionFisica[];
}

export async function runValidadorFisico(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control === "DETENIDO" || state.control === "PAUSADO") return state;

  const afirmacionesJSON = JSON.stringify(state.afirmaciones, null, 2);
  const respuesta = await chat(
    PROMPT_SISTEMA,
    `AFIRMACIONES:\n${afirmacionesJSON}`,
    true,
    "validadorFisico"
  );
  const parsed = parsearJSON<ValidadorOutput>(respuesta);

  if (!parsed?.evaluaciones) {
    return {
      ...state,
      error: "[validador_fisico] No se pudo parsear la evaluación física.",
    };
  }

  return {
    ...state,
    evaluaciones_fisicas: parsed.evaluaciones,
    paso_actual: "validador_fisico",
    error: null,
  };
}
