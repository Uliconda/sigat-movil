import type { NavigatorScreenParams } from "@react-navigation/native";

export type Rol = "usuario" | "admin" | "superadmin";

export interface Perfil {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  must_change_password: boolean;
}

export interface EquipoData {
  nombre?: string;
  marca?: string;
  no_serie?: string;
  descripcion?: string;
  categoria?: string;
  subcategoria?: string;
  subSubcategoria?: string;
  edificio?: string | null;
  espacio?: string | null;
  area?: string | null;
  estado?: string;
  condicion_fisica?: string;
  usuarioActual?: string;
  alumno_nombre?: string;
  alumno_matricula?: string;
  poseedor_actual?: string;
  personal_id?: string | null;
  fecha_prestamo?: string;
  fecha_registro?: string;
  fecha_ingreso?: string;
  personal_registro?: string;
  id_qr?: string;
  isTemplate?: boolean;
  [campo: string]: unknown;
}

export interface Equipo extends EquipoData {
  id: string;
}

export interface EquipoRow {
  id: string;
  data: EquipoData;
}

export interface Carpeta {
  id: string;
  parent_id: string | null;
  nombre: string;
  nivel: 1 | 2 | 3;
}

export interface Edificio {
  id: string;
  nombre: string;
}

export interface Espacio {
  id: string;
  edificio_id: string;
  nombre: string;
}

export interface Area {
  id: string;
  espacio_id: string;
  nombre: string;
}

export interface Ubicaciones {
  edificios: Edificio[];
  espacios: Espacio[];
  areas: Area[];
}

export type CategoryTree = Record<string, Record<string, string[]>>;

export interface HistorialEntry {
  id?: string;
  idEquipo?: string;
  nombreEquipo?: string;
  accion: string;
  fecha?: Date | string | null;
  admin?: string;
  observaciones?: string;
  [campo: string]: unknown;
}

export type Conducta = "Excelente" | "Buena" | "Regular" | "Mala";

export interface Personal {
  id: string;
  nombre: string;
  departamento: string | null;
  fecha_ingreso: string | null;
  fecha_termino: string | null;
  conducta: Conducta | null;
  conducta_notas: string | null;
}

export type PersonalInput = Omit<Personal, "id">;

export interface Asignacion {
  id: string;
  personal_id: string;
  equipo_id: string;
  equipo_nombre: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  asignado_por: string | null;
  recibido_por: string | null;
  condicion_devolucion: string | null;
  observaciones: string | null;
  origen: string;
}

interface QueueBase {
  id: string;
  createdAt: string;
  status: "pending" | "conflict";
  error?: string;
  serverData?: Equipo | null;
}

export interface CreateOperation extends QueueBase {
  type: "create";
  equipoId: string;
  data: EquipoData;
}

export interface UpdateOperation extends QueueBase {
  type: "update";
  equipoId: string;
  expectedData: Equipo;
  changes: Partial<EquipoData>;
  history: HistorialEntry | null;
}

export interface DeleteOperation extends QueueBase {
  type: "delete";
  equipoId: string;
  expectedData: Equipo;
}

export interface HistoryOperation extends QueueBase {
  type: "history";
  equipoId?: undefined;
  entry: HistorialEntry;
}

export type QueueOperation = CreateOperation | UpdateOperation | DeleteOperation | HistoryOperation;

export type NewQueueOperation =
  | Omit<CreateOperation, keyof QueueBase>
  | Omit<UpdateOperation, keyof QueueBase>
  | Omit<DeleteOperation, keyof QueueBase>
  | Omit<HistoryOperation, keyof QueueBase>;

export type QueueLike =
  | Pick<CreateOperation, "type" | "equipoId" | "data">
  | Pick<UpdateOperation, "type" | "equipoId" | "changes">
  | Pick<DeleteOperation, "type" | "equipoId">
  | Pick<HistoryOperation, "type">;

export interface ConflictItem {
  id: string;
  equipoId?: string;
  type: QueueOperation["type"];
  error?: string;
}

export interface SyncStatus {
  online: boolean;
  pending: number;
  conflicts: number;
  conflictItems: ConflictItem[];
  error: string | null;
}

export type ConflictResolution = "keep-local" | "keep-server";

export type FiltroEstado = "disponible" | "prestado" | "vencido" | "fuera";

export interface ListadoParams {
  titulo?: string;
  edificio?: string;
  espacio?: string;
  categoria?: string;
  estado?: FiltroEstado;
}

export type StackParamList = {
  Inicio: undefined;
  Edificios: undefined;
  Edificio: { edificio: string };
  Categorias: undefined;
  PersonalList: undefined;
  Listado: ListadoParams | undefined;
  Detalles: { item: Equipo };
  AddProduct: { scannedId?: string; edificio?: string; espacio?: string; area?: string } | undefined;
  EditProduct: { item: Equipo };
  Scanner: { returnMode?: boolean; expectedId?: string; mode?: "add" } | undefined;
  PersonalDetalle: { personalId: string };
  HistorialEquipo: { equipoId: string; nombre?: string };
  PersonalForm: { personalId?: string } | undefined;
};

export type TabParamList = {
  InicioTab: NavigatorScreenParams<StackParamList> | undefined;
  EdificiosTab: NavigatorScreenParams<StackParamList> | undefined;
  CategoriasTab: NavigatorScreenParams<StackParamList> | undefined;
  PersonalTab: NavigatorScreenParams<StackParamList> | undefined;
};

export type DrawerParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  About: undefined;
};

export type TipoMovimiento = "prestamo" | "devolucion" | "estado" | "ubicacion" | "mantenimiento";

export interface MovimientoEquipo {
  id: string;
  equipo_id: string;
  equipo_nombre: string | null;
  tipo: TipoMovimiento;
  antes: Record<string, string | null> | null;
  despues: Record<string, string | null> | null;
  detalle: string | null;
  realizado_por_nombre: string | null;
  fecha_evento: string;
  fecha_registro: string;
  origen: "sistema" | "heredado";
}
