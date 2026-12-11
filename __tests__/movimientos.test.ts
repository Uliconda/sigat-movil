import type { MovimientoEquipo } from "../src/types";
import { CAMBIO_DE_POSEEDOR, describirMovimiento, poseedorDe, rutaUbicacion } from "../src/utils/movimientos";

type Mov = Pick<MovimientoEquipo, "tipo" | "antes" | "despues" | "detalle" | "origen">;
const mov = (datos: Partial<Mov> & Pick<Mov, "tipo">): Mov => ({ antes: null, despues: null, detalle: null, origen: "sistema", ...datos });

describe("movimientos de equipo", () => {
  test("identifica a quién tiene el equipo: personal, alumno o poseedor", () => {
    expect(poseedorDe({ personal_id: "x", personal_nombre: "María" })).toBe("María (personal administrativo)");
    expect(poseedorDe({ alumno_nombre: "Ana", alumno_matricula: "A1" })).toBe("Ana (A1)");
    expect(poseedorDe({ poseedor_actual: "Juan" })).toBe("Juan");
    expect(poseedorDe({ estado: "Prestado" })).toBeNull();
  });

  test("arma la ruta de ubicación", () => {
    expect(rutaUbicacion({ edificio: "RECTORÍA", espacio: "PLANTA BAJA", area: null })).toBe("RECTORÍA › PLANTA BAJA");
    expect(rutaUbicacion({ edificio: null })).toBe("Sin ubicación");
  });

  test("describe préstamos, devoluciones y cambios de poseedor", () => {
    expect(describirMovimiento(mov({ tipo: "prestamo", despues: { alumno_nombre: "Ana" } })).lineas).toEqual(["Se prestó a: Ana"]);
    const cambio = describirMovimiento(mov({
      tipo: "prestamo", antes: { poseedor_actual: "Juan" }, despues: { poseedor_actual: "Pedro" }, detalle: CAMBIO_DE_POSEEDOR,
    }));
    expect(cambio.titulo).toBe("Cambió quién tiene el equipo");
    expect(cambio.lineas).toEqual(["Juan → Pedro"]);
    expect(cambio.nota).toBeNull();
    expect(describirMovimiento(mov({ tipo: "devolucion", antes: { alumno_nombre: "Ana" }, despues: { condicion_fisica: "Buena" } })).lineas)
      .toEqual(["Lo tenía: Ana", "Condición al devolver: Buena"]);
  });

  test("indica si se aceptó la responsiva en el préstamo", () => {
    expect(describirMovimiento(mov({ tipo: "prestamo", despues: { alumno_nombre: "Ana", responsiva_aceptada_en: "2026-12-11T10:00:00Z" } })).lineas)
      .toEqual(["Se prestó a: Ana", "Aceptó la responsiva de cuidado del equipo"]);
  });

  test("describe estado, ubicación y mantenimiento", () => {
    expect(describirMovimiento(mov({ tipo: "estado", antes: { estado: "Disponible" }, despues: { estado: "Fuera de Servicio" } })).lineas)
      .toEqual(["Disponible → Fuera de Servicio"]);
    expect(describirMovimiento(mov({ tipo: "ubicacion", despues: { edificio: "A" } })).titulo).toBe("Ubicación inicial");
    expect(describirMovimiento(mov({ tipo: "ubicacion", antes: { edificio: "A" }, despues: { edificio: "B", espacio: "S1" } })).lineas)
      .toEqual(["A → B › S1"]);
    const mant = describirMovimiento(mov({
      tipo: "mantenimiento",
      antes: { condicion_fisica: "Mala" },
      despues: { condicion_fisica: "Buena", tipo_mantenimiento: "Correctivo" },
      detalle: "Cambio de disco",
    }));
    expect(mant.titulo).toBe("Mantenimiento correctivo");
    expect(mant.lineas).toEqual(["Condición: Mala → Buena"]);
    expect(mant.nota).toBe("Cambio de disco");
  });

  test("los registros heredados muestran la acción original", () => {
    const d = describirMovimiento(mov({ tipo: "estado", despues: { accion: "BAJA" }, detalle: "Motivo: roto", origen: "heredado" }));
    expect(d.titulo).toBe("Baja");
    expect(d.nota).toBe("Motivo: roto");
  });
});
