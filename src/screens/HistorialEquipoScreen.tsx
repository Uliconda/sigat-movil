import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { type ComponentProps, useCallback, useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { FiltroChips } from "../components/FiltroChips";
import { canManage } from "../constants/roles";
import { useAuth } from "../context/AuthContext";
import { getMovimientosEquipo } from "../services/movimientosData";
import { BRAND } from "../theme/colors";
import { styles } from "../theme/styles";
import { useTheme } from "../theme/useTheme";
import type { MovimientoEquipo, StackParamList, TipoMovimiento } from "../types";
import { describirMovimiento, TIPOS_MOVIMIENTO } from "../utils/movimientos";
import { formatearFechaHora } from "../utils/personal";

const ICONOS: Record<TipoMovimiento, { icono: ComponentProps<typeof Ionicons>["name"]; color: string }> = {
  prestamo: { icono: "arrow-up-circle", color: BRAND.primary },
  devolucion: { icono: "arrow-down-circle", color: BRAND.success },
  estado: { icono: "swap-horizontal", color: BRAND.warning },
  ubicacion: { icono: "location", color: BRAND.magenta },
  mantenimiento: { icono: "construct", color: BRAND.neutral },
};
const DIEZ_MINUTOS = 10 * 60 * 1000;

export function HistorialEquipoScreen({ route }: NativeStackScreenProps<StackParamList, "HistorialEquipo">) {
  const { equipoId, nombre } = route.params;
  const { userData } = useAuth();
  const { colors } = useTheme();
  const [movimientos, setMovimientos] = useState<MovimientoEquipo[] | null>(null);
  const [desdeCache, setDesdeCache] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<TipoMovimiento | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const esAdmin = canManage(userData);

  const cargar = useCallback(async () => {
    if (!esAdmin) return;
    try {
      const resultado = await getMovimientosEquipo(equipoId);
      setMovimientos(resultado.movimientos);
      setDesdeCache(resultado.desdeCache);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMovimientos((prev) => prev ?? []);
    }
  }, [equipoId, esAdmin]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const refrescar = async () => {
    setRefrescando(true);
    await cargar().finally(() => setRefrescando(false));
  };

  const opciones = useMemo(
    () =>
      TIPOS_MOVIMIENTO.map(({ tipo, etiqueta }) => ({
        valor: tipo,
        etiqueta,
        cantidad: (movimientos ?? []).filter((m) => m.tipo === tipo).length,
      })).filter((o) => o.cantidad > 0),
    [movimientos]
  );

  if (!esAdmin) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: colors.background }}>
        <Text style={{ color: colors.subText, textAlign: "center" }}>El historial del equipo solo está disponible para administradores.</Text>
      </View>
    );
  }

  const visibles = filtro ? (movimientos ?? []).filter((m) => m.tipo === filtro) : movimientos ?? [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colors.primary]} />}
    >
      <Text style={[styles.valueLarge, { color: colors.text }]}>{nombre || "Equipo"}</Text>
      <Text style={{ color: colors.subText, marginBottom: 12 }}>{equipoId}</Text>

      {desdeCache && (
        <Text style={{ color: BRAND.warning, fontSize: 12, marginBottom: 10 }}>
          Sin conexión: se muestra la última copia guardada en el teléfono.
        </Text>
      )}

      {opciones.length > 1 && (
        <FiltroChips
          titulo="Tipo de movimiento"
          opciones={opciones}
          valor={filtro}
          onCambiar={(valor) => setFiltro(valor as TipoMovimiento | null)}
        />
      )}

      {movimientos === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
      ) : error && movimientos.length === 0 ? (
        <Text style={{ color: colors.subText }}>No se pudo cargar el historial: {error}</Text>
      ) : visibles.length === 0 ? (
        <Text style={{ color: colors.subText }}>Este equipo aún no tiene movimientos registrados.</Text>
      ) : (
        visibles.map((m) => {
          const d = describirMovimiento(m);
          const { icono, color } = ICONOS[m.tipo] ?? ICONOS.estado;
          const desfase = new Date(m.fecha_registro).getTime() - new Date(m.fecha_evento).getTime();
          return (
            <View
              key={m.id}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.divider, alignItems: "flex-start" }]}
              accessible
              accessibilityLabel={`${d.titulo}, ${formatearFechaHora(m.fecha_evento)}. ${d.lineas.join(". ")}`}
            >
              <Ionicons name={icono} size={24} color={color} style={{ marginRight: 12, marginTop: 2 }} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{d.titulo}</Text>
                <Text style={{ color: colors.subText, fontSize: 12, marginBottom: 4 }}>{formatearFechaHora(m.fecha_evento)}</Text>
                {d.lineas.map((linea) => (
                  <Text key={linea} style={{ color: colors.text, fontSize: 14 }}>{linea}</Text>
                ))}
                {d.nota ? <Text style={{ color: colors.subText, fontSize: 13, marginTop: 4, fontStyle: "italic" }}>{d.nota}</Text> : null}
                <Text style={{ color: colors.subText, fontSize: 12, marginTop: 6 }}>
                  Por {m.realizado_por_nombre || "—"}
                  {m.origen === "heredado" ? " · registro anterior" : ""}
                  {m.origen === "sistema" && desfase > DIEZ_MINUTOS ? ` · sincronizado ${formatearFechaHora(m.fecha_registro)}` : ""}
                </Text>
              </View>
            </View>
          );
        })
      )}
      <View style={{ height: 50 }} />
    </ScrollView>
  );
}
