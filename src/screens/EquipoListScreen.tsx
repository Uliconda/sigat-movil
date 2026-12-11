import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from "react-native";
import { EmptyState } from "../components/EmptyState";
import { EquipoCard } from "../components/EquipoCard";
import { FiltroChips } from "../components/FiltroChips";
import { canManage } from "../constants/roles";
import { useAuth } from "../context/AuthContext";
import { useInventario } from "../hooks/useInventario";
import { styles } from "../theme/styles";
import { useTheme } from "../theme/useTheme";
import type { Equipo, FiltroEstado, StackParamList } from "../types";
import { agruparPorNombre, type GrupoNombre } from "../utils/agruparNombres";
import {
  areaDe,
  categoriaDe,
  contarPor,
  contarPorEstado,
  edificioDe,
  espacioDe,
  FILTROS_ESTADO,
  filtrarEquipos,
  SIN_AREA,
  SIN_EDIFICIO,
  SIN_ESPACIO,
  subcategoriaDe,
} from "../utils/ubicacion";

export function EquipoListScreen({ route, navigation }: NativeStackScreenProps<StackParamList, "Listado">) {
  const fijos = route.params ?? {};
  const { colors, isDarkMode } = useTheme();
  const { userData } = useAuth();
  const { equipos, cargando, refrescando, refrescar } = useInventario();

  const [texto, setTexto] = useState("");
  const [edificio, setEdificio] = useState<string | null>(null);
  const [espacio, setEspacio] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [subcategoria, setSubcategoria] = useState<string | null>(null);
  const [estado, setEstado] = useState<FiltroEstado | null>(fijos.estado ?? null);

  const edificioFinal = fijos.edificio ?? edificio;
  const espacioFinal = fijos.espacio ?? espacio;
  const categoriaFinal = fijos.categoria ?? categoria;

  const sin = (omitir: string) =>
    filtrarEquipos(equipos, {
      texto,
      edificio: edificioFinal,
      categoria: categoriaFinal,
      espacio: omitir === "espacio" ? fijos.espacio : espacioFinal,
      area: omitir === "espacio" || omitir === "area" ? null : area,
      subcategoria: omitir === "subcategoria" ? null : subcategoria,
      estado: omitir === "estado" ? null : estado,
    });
  const sinEdificio = filtrarEquipos(equipos, { texto, categoria: categoriaFinal, estado });
  const sinCategoria = filtrarEquipos(equipos, { texto, edificio: edificioFinal, espacio: espacioFinal, area, estado });

  const lista = sin("");
  const [agrupar, setAgrupar] = useState(true);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const alternarGrupo = (clave: string) =>
    setAbiertos((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(clave)) siguiente.delete(clave);
      else siguiente.add(clave);
      return siguiente;
    });
  const construirFilas = (): Fila[] => {
    if (!agrupar) return lista.map((equipo) => ({ tipo: "equipo", equipo }));
    return agruparPorNombre(lista).flatMap((grupo): Fila[] => {
      if (grupo.equipos.length === 1) return [{ tipo: "equipo", equipo: grupo.equipos[0] }];
      const abierto = abiertos.has(grupo.clave) || Boolean(texto.trim());
      return [
        { tipo: "grupo", grupo, abierto },
        ...(abierto
          ? [
              ...grupo.equipos.map((equipo): Fila => ({ tipo: "equipo", equipo, enGrupo: true })),
              { tipo: "fin", grupo } as Fila,
            ]
          : []),
      ];
    });
  };
  const filasLista = construirFilas();
  const porEstado = contarPorEstado(sin("estado"));

  const cambiarEspacio = (valor: string | null) => {
    setEspacio(valor);
    setArea(null);
  };
  const cambiarEdificio = (valor: string | null) => {
    setEdificio(valor);
    cambiarEspacio(null);
  };
  const cambiarCategoria = (valor: string | null) => {
    setCategoria(valor);
    setSubcategoria(null);
  };

  const filas: { clave: string; titulo: string; opciones: { valor: string; cantidad: number }[]; valor: string | null; onCambiar: (v: string | null) => void }[] = [];
  if (!fijos.edificio) {
    filas.push({ clave: "edificio", titulo: "Edificio", opciones: aOpciones(contarPor(sinEdificio, edificioDe)), valor: edificio, onCambiar: cambiarEdificio });
  }
  if (edificioFinal && !fijos.espacio) {
    filas.push({ clave: "espacio", titulo: "Espacio", opciones: aOpciones(contarPor(sin("espacio"), espacioDe)), valor: espacio, onCambiar: cambiarEspacio });
  }
  if (edificioFinal && espacioFinal) {
    filas.push({ clave: "area", titulo: "Departamento / área", opciones: aOpciones(contarPor(sin("area"), areaDe)), valor: area, onCambiar: setArea });
  }
  if (!fijos.categoria) {
    filas.push({ clave: "categoria", titulo: "Categoría", opciones: aOpciones(contarPor(sinCategoria, categoriaDe)), valor: categoria, onCambiar: cambiarCategoria });
  }
  if (categoriaFinal) {
    filas.push({ clave: "subcategoria", titulo: "Subcategoría", opciones: aOpciones(contarPor(sin("subcategoria"), subcategoriaDe)), valor: subcategoria, onCambiar: setSubcategoria });
  }

  const hayFiltros = Boolean(texto || edificio || espacio || area || categoria || subcategoria || (estado && estado !== fijos.estado));
  const limpiar = () => {
    setTexto("");
    setEdificio(null);
    setEspacio(null);
    setArea(null);
    setCategoria(null);
    setSubcategoria(null);
    setEstado(fijos.estado ?? null);
  };

  const real = (valor: string | null | undefined, sin: string) => (valor && valor !== sin ? valor : undefined);
  const nuevoEn = {
    edificio: real(edificioFinal, SIN_EDIFICIO),
    espacio: real(espacioFinal, SIN_ESPACIO),
    area: real(area, SIN_AREA),
  };
  const descripcionNuevo = nuevoEn.edificio ? [nuevoEn.edificio, nuevoEn.espacio, nuevoEn.espacio && nuevoEn.area].filter(Boolean).join(" › ") : "";

  const encabezado = (
    <View>
      <View style={[styles.searchContainer, { flex: 0, backgroundColor: colors.inputBg, borderColor: colors.divider, marginBottom: 12 }]}>
        <Ionicons name="search" size={18} color={colors.subText} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Buscar en esta lista…"
          autoCorrect={false}
          placeholderTextColor={colors.subText}
          value={texto}
          onChangeText={setTexto}
          accessibilityLabel="Buscar en esta lista"
        />
      </View>

      {filas
        .filter((f) => f.opciones.length > 1 || f.valor !== null)
        .map((f) => (
          <FiltroChips key={f.clave} titulo={f.titulo} opciones={f.opciones} valor={f.valor} onCambiar={f.onCambiar} />
        ))}

      <FiltroChips
        titulo="Estado"
        opciones={FILTROS_ESTADO.map(({ clave, etiqueta }) => ({ valor: clave, etiqueta, cantidad: porEstado[clave] }))}
        valor={estado}
        onCambiar={(v) => setEstado(v as FiltroEstado | null)}
      />

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {lista.length.toLocaleString("es-MX")} {lista.length === 1 ? "equipo" : "equipos"}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 15 }}>
          <TouchableOpacity
            onPress={() => setAgrupar(!agrupar)}
            accessibilityRole="switch"
            accessibilityState={{ checked: agrupar }}
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Ionicons name={agrupar ? "layers" : "layers-outline"} size={18} color={agrupar ? colors.primary : colors.subText} />
            <Text style={{ color: agrupar ? colors.primary : colors.subText, fontWeight: "bold" }}>Agrupar</Text>
          </TouchableOpacity>
          {hayFiltros && (
            <TouchableOpacity onPress={limpiar} accessibilityRole="button">
              <Text style={{ color: colors.primary, fontWeight: "bold" }}>Quitar filtros</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filasLista}
        keyExtractor={(f) => (f.tipo === "equipo" ? f.equipo.id : `${f.tipo}:${f.grupo.clave}`)}
        renderItem={({ item: fila }) => {
          const marco = { borderColor: colors.primary, borderLeftWidth: 2, borderRightWidth: 2 };
          const fondoGrupo = isDarkMode ? "#2A1E14" : "#FFF8F0";
          if (fila.tipo === "grupo") {
            return (
              <TouchableOpacity
                onPress={() => alternarGrupo(fila.grupo.clave)}
                accessibilityRole="button"
                accessibilityState={{ expanded: fila.abierto }}
                style={[
                  styles.card,
                  { backgroundColor: fila.abierto ? fondoGrupo : colors.card, borderColor: colors.primary, borderLeftWidth: 5 },
                  fila.abierto && {
                    ...marco,
                    borderTopWidth: 2,
                    borderBottomWidth: 0,
                    borderBottomLeftRadius: 0,
                    borderBottomRightRadius: 0,
                    marginTop: 6,
                    marginBottom: 0,
                  },
                ]}
              >
                <Ionicons name={fila.abierto ? "chevron-down" : "chevron-forward"} size={20} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{fila.grupo.nombre}</Text>
                  {fila.grupo.variantes.length > 1 && (
                    <Text style={{ color: colors.warning, fontSize: 12, marginTop: 2 }}>
                      {fila.grupo.variantes.length} formas de escribir el nombre
                    </Text>
                  )}
                </View>
                <View style={{ backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Text style={{ color: "white", fontWeight: "bold", fontSize: 12 }}>{fila.grupo.equipos.length} equipos</Text>
                </View>
              </TouchableOpacity>
            );
          }
          if (fila.tipo === "fin") {
            return (
              <TouchableOpacity
                onPress={() => alternarGrupo(fila.grupo.clave)}
                accessibilityRole="button"
                accessibilityLabel={`Contraer el grupo ${fila.grupo.nombre}`}
                style={{
                  ...marco,
                  borderBottomWidth: 2,
                  borderBottomLeftRadius: 8,
                  borderBottomRightRadius: 8,
                  backgroundColor: fondoGrupo,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 8,
                  marginBottom: 16,
                }}
              >
                <Text style={{ color: colors.subText, fontSize: 12 }}>Fin del grupo</Text>
                <Ionicons name="chevron-up" size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "bold" }}>Contraer</Text>
              </TouchableOpacity>
            );
          }
          const tarjeta = <EquipoCard item={fila.equipo} onPress={() => navigation.navigate("Detalles", { item: fila.equipo })} />;
          if (!fila.enGrupo) return tarjeta;
          return (
            <View style={{ ...marco, backgroundColor: fondoGrupo, paddingLeft: 14, paddingRight: 8 }}>
              <View style={{ position: "absolute", left: 6, top: 0, bottom: 10, width: 2, backgroundColor: colors.primary, opacity: 0.35 }} />
              {tarjeta}
            </View>
          );
        }}
        ListHeaderComponent={encabezado}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colors.primary]} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          cargando ? (
            <EmptyState loading title="Cargando inventario…" />
          ) : (
            <EmptyState icon="search-outline" title="Ningún equipo coincide" message={hayFiltros ? "Prueba con menos filtros." : undefined} />
          )
        }
      />

      {canManage(userData) && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate("AddProduct", nuevoEn.edificio ? nuevoEn : undefined)}
          accessibilityRole="button"
          accessibilityLabel={descripcionNuevo ? `Agregar equipo en ${descripcionNuevo}` : "Agregar equipo"}
        >
          <Ionicons name="add" size={30} color="white" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const aOpciones = (conteo: { nombre: string; cantidad: number }[]) => conteo.map((c) => ({ valor: c.nombre, cantidad: c.cantidad }));

type Fila =
  | { tipo: "grupo"; grupo: GrupoNombre<Equipo>; abierto: boolean }
  | { tipo: "fin"; grupo: GrupoNombre<Equipo> }
  | { tipo: "equipo"; equipo: Equipo; enGrupo?: boolean };
