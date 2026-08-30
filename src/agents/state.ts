/**
 * Tipos compartidos del estado de LangGraph para Conan: El Detective.
 */

export type ControlState = "CORRIENDO" | "PAUSADO" | "DETENIDO";

export type CanalSensorial =
  | "VISUAL"
  | "AUDITIVO"
  | "TÁCTIL"
  | "OLFATIVO"
  | "TEMPORAL"
  | "INFERENCIA";

export type VeredictoFisico = "POSIBLE" | "INCIERTA" | "IMPROBABLE";

export type VeredictoDebate =
  | "CONFIRMADO"
  | "PLAUSIBLE CON RESERVAS"
  | "DESCARTADO POR IMPOSIBILIDAD FÍSICA";

export interface Afirmacion {
  id: string;
  texto: string;
  canal: CanalSensorial;
  condiciones: string | null;
}

export interface TestigoAfirmaciones {
  testigo: string;
  afirmaciones: Afirmacion[];
}

export interface EvaluacionFisica {
  id_afirmacion: string;
  veredicto: VeredictoFisico;
  justificacion: string;
}

export interface Acuerdo {
  hecho: string;
  testigos: string[];
}

export interface Contradiccion {
  hecho: string;
  version_a: Record<string, unknown>;
  version_b: Record<string, unknown>;
  posible_causa: string;
}

export interface DetalleUnico {
  hecho: string;
  testigo: string;
}

export interface ReferenciasOutput {
  acuerdos: Acuerdo[];
  contradicciones: Contradiccion[];
  detalles_unicos: DetalleUnico[];
}

export interface DebateOutput {
  hecho_en_disputa: string;
  turno_conan_1: string;
  turno_fisica: string;
  turno_conan_2: string;
  veredicto: VeredictoDebate;
}

export interface ClipVideo {
  prompt_video: string;
  descripcion_es: string;
  video_url?: string;
}

export interface InformeOutput {
  resumen: string;
  coincidencias: string;
  dudas_fisicas: string;
  conclusion_abierta: string;
}

export interface MensajeQA {
  rol: "usuario" | "agente";
  contenido: string;
}

export interface MonoliticoOutput {
  analisis: string;
  timestamp: number;
}

export interface DetectiveState {
  expediente: string;
  declaraciones: string[];
  afirmaciones: TestigoAfirmaciones[];
  evaluaciones_fisicas: EvaluacionFisica[];
  referencias: ReferenciasOutput | null;
  debates: DebateOutput[];
  clips: ClipVideo[];
  informe: InformeOutput | null;
  mensajes_qa: MensajeQA[];
  monolitico: MonoliticoOutput | null;
  control: ControlState;
  paso_actual: string;
  video_habilitado: boolean;
  error: string | null;
}

export const estadoInicial: DetectiveState = {
  expediente: "",
  declaraciones: [],
  afirmaciones: [],
  evaluaciones_fisicas: [],
  referencias: null,
  debates: [],
  clips: [],
  informe: null,
  mensajes_qa: [],
  monolitico: null,
  control: "CORRIENDO",
  paso_actual: "",
  video_habilitado: false,
  error: null,
};
