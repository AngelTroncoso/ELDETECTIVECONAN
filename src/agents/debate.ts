/**
 * Agente 4 — Debate: Conan (Detective) vs la Física
 * Solo se activa cuando una afirmación con alto consenso fue marcada IMPROBABLE o INCIERTA.
 */

import type { DetectiveState, DebateOutput, VeredictoFisico } from "./state";
import { chat, parsearJSON } from "./llm";

const PROMPT_SISTEMA = `Vas a simular un debate estructurado de DOS turnos entre dos personajes:

— CONAN (el Detective): confía en el peso del consenso entre testigos, la intuición
  investigativa y el contexto narrativo del caso. Argumenta a favor de lo que la mayoría
  de los testigos coincide en haber visto u oído, incluso si roza los límites físicos.

— LA FÍSICA (el agente validador): confía únicamente en lo demostrable con leyes físicas
  y umbrales perceptuales. Argumenta en contra de cualquier consenso que sea físicamente
  IMPROBABLE, sin importar cuántos testigos lo repitan.

DISPARADOR: este debate solo ocurre cuando una afirmación con alto consenso entre testigos
fue marcada como "IMPROBABLE" o "INCIERTA" por la Física.

FORMATO DEL DEBATE:
1. Turno de Conan: expone por qué el consenso de testigos merece peso (máx. 120 palabras).
2. Turno de la Física: refuta o matiza con el argumento físico concreto (máx. 120 palabras).
3. Turno de Conan: responde o cede terreno (máx. 80 palabras).
4. VEREDICTO CONJUNTO: una conclusión de una sola frase que el sistema usará en el
   informe final, indicando si el hecho se considera:
   "CONFIRMADO", "PLAUSIBLE CON RESERVAS", o "DESCARTADO POR IMPOSIBILIDAD FÍSICA".

FORMATO DE SALIDA (JSON):
{
  "hecho_en_disputa": "...",
  "turno_conan_1": "...",
  "turno_fisica": "...",
  "turno_conan_2": "...",
  "veredicto": "CONFIRMADO | PLAUSIBLE CON RESERVAS | DESCARTADO POR IMPOSIBILIDAD FÍSICA"
}

Ambos personajes deben sonar humanos y con personalidad propia, pero nunca deben
inventar hechos que no estén en el expediente.`;

/** Umbral: cuántos testigos deben compartir una afirmación para disparar el debate. */
const UMBRAL_CONSENSO = 2;

/**
 * Identifica hechos con consenso alto que la Física marcó como IMPROBABLE o INCIERTA.
 * Devuelve una lista de textos de afirmaciones que deben debatirse.
 */
function encontrarConflictos(state: DetectiveState): string[] {
  const veredictosProblemáticos = new Set<string>(
    state.evaluaciones_fisicas
      .filter(
        (e): e is typeof e & { veredicto: VeredictoFisico } =>
          e.veredicto === "IMPROBABLE" || e.veredicto === "INCIERTA"
      )
      .map((e) => e.id_afirmacion)
  );

  // Contar cuántos testigos mencionan afirmaciones con IDs problemáticos
  const frecuencia = new Map<string, { count: number; texto: string }>();
  for (const testigo of state.afirmaciones) {
    for (const afirmacion of testigo.afirmaciones) {
      if (veredictosProblemáticos.has(afirmacion.id)) {
        // Normalizar texto para agrupar afirmaciones similares
        const key = afirmacion.texto.toLowerCase().slice(0, 80);
        const actual = frecuencia.get(key) ?? { count: 0, texto: afirmacion.texto };
        frecuencia.set(key, { count: actual.count + 1, texto: afirmacion.texto });
      }
    }
  }

  return Array.from(frecuencia.values())
    .filter((v) => v.count >= UMBRAL_CONSENSO)
    .map((v) => v.texto);
}

export async function runDebate(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control !== "CORRIENDO") return state;

  const conflictos = encontrarConflictos(state);
  if (conflictos.length === 0) {
    // No hay conflictos: saltar el debate silenciosamente
    return { ...state, debates: [], paso_actual: "debate_conan_vs_fisica" };
  }

  const debates: DebateOutput[] = [];

  for (const hecho of conflictos) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((state as any).control === "DETENIDO") break;

    const contexto = JSON.stringify(
      {
        expediente: state.expediente,
        hecho_en_disputa: hecho,
        afirmaciones: state.afirmaciones,
        evaluaciones_fisicas: state.evaluaciones_fisicas,
      },
      null,
      2
    );

    const respuesta = await chat(
      PROMPT_SISTEMA,
      `CONTEXTO DEL CASO:\n${contexto}`,
      true,
      "debate"
    );
    const parsed = parsearJSON<DebateOutput>(respuesta);

    if (parsed) {
      debates.push(parsed);
    } else {
      return {
        ...state,
        error: `[debate] No se pudo parsear el debate para: "${hecho.slice(0, 60)}..."`,
      };
    }
  }

  return {
    ...state,
    debates,
    paso_actual: "debate_conan_vs_fisica",
    error: null,
  };
}
