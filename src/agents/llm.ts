/**
 * Cliente LLM compartido para todos los agentes.
 *
 * Proveedor por defecto: Qwen Cloud (API compatible con OpenAI).
 * Proveedor alternativo: NVIDIA NIM (API compatible con OpenAI).
 *
 * Selección mediante la variable de entorno LLM_PROVIDER=qwen|nvidia.
 * Si LLM_PROVIDER no está definido, se usa Qwen (comportamiento original).
 */

import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

// ── Configuración Qwen Cloud ──────────────────────────────────────────────────
const QWEN_API_KEY = process.env.QWEN_API_KEY ?? "";
const QWEN_MODEL = process.env.QWEN_MODEL ?? "qwen-plus";
const QWEN_BASE_URL =
  process.env.QWEN_BASE_URL ??
  "https://dashscope.aliyuncs.com/compatible-mode/v1";

// ── Configuración NVIDIA NIM ──────────────────────────────────────────────────
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY ?? "";
const NVIDIA_BASE_URL =
  process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1";

/**
 * Mapa de modelos NVIDIA NIM por agente.
 * Permite asignar el modelo más adecuado a cada tarea del pipeline.
 */
const MODELOS_NVIDIA: Record<string, string> = {
  extractor: "qwen/qwen3-32b",
  validadorFisico: "deepseek-ai/deepseek-r1",
  referenciasCruzadas: "qwen/qwen3-32b",
  debate: "meta/llama-3.3-70b-instruct",
  reconstructor: "qwen/qwen3-32b",
  informe: "qwen/qwen3-32b",
  monolitico: "meta/llama-3.3-70b-instruct",
};

/** Modelo NVIDIA de respaldo cuando el agente no está en el mapa. */
const NVIDIA_MODEL_DEFAULT = "qwen/qwen3-32b";

export type NombreAgente = keyof typeof MODELOS_NVIDIA;

/**
 * Devuelve un cliente ChatOpenAI apuntando al proveedor activo.
 *
 * @param agente  Nombre del agente que solicita el cliente.
 *                Solo se usa cuando LLM_PROVIDER=nvidia para seleccionar
 *                el modelo óptimo; con Qwen se ignora.
 */
export function getLLM(agente?: NombreAgente | string): ChatOpenAI {
  const proveedor = process.env.LLM_PROVIDER ?? "qwen";

  if (proveedor === "nvidia") {
    const modelo =
      (agente ? MODELOS_NVIDIA[agente] : undefined) ?? NVIDIA_MODEL_DEFAULT;
    return new ChatOpenAI({
      apiKey: NVIDIA_API_KEY,
      model: modelo,
      configuration: { baseURL: NVIDIA_BASE_URL },
      temperature: 0.3,
      maxRetries: 3,
    });
  }

  // Default: Qwen Cloud
  return new ChatOpenAI({
    apiKey: QWEN_API_KEY,
    model: QWEN_MODEL,
    configuration: { baseURL: QWEN_BASE_URL },
    temperature: 0.3,
    maxRetries: 3,
  });
}

/**
 * Llama al LLM con un prompt de sistema y uno de usuario.
 *
 * @param system   Prompt del sistema (rol del agente).
 * @param user     Contenido del turno del usuario.
 * @param jsonMode Si es true, extrae el JSON de la respuesta.
 * @param agente   Nombre del agente (usado para seleccionar modelo en NVIDIA NIM).
 */
export async function chat(
  system: string,
  user: string,
  jsonMode = true,
  agente?: NombreAgente | string
): Promise<string> {
  const cliente = getLLM(agente);
  const messages = [new SystemMessage(system), new HumanMessage(user)];

  const respuesta = await cliente.invoke(messages);
  const contenido =
    typeof respuesta.content === "string"
      ? respuesta.content
      : JSON.stringify(respuesta.content);

  if (!jsonMode) return contenido;

  // Extraer bloque JSON (tolerante a markdown code fences)
  const match =
    contenido.match(/```(?:json)?\s*([\s\S]*?)```/) ??
    contenido.match(/(\{[\s\S]*\})/);
  return match ? match[1].trim() : contenido.trim();
}

/**
 * Parsea JSON de forma segura; devuelve null si falla.
 */
export function parsearJSON<T>(texto: string): T | null {
  try {
    return JSON.parse(texto) as T;
  } catch {
    return null;
  }
}
