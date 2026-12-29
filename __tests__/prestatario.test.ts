import { correoDe, errorIdentificador, esUsuarioDocente, usuarioDocente } from "../src/utils/prestatario";

describe("prestatario", () => {
  test("arma el usuario del docente con el primer nombre y el primer apellido", () => {
    expect(usuarioDocente("Juan Carlos", "Pérez López")).toBe("d.juan.perez");
    expect(usuarioDocente("  María ", " Muñoz ")).toBe("d.maria.munoz");
    expect(usuarioDocente("Ana", "De la Cruz Soto")).toBe("d.ana.delacruz");
    expect(usuarioDocente("Ana", "")).toBe("");
    expect(usuarioDocente("", "Pérez")).toBe("");
    expect(usuarioDocente("Ana", "de la")).toBe("");
  });

  test("el alumno usa matrícula numérica y el docente su usuario", () => {
    expect(errorIdentificador("alumno", "2314209")).toBeNull();
    expect(errorIdentificador("alumno", "d.juan.perez")).not.toBeNull();
    expect(errorIdentificador("alumno", "")).not.toBeNull();
    expect(errorIdentificador("docente", "d.juan.perez2")).toBeNull();
    expect(errorIdentificador("docente", "juan.perez")).not.toBeNull();
    expect(errorIdentificador("docente", "d.juan.pérez")).not.toBeNull();
  });

  test("distingue docentes y arma el correo", () => {
    expect(esUsuarioDocente("d.juan.perez")).toBe(true);
    expect(esUsuarioDocente("2314209")).toBe(false);
    expect(esUsuarioDocente(undefined)).toBe(false);
    expect(correoDe("d.juan.perez")).toBe("d.juan.perez@cesba-queretaro.edu.mx");
  });
});
