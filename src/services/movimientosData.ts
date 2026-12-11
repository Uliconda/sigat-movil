import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import type { MovimientoEquipo } from "../types";
import { isNetworkError, OfflineError } from "./offlineQueue";
import { supabase } from "./supabaseClient";
import { getUserId, readJson, storageKey } from "./supabaseData";

const CAMPOS =
  "id, equipo_id, equipo_nombre, tipo, antes, despues, detalle, realizado_por_nombre, fecha_evento, fecha_registro, origen";
const FALTA_MIGRACION = "Falta ejecutar en Supabase la migración 20261211000000_movimientos_equipo.sql.";

export interface ResultadoMovimientos {
  movimientos: MovimientoEquipo[];
  /** true si no hubo conexión y se muestra la última copia guardada en el teléfono. */
  desdeCache: boolean;
}

/** Historial de un equipo (solo admins: la tabla está protegida por RLS). Sin conexión usa la última copia. */
export async function getMovimientosEquipo(equipoId: string): Promise<ResultadoMovimientos> {
  const key = storageKey(await getUserId(), `movimientos:${equipoId}`);
  try {
    const network = await NetInfo.fetch();
    if (network.isConnected === false) throw new OfflineError("Sin conexión");
    const { data, error } = await supabase
      .from("movimientos_equipo")
      .select(CAMPOS)
      .eq("equipo_id", equipoId)
      .order("fecha_evento", { ascending: false })
      .order("fecha_registro", { ascending: false });
    if (error) throw error;
    await AsyncStorage.setItem(key, JSON.stringify(data ?? []));
    return { movimientos: (data ?? []) as MovimientoEquipo[], desdeCache: false };
  } catch (error) {
    const codigo = (error as { code?: string } | undefined)?.code;
    if (codigo === "PGRST205" || codigo === "42P01") throw new Error(FALTA_MIGRACION);
    if (!isNetworkError(error)) throw error;
    return { movimientos: await readJson<MovimientoEquipo[]>(key, []), desdeCache: true };
  }
}
