import { Ionicons } from "@expo/vector-icons";
import { type ComponentProps, type ReactNode, useState } from "react";
import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { getCategoriaConfig, normalizarCarpeta, OPCION_OTRA } from "../constants/categorias";
import { CONDICIONES } from "../constants/estados";
import { useInventarioContext } from "../context/InventarioContext";
import { useCategoryTree } from "../hooks/useCategoryTree";
import { styles } from "../theme/styles";
import { useTheme } from "../theme/useTheme";
import { LabeledInput, FieldLabel, ThemedInput } from "./ThemedInput";
import { type PickerItem, ThemedPicker } from "./ThemedPicker";
import type { EquipoData } from "../types";
import { normalizarUbicacion, ubicacionParaGuardar } from "../utils/ubicacion";
import { fechaIngresoDe } from "../utils/fechaIngreso";
import { formatearFecha, hoyISO, leerFecha, mascaraFecha } from "../utils/personal";

export type ProductFormValues = {
  nombre: string;
  marca: string;
  no_serie: string;
  descripcion: string;
  categoria: string;
  subcategoria: string;
  subSubcategoria: string;
  edificio: string | null;
  espacio: string | null;
  area: string | null;
  condicion_fisica?: string;
  fecha_ingreso?: string;
};

interface ProductFormProps {
  title: string;
  idValue: string;
  idNote?: ReactNode;
  initialValues?: Partial<EquipoData>;
  showCondicion?: boolean;
  esNuevo?: boolean;
  submitLabel: string;
  loading?: boolean;
  canSubmit?: boolean;
  onSubmit: (valores: ProductFormValues) => void;
}

const CONDICION_ITEMS: PickerItem[] = [
  { label: `🟢 ${CONDICIONES.BUEN_ESTADO}`, value: CONDICIONES.BUEN_ESTADO },
  { label: `🟡 ${CONDICIONES.ACEPTABLE}`, value: CONDICIONES.ACEPTABLE },
  { label: `🔴 ${CONDICIONES.REEMPLAZAR}`, value: CONDICIONES.REEMPLAZAR },
];

const carpetaInicial = (valor?: string): string | null => (valor ? normalizarCarpeta(valor) : null);

const NINGUNO = "__ninguno";
const OTRO_ESPACIO = "__otro";
const OTRA_AREA = "__otra_area";

function conValorActual(catalogo: { nombre: string }[], valor: string, icono: string): PickerItem[] {
  if (valor === NINGUNO || valor === OTRO_ESPACIO || valor === OTRA_AREA) return [];
  return catalogo.some((c) => c.nombre === valor) ? [] : [{ label: `${icono} ${valor}`, value: valor }];
}

function withOtra(items: PickerItem[], label: string): PickerItem[] {
  return [...items, { label, value: OPCION_OTRA, action: true }];
}

function resolverCarpeta(seleccion: string | null, nuevoNombre: string): string {
  if (seleccion === OPCION_OTRA) return nuevoNombre.trim() ? normalizarCarpeta(nuevoNombre) : "";
  return normalizarCarpeta(seleccion);
}

function SectionHeader({ icon, title }: { icon: ComponentProps<typeof Ionicons>["name"]; title: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 10,
        marginBottom: 12,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={{ fontSize: 13, fontWeight: "bold", letterSpacing: 0.5, textTransform: "uppercase", color: colors.primary }}>
        {title}
      </Text>
    </View>
  );
}

export function ProductForm({
  title,
  idValue,
  idNote,
  initialValues = {},
  showCondicion = false,
  esNuevo = false,
  submitLabel,
  loading = false,
  canSubmit = true,
  onSubmit,
}: ProductFormProps) {
  const { colors } = useTheme();
  const tree = useCategoryTree();
  const { ubicaciones } = useInventarioContext();

  const [nombre, setNombre] = useState(initialValues.nombre ?? "");
  const [marca, setMarca] = useState(initialValues.marca ?? "");
  const [noSerie, setNoSerie] = useState(initialValues.no_serie ?? "");
  const [descripcion, setDescripcion] = useState(initialValues.descripcion ?? "");
  const [condicion, setCondicion] = useState<string>(initialValues.condicion_fisica ?? CONDICIONES.BUEN_ESTADO);

  const [categoria, setCategoria] = useState(carpetaInicial(initialValues.categoria));
  const [subcategoria, setSubcategoria] = useState(carpetaInicial(initialValues.subcategoria));
  const [nivel3, setNivel3] = useState(carpetaInicial(initialValues.subSubcategoria));
  const [nuevaCategoria, setNuevaCategoria] = useState("");
  const [nuevaSubcategoria, setNuevaSubcategoria] = useState("");
  const [nuevaNivel3, setNuevaNivel3] = useState("");

  const [ingresoHoy, setIngresoHoy] = useState(esNuevo);
  const [fechaIngreso, setFechaIngreso] = useState(formatearFecha(fechaIngresoDe(initialValues)));

  const inicial = ubicacionParaGuardar(initialValues.edificio, initialValues.espacio, initialValues.area);
  const [edificio, setEdificio] = useState<string>(inicial.edificio ?? NINGUNO);
  const [espacio, setEspacio] = useState<string>(inicial.espacio ?? NINGUNO);
  const [nuevoEspacio, setNuevoEspacio] = useState("");
  const [area, setArea] = useState<string>(inicial.area ?? NINGUNO);
  const [nuevaArea, setNuevaArea] = useState("");

  const catItems = withOtra(
    Object.keys(tree).sort().map((cat) => ({ label: `${getCategoriaConfig(cat).icon} ${cat}`, value: cat })),
    "➕ Agregar otra categoría..."
  );
  const subs = categoria && categoria !== OPCION_OTRA ? Object.keys(tree[categoria] ?? {}).sort() : [];
  const subCatItems = withOtra(subs.map((sub) => ({ label: `📁 ${sub}`, value: sub })), "➕ Agregar otra subcategoría...");
  const n3s = categoria && subcategoria && subcategoria !== OPCION_OTRA ? tree[categoria]?.[subcategoria] ?? [] : [];
  const nivel3Items = withOtra(n3s.map((n3) => ({ label: `📂 ${n3}`, value: n3 })), "➕ Agregar nueva sección...");

  const edificioItems: PickerItem[] = [
    { label: "— Sin edificio —", value: NINGUNO },
    ...[...ubicaciones.edificios]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }))
      .map((e) => ({ label: `🏢 ${e.nombre}`, value: e.nombre })),
  ];
  const edificioId = ubicaciones.edificios.find((e) => e.nombre === edificio)?.id;
  const espaciosDelEdificio = ubicaciones.espacios.filter((e) => e.edificio_id === edificioId);
  const espacioItems: PickerItem[] = [
    { label: "— Sin espacio —", value: NINGUNO },
    ...espaciosDelEdificio
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }))
      .map((e) => ({ label: `🚪 ${e.nombre}`, value: e.nombre })),
    ...conValorActual(espaciosDelEdificio, espacio, "🚪"),
    { label: "➕ Agregar otro espacio...", value: OTRO_ESPACIO, action: true },
  ];
  const espacioId = espaciosDelEdificio.find((e) => e.nombre === espacio)?.id;
  const areasDelEspacio = ubicaciones.areas.filter((a) => a.espacio_id === espacioId);
  const areaItems: PickerItem[] = [
    { label: "— Sin departamento / área —", value: NINGUNO },
    ...areasDelEspacio
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }))
      .map((a) => ({ label: `🗂️ ${a.nombre}`, value: a.nombre })),
    ...conValorActual(areasDelEspacio, area, "🗂️"),
    { label: "➕ Agregar otro departamento o área...", value: OTRA_AREA, action: true },
  ];
  const cambiarEspacio = (value: string | null) => {
    setEspacio(value ?? NINGUNO);
    setArea(NINGUNO);
    setNuevaArea("");
  };
  const cambiarEdificio = (value: string | null) => {
    setEdificio(value ?? NINGUNO);
    setNuevoEspacio("");
    cambiarEspacio(NINGUNO);
  };

  const cambiarCategoria = (value: string | null) => {
    setCategoria(value);
    setSubcategoria(null);
    setNuevaSubcategoria("");
    setNivel3(null);
    setNuevaNivel3("");
  };
  const cambiarSubcategoria = (value: string | null) => {
    setSubcategoria(value);
    setNivel3(null);
    setNuevaNivel3("");
  };

  const handleSubmit = () => {
    if (!nombre.trim()) {
      Alert.alert("Error", "El nombre del artículo no puede estar vacío.");
      return;
    }
    const valores = {
      categoria: resolverCarpeta(categoria, nuevaCategoria),
      subcategoria: resolverCarpeta(subcategoria, nuevaSubcategoria),
      subSubcategoria: resolverCarpeta(nivel3, nuevaNivel3),
    };
    if (!valores.categoria || !valores.subcategoria || !valores.subSubcategoria) {
      Alert.alert("Error", "Escribe el nombre de la nueva categoría, subcategoría o sección.");
      return;
    }
    if (espacio === OTRO_ESPACIO && !normalizarUbicacion(nuevoEspacio)) {
      Alert.alert("Error", "Escribe el nombre del nuevo espacio.");
      return;
    }
    if (area === OTRA_AREA && !normalizarUbicacion(nuevaArea)) {
      Alert.alert("Error", "Escribe el nombre del nuevo departamento o área.");
      return;
    }
    const hoy = hoyISO();
    let ingreso: string | null | undefined = ingresoHoy ? hoy : leerFecha(fechaIngreso);
    if (ingreso === undefined) {
      Alert.alert("Error", "La fecha de ingreso debe tener el formato DD/MM/AAAA.");
      return;
    }
    if (ingreso && ingreso > hoy) {
      Alert.alert("Error", "La fecha de ingreso no puede ser posterior a hoy.");
      return;
    }
    if (!ingreso && esNuevo) {
      Alert.alert("Error", "Escribe la fecha de ingreso o marca \"Ingresó hoy\".");
      return;
    }
    if (!ingreso) ingreso = undefined;
    onSubmit({
      ...valores,
      ...(ingreso && { fecha_ingreso: ingreso }),
      ...ubicacionParaGuardar(
        edificio === NINGUNO ? null : edificio,
        espacio === OTRO_ESPACIO ? nuevoEspacio : espacio === NINGUNO ? null : espacio,
        area === OTRA_AREA ? nuevaArea : area === NINGUNO ? null : area
      ),
      nombre: nombre.trim(),
      marca: marca.trim(),
      no_serie: noSerie.trim(),
      descripcion: descripcion.trim(),
      ...(showCondicion && { condicion_fisica: condicion }),
    });
  };

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ flexGrow: 1, padding: 15, paddingBottom: 40 }}
      enableOnAndroid
      extraHeight={120}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.detailCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>

        <FieldLabel>ID del Equipo:</FieldLabel>
        <ThemedInput value={idValue} editable={false} style={idNote ? { marginBottom: 5 } : null} />
        {idNote ? <View style={{ marginBottom: 15 }}>{idNote}</View> : null}

        <SectionHeader icon="cube-outline" title="Datos del equipo" />

        <LabeledInput label="Nombre del Artículo:" value={nombre} onChangeText={setNombre} />
        <LabeledInput label="Marca:" value={marca} onChangeText={setMarca} />
        <LabeledInput label="Número de Serie:" value={noSerie} onChangeText={setNoSerie} autoCapitalize="characters" />

        <SectionHeader icon="calendar-outline" title="Fecha de ingreso" />

        {esNuevo && (
          <TouchableOpacity
            onPress={() => setIngresoHoy(!ingresoHoy)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ingresoHoy }}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 15 }}
          >
            <Ionicons name={ingresoHoy ? "checkbox" : "square-outline"} size={24} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16 }}>
              Ingresó hoy <Text style={{ color: colors.subText }}>({formatearFecha(hoyISO())})</Text>
            </Text>
          </TouchableOpacity>
        )}
        {!ingresoHoy && (
          <LabeledInput
            label="¿Cuándo ingresó el equipo? (DD/MM/AAAA)"
            placeholder="Ej. 15/08/2026"
            value={fechaIngreso}
            onChangeText={(v) => setFechaIngreso(mascaraFecha(v))}
            keyboardType="number-pad"
            maxLength={10}
          />
        )}

        <SectionHeader icon="pricetags-outline" title="Clasificación" />

        <FieldLabel>Categoría:</FieldLabel>
        <ThemedPicker
          value={categoria}
          items={catItems}
          onChange={cambiarCategoria}
          placeholder="Selecciona una categoría"
          modalTitle="Categorías"
        />
        {categoria === OPCION_OTRA && (
          <ThemedInput placeholder="Escribe la nueva categoría" value={nuevaCategoria} onChangeText={setNuevaCategoria} />
        )}

        <FieldLabel>Subcategoría:</FieldLabel>
        <ThemedPicker
          value={subcategoria}
          items={subCatItems}
          onChange={cambiarSubcategoria}
          placeholder="Selecciona una subcategoría"
          modalTitle="Subcategorías"
          disabled={!categoria}
          disabledHint="Elige primero una categoría"
        />
        {subcategoria === OPCION_OTRA && (
          <ThemedInput placeholder="Escribe la nueva subcategoría" value={nuevaSubcategoria} onChangeText={setNuevaSubcategoria} />
        )}

        <FieldLabel>Sección / Tercer Nivel:</FieldLabel>
        <ThemedPicker
          value={nivel3}
          items={nivel3Items}
          onChange={setNivel3}
          placeholder="Selecciona una sección"
          modalTitle="Secciones"
          disabled={!subcategoria}
          disabledHint="Elige primero una subcategoría"
        />
        {nivel3 === OPCION_OTRA && (
          <ThemedInput placeholder="Ej. Laptops, Impresoras..." value={nuevaNivel3} onChangeText={setNuevaNivel3} />
        )}

        <SectionHeader icon="location-outline" title="Ubicación" />

        <FieldLabel>Edificio:</FieldLabel>
        <ThemedPicker value={edificio} items={edificioItems} onChange={cambiarEdificio} modalTitle="Edificios" />
        {ubicaciones.edificios.length === 0 && (
          <Text style={{ color: colors.subText, fontSize: 12, marginTop: -10, marginBottom: 15 }}>
            Aún no hay edificios. Se dan de alta en SIGAT Web › Inventario › Por edificio.
          </Text>
        )}

        <FieldLabel>Espacio (aula, oficina, laboratorio...):</FieldLabel>
        <ThemedPicker
          value={espacio}
          items={espacioItems}
          onChange={cambiarEspacio}
          modalTitle="Espacios"
          disabled={edificio === NINGUNO}
          disabledHint="Elige primero un edificio"
        />
        {espacio === OTRO_ESPACIO && (
          <ThemedInput placeholder="Ej. Aula 3, Laboratorio de Redes..." value={nuevoEspacio} onChangeText={setNuevoEspacio} />
        )}

        <FieldLabel>Departamento / área:</FieldLabel>
        <ThemedPicker
          value={area}
          items={areaItems}
          onChange={(value) => setArea(value ?? NINGUNO)}
          modalTitle="Departamentos / áreas"
          disabled={espacio === NINGUNO}
          disabledHint="Elige primero un espacio"
        />
        {area === OTRA_AREA && (
          <ThemedInput placeholder="Ej. Contabilidad, Dirección, Sistemas..." value={nuevaArea} onChangeText={setNuevaArea} />
        )}

        {showCondicion && (
          <>
            <SectionHeader icon="pulse-outline" title="Estado" />
            <FieldLabel>Condición Física:</FieldLabel>
            <ThemedPicker
              value={condicion}
              items={CONDICION_ITEMS}
              onChange={(value) => setCondicion(value ?? CONDICIONES.BUEN_ESTADO)}
              modalTitle="Condición Física"
            />
          </>
        )}

        <View style={{ height: 10 }} />
        <LabeledInput label="Descripción Breve:" value={descripcion} onChangeText={setDescripcion} multiline />

        <TouchableOpacity
          style={[styles.bigOrangeButton, !canSubmit && { backgroundColor: colors.disabled }]}
          onPress={handleSubmit}
          disabled={loading || !canSubmit}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.bigButtonText}>{submitLabel}</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  );
}
