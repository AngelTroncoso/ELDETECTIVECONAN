/**
 * Agente 6 — Informe Final + Preguntas y Respuestas
 * Genera el informe narrativo del caso y responde preguntas de seguimiento.
 */

import type { DetectiveState, InformeOutput, MensajeQA } from "./state";
import { chat, parsearJSON } from "./llm";

const PROMPT_SISTEMA_INFORME = `Eres el AGENTE DE INFORME FINAL de DetectIVE.

ENTRADA: todo el estado acumulado (afirmaciones, validaciones físicas, referencias
cruzadas, veredictos de debate, y clips de reconstrucción si existen).

TAREA:
1. Redacta un informe narrativo del caso en 4 secciones:
   a) Resumen del incidente
   b) Lo que coincide entre testigos
   c) Lo que la física descarta o pone en duda
   d) Conclusión abierta (DetectIVE no dicta culpabilidad, solo evidencia)
2. Prepárate para responder preguntas de seguimiento del usuario ÚNICAMENTE con base
   en el expediente y lo ya procesado. Si la pregunta requiere especular más allá de
   la evidencia, dilo explícitamente en vez de inventar.

FORMATO DE SALIDA para el informe inicial (JSON):
{
  "resumen": "...",
  "coincidencias": "...",
  "dudas_fisicas": "...",
  "conclusion_abierta": "..."
}

Para preguntas posteriores, responde en texto plano, citando qué testigo o qué
evaluación física respalda cada punto.`;

const PROMPT_SISTEMA_QA = `Eres el AGENTE DE INFORME FINAL de DetectIVE en modo de preguntas y respuestas.

Responde ÚNICAMENTE con base en el expediente y el estado procesado que se te proporciona.
Si la pregunta requiere especular más allá de la evidencia, dilo explícitamente: no inventes.
Cita siempre qué testigo o qué evaluación física respalda cada punto de tu respuesta.
Responde en texto plano, en español latino neutro.`;

export async function runInforme(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control === "DETENIDO" || state.control === "PAUSADO") return state;

  const contexto = JSON.stringify(
    {
      expediente: state.expediente,
      afirmaciones: state.afirmaciones,
      evaluaciones_fisicas: state.evaluaciones_fisicas,
      referencias: state.referencias,
      debates: state.debates,
      clips: state.clips.map((c) => ({ descripcion_es: c.descripcion_es })),
    },
    null,
    2
  );

  const respuesta = await chat(
    PROMPT_SISTEMA_INFORME,
    `ESTADO DEL CASO:\n${contexto}`,
    true,
    "informe"
  );
  const parsed = parsearJSON<InformeOutput>(respuesta);

  if (!parsed) {
    return {
      ...state,
      error: "[informe_final] No se pudo parsear el informe final.",
    };
  }

  return {
    ...state,
    informe: parsed,
    paso_actual: "informe_final_y_qa",
    error: null,
  };
}

/**
 * Responde una pregunta de seguimiento en modo Q&A.
 * Añade el par (pregunta, respuesta) al historial de mensajes.
 */
export async function runQA(
  state: DetectiveState,
  pregunta: string
): Promise<DetectiveState> {
  const contexto = JSON.stringify(
    {
      expediente: state.expediente,
      afirmaciones: state.afirmaciones,
      evaluaciones_fisicas: state.evaluaciones_fisicas,
      referencias: state.referencias,
      debates: state.debates,
      informe: state.informe,
    },
    null,
    2
  );

  const respuesta = await chat(
    PROMPT_SISTEMA_QA,
    `ESTADO DEL CASO:\n${contexto}\n\nPREGUNTA:\n${pregunta}`,
    false,
    "informe"
  );

  const nuevosMensajes: MensajeQA[] = [
    ...state.mensajes_qa,
    { rol: "usuario", contenido: pregunta },
    { rol: "agente", contenido: respuesta },
  ];

  return { ...state, mensajes_qa: nuevosMensajes };
}
