import type { EquipoData } from "../types";
import { hoyISO } from "./personal";

export function fechaIngresoDe(equipo: Pick<EquipoData, "fecha_ingreso" | "fecha_registro">): string | null {
  if (equipo.fecha_ingreso) return equipo.fecha_ingreso.slice(0, 10);
  if (!equipo.fecha_registro) return null;
  const registro = new Date(equipo.fecha_registro);
  return Number.isNaN(registro.getTime()) ? null : hoyISO(registro);
}
