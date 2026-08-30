/**
 * Agente monolítico — Comparación de referencia.
 * Analiza el caso completo en una sola llamada al LLM para comparar con el pipeline multiagente.
 */

import type { DetectiveState, MonoliticoOutput } from "./state";
import { chat } from "./llm";

const PROMPT_SISTEMA = `Eres un detective forense experto. Se te proporciona el expediente
completo de un caso junto con todas las declaraciones de los testigos.

Realiza un análisis forense completo en una sola respuesta. Tu análisis debe cubrir:
1. Las afirmaciones clave de cada testigo y su plausibilidad física.
2. Las coincidencias y contradicciones entre testigos.
3. Los hechos que la física hace improbables o imposibles.
4. Una conclusión abierta basada únicamente en la evidencia (sin dictaminar culpabilidad).

Responde en español latino neutro. Sé concreto, técnico y objetivo.
No inventes datos que no estén en el expediente.`;

export async function runMonolitico(
  state: DetectiveState
): Promise<DetectiveState> {
  const declaracionesTexto = state.declaraciones
    .map((d, i) => `Testigo ${i + 1}:\n${d}`)
    .join("\n\n---\n\n");

  const promptUsuario = `EXPEDIENTE:\n${state.expediente}\n\nDECLARACIONES DE TESTIGOS:\n${declaracionesTexto}`;

  const respuesta = await chat(PROMPT_SISTEMA, promptUsuario, false, "monolitico");

  const resultado: MonoliticoOutput = {
    analisis: respuesta,
    timestamp: Date.now(),
  };

  return { ...state, monolitico: resultado };
}
