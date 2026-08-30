/**
 * Orquestador LangGraph StateGraph — coordina los 6 agentes del pipeline de Conan.
 *
 * Flujo:
 *   extractor → validador_fisico → referencias_cruzadas → debate → reconstructor → informe
 *
 * Nodos condicionales:
 *   - debate: solo si hay conflictos físicos con consenso
 *   - reconstructor: solo si video_habilitado === true
 *   - END: alcanzable desde cualquier nodo si control === "DETENIDO"
 */

import { StateGraph, Annotation, END, START } from "@langchain/langgraph";
import type { DetectiveState } from "./state";
import { estadoInicial } from "./state";
import { runExtractor } from "./extractor";
import { runValidadorFisico } from "./validador-fisico";
import { runReferencias } from "./referencias-cruzadas";
import { runDebate } from "./debate";
import { runReconstructor } from "./visualizer";
import { runInforme } from "./informe";

// ── Anotación de estado para LangGraph ───────────────────────────────────────

const DetectiveAnnotation = Annotation.Root({
  expediente: Annotation<string>({ reducer: (_a, b) => b ?? _a, default: () => "" }),
  declaraciones: Annotation<string[]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  afirmaciones: Annotation<DetectiveState["afirmaciones"]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  evaluaciones_fisicas: Annotation<DetectiveState["evaluaciones_fisicas"]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  referencias: Annotation<DetectiveState["referencias"]>({ reducer: (_a, b) => b ?? _a, default: () => null }),
  debates: Annotation<DetectiveState["debates"]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  clips: Annotation<DetectiveState["clips"]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  informe: Annotation<DetectiveState["informe"]>({ reducer: (_a, b) => b ?? _a, default: () => null }),
  mensajes_qa: Annotation<DetectiveState["mensajes_qa"]>({ reducer: (_a, b) => b ?? _a, default: () => [] }),
  monolitico: Annotation<DetectiveState["monolitico"]>({ reducer: (_a, b) => b ?? _a, default: () => null }),
  control: Annotation<DetectiveState["control"]>({ reducer: (_a, b) => b ?? _a, default: () => "CORRIENDO" as const }),
  paso_actual: Annotation<string>({ reducer: (_a, b) => b ?? _a, default: () => "" }),
  video_habilitado: Annotation<boolean>({ reducer: (_a, b) => b ?? _a, default: () => false }),
  error: Annotation<string | null>({ reducer: (_a, b) => b ?? _a, default: () => null }),
});

type GraphState = typeof DetectiveAnnotation.State;

// ── Wrappers de nodo ─────────────────────────────────────────────────────────

async function nodoExtractor(state: GraphState): Promise<Partial<GraphState>> {
  return runExtractor({ ...state, paso_actual: "extractor_afirmaciones" });
}

async function nodoValidador(state: GraphState): Promise<Partial<GraphState>> {
  return runValidadorFisico({ ...state, paso_actual: "validador_fisico" });
}

async function nodoReferencias(state: GraphState): Promise<Partial<GraphState>> {
  return runReferencias({ ...state, paso_actual: "referencias_cruzadas" });
}

async function nodoDebate(state: GraphState): Promise<Partial<GraphState>> {
  return runDebate({ ...state, paso_actual: "debate_conan_vs_fisica" });
}

async function nodoReconstructor(state: GraphState): Promise<Partial<GraphState>> {
  return runReconstructor({ ...state, paso_actual: "reconstructor_escenas" });
}

async function nodoInforme(state: GraphState): Promise<Partial<GraphState>> {
  return runInforme({ ...state, paso_actual: "informe_final_y_qa" });
}

// ── Condiciones de enrutamiento ──────────────────────────────────────────────

function debeTerminar(state: GraphState): string {
  return state.control === "DETENIDO" ? END : "validador_fisico";
}

function trasDatos(state: GraphState): string {
  return state.control === "DETENIDO" ? END : "referencias_cruzadas";
}

function trasReferencias(state: GraphState): string {
  return state.control === "DETENIDO" ? END : "debate";
}

function trasDebate(state: GraphState): string {
  if (state.control === "DETENIDO") return END;
  return state.video_habilitado ? "reconstructor" : "informe";
}

function trasReconstructor(state: GraphState): string {
  return state.control === "DETENIDO" ? END : "informe";
}

// ── Construcción del grafo ────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const workflow = new StateGraph(DetectiveAnnotation) as any;

workflow.addNode("extractor", nodoExtractor);
workflow.addNode("validador_fisico", nodoValidador);
workflow.addNode("referencias_cruzadas", nodoReferencias);
workflow.addNode("debate", nodoDebate);
workflow.addNode("reconstructor", nodoReconstructor);
workflow.addNode("informe", nodoInforme);

workflow.addEdge(START, "extractor");

workflow.addConditionalEdges("extractor", debeTerminar, {
  validador_fisico: "validador_fisico",
  [END]: END,
});

workflow.addConditionalEdges("validador_fisico", trasDatos, {
  referencias_cruzadas: "referencias_cruzadas",
  [END]: END,
});

workflow.addConditionalEdges("referencias_cruzadas", trasReferencias, {
  debate: "debate",
  [END]: END,
});

workflow.addConditionalEdges("debate", trasDebate, {
  reconstructor: "reconstructor",
  informe: "informe",
  [END]: END,
});

workflow.addConditionalEdges("reconstructor", trasReconstructor, {
  informe: "informe",
  [END]: END,
});

workflow.addEdge("informe", END);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const detectiveGraph = (workflow as any).compile() as {
  invoke: (state: DetectiveState) => Promise<DetectiveState>;
};

/** Crea un estado inicial poblado con los datos del caso. */
export function crearEstadoInicial(
  expediente: string,
  declaraciones: string[],
  videoHabilitado = false
): DetectiveState {
  return {
    ...estadoInicial,
    expediente,
    declaraciones,
    video_habilitado: videoHabilitado,
    control: "CORRIENDO",
  };
}
