import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../services/supabaseClient";
import {
  applyRemoteChange,
  getCarpetas,
  getCarpetasLocal,
  getEquipos,
  getEquiposLocal,
  getUbicaciones,
  getUbicacionesLocal,
  syncPendingChanges,
} from "../services/supabaseData";
import type { Carpeta, Equipo, Ubicaciones } from "../types";

export interface InventarioValue {
  equipos: Equipo[];
  carpetas: Carpeta[];
  ubicaciones: Ubicaciones;
  cargando: boolean;
  refrescando: boolean;
  recargar: () => Promise<void>;
  refrescar: () => Promise<void>;
  recargarLocal: () => Promise<void>;
}

const InventarioContext = createContext<InventarioValue | null>(null);

function reemplazarEquipo(lista: Equipo[], id: string, equipo: Equipo | null): Equipo[] {
  if (!equipo) return lista.filter((item) => item.id !== id);
  return lista.some((item) => item.id === id)
    ? lista.map((item) => (item.id === id ? equipo : item))
    : [...lista, equipo];
}

export function InventarioProvider({ children }: { children: ReactNode }) {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [carpetas, setCarpetas] = useState<Carpeta[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Ubicaciones>({ edificios: [], espacios: [], areas: [] });
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  const recargarCarpetas = useCallback(async () => {
    try {
      setCarpetas(await getCarpetas());
    } catch (e) {
      console.log("Error cargando carpetas:", e);
    }
  }, []);

  const recargarUbicaciones = useCallback(async () => {
    try {
      setUbicaciones(await getUbicaciones());
    } catch (e) {
      console.log("Error cargando edificios:", e);
    }
  }, []);

  const recargar = useCallback(async () => {
    try {
      const [listaEquipos] = await Promise.all([getEquipos(), recargarCarpetas(), recargarUbicaciones()]);
      setEquipos(listaEquipos);
    } catch (e) {
      console.log("Error cargando equipos:", e);
    } finally {
      setCargando(false);
    }
  }, [recargarCarpetas, recargarUbicaciones]);

  const refrescar = useCallback(async () => {
    setRefrescando(true);
    try {
      await syncPendingChanges().catch((e: unknown) => console.log("No se pudo sincronizar:", e));
      await recargar();
    } finally {
      setRefrescando(false);
    }
  }, [recargar]);

  const recargarLocal = useCallback(
    () =>
      Promise.all([getEquiposLocal(), getCarpetasLocal(), getUbicacionesLocal()]).then(
        ([listaEquipos, listaCarpetas, listaUbicaciones]) => {
          setEquipos(listaEquipos);
          setCarpetas(listaCarpetas);
          setUbicaciones(listaUbicaciones);
          if (listaEquipos.length > 0) setCargando(false);
        },
        (e) => console.log("Error cargando equipos locales:", e)
      ),
    []
  );

  useEffect(() => {
    let active = true;
    void recargarLocal();

    const channel = supabase
      .channel(`mobile-equipos-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "equipos" }, async (payload) => {
        try {
          const row = payload.eventType === "DELETE" ? payload.old : payload.new;
          const { id, equipo } = await applyRemoteChange(payload.eventType, row);
          if (active && id) setEquipos((prev) => reemplazarEquipo(prev, id, equipo));
        } catch (error) {
          console.error("No se pudo aplicar un cambio en tiempo real:", error);
          if (active) void recargar();
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "carpetas" }, () => {
        if (active) void recargarCarpetas();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "edificios" }, () => {
        if (active) void recargarUbicaciones();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "espacios" }, () => {
        if (active) void recargarUbicaciones();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "areas" }, () => {
        if (active) void recargarUbicaciones();
      })
      .subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          if (active) void recargar();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Error en cambios de inventario en tiempo real:", error);
          if (active) void recargar();
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [recargar, recargarCarpetas, recargarUbicaciones, recargarLocal]);

  const value = useMemo(
    () => ({ equipos, carpetas, ubicaciones, cargando, refrescando, recargar, refrescar, recargarLocal }),
    [equipos, carpetas, ubicaciones, cargando, refrescando, recargar, refrescar, recargarLocal]
  );

  return <InventarioContext.Provider value={value}>{children}</InventarioContext.Provider>;
}

export function useInventarioContext(): InventarioValue {
  const value = useContext(InventarioContext);
  if (!value) throw new Error("useInventario debe usarse dentro de <InventarioProvider>.");
  return value;
}
