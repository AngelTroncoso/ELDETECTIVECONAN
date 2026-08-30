/**
 * Agente 1 — Extractor de Afirmaciones
 * Descompone cada declaración de testigo en afirmaciones atómicas etiquetadas.
 */

import type { DetectiveState, TestigoAfirmaciones } from "./state";
import { chat, parsearJSON } from "./llm";

const PROMPT_SISTEMA = `Eres el AGENTE EXTRACTOR DE AFIRMACIONES de DetectIVE.

ENTRADA: el expediente del caso + una declaración de testigo (texto libre).

TAREA:
1. Descompón la declaración en afirmaciones atómicas (una idea verificable por afirmación).
2. Etiqueta cada afirmación con su canal sensorial: [VISUAL], [AUDITIVO], [TÁCTIL],
   [OLFATIVO], [TEMPORAL], [INFERENCIA] (si el testigo está especulando, no observando).
3. Registra la distancia, iluminación y condiciones ambientales mencionadas o implícitas.
4. No corrijas, resumas ni interpretes el contenido: solo fragmenta y etiqueta.

FORMATO DE SALIDA (JSON):
{
  "testigo": "<nombre o identificador>",
  "afirmaciones": [
    {
      "id": "A1",
      "texto": "<afirmación atómica textual>",
      "canal": "VISUAL | AUDITIVO | TÁCTIL | OLFATIVO | TEMPORAL | INFERENCIA",
      "condiciones": "<distancia/luz/ruido si se mencionan, o null>"
    }
  ]
}

No agregues comentarios fuera del JSON.`;

export async function runExtractor(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control === "DETENIDO" || state.control === "PAUSADO") return state;

  const nuevasAfirmaciones: TestigoAfirmaciones[] = [];

  for (const declaracion of state.declaraciones) {
    const promptUsuario = `EXPEDIENTE:\n${state.expediente}\n\nDECLARACIÓN:\n${declaracion}`;
    const respuesta = await chat(PROMPT_SISTEMA, promptUsuario, true, "extractor");
    const parsed = parsearJSON<TestigoAfirmaciones>(respuesta);

    if (parsed) {
      nuevasAfirmaciones.push(parsed);
    } else {
      return {
        ...state,
        error: `[extractor] No se pudo parsear la respuesta para: "${declaracion.slice(0, 60)}..."`,
      };
    }
  }

  return {
    ...state,
    afirmaciones: nuevasAfirmaciones,
    paso_actual: "extractor_afirmaciones",
    error: null,
  };
}
