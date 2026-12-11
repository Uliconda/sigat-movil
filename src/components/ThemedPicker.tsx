import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme/useTheme";

export interface PickerItem {
  label: string;
  value: string;
  action?: boolean;
}

interface ThemedPickerProps {
  value: string | null;
  items: PickerItem[];
  onChange: (value: string | null) => void;
  placeholder?: string;
  modalTitle?: string;
  disabled?: boolean;
  disabledHint?: string;
}

const MIN_PARA_BUSCAR = 8;

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const sinSignoMas = (label: string) => label.replace(/^➕\s*/, "");

export function ThemedPicker({
  value,
  items,
  onChange,
  placeholder = "Selecciona una opción",
  modalTitle,
  disabled = false,
  disabledHint,
}: ThemedPickerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const options: PickerItem[] =
    value && !items.some((item) => item.value === value) ? [{ label: value, value }, ...items] : items;
  const seleccionado = options.find((item) => item.value === value);

  const opciones = options.filter((item) => !item.action);
  const acciones = options.filter((item) => item.action);
  const conBuscador = opciones.length >= MIN_PARA_BUSCAR;

  const filtradas = useMemo(() => {
    const q = normalizar(busqueda);
    return q ? opciones.filter((item) => normalizar(item.label).includes(q)) : opciones;
  }, [busqueda, opciones]);

  const cerrar = () => {
    setOpen(false);
    setBusqueda("");
  };

  const elegir = (next: string) => {
    cerrar();
    if (next !== value) onChange(next);
  };

  return (
    <View style={{ marginBottom: 15 }}>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={modalTitle}
        accessibilityState={{ disabled }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          minHeight: 52,
          paddingHorizontal: 15,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: seleccionado && !disabled ? colors.primary : colors.border,
          backgroundColor: disabled ? colors.disabledInput : colors.inputBg,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontSize: 16,
            color: disabled ? colors.placeholder : seleccionado ? colors.text : colors.placeholder,
          }}
        >
          {seleccionado ? sinSignoMas(seleccionado.label) : disabled && disabledHint ? disabledHint : placeholder}
        </Text>
        <Ionicons
          name={disabled ? "lock-closed-outline" : "chevron-down"}
          size={18}
          color={disabled ? colors.placeholder : colors.primary}
        />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={cerrar} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <Pressable style={{ flex: 1, backgroundColor: colors.overlay }} onPress={cerrar} accessibilityLabel="Cerrar" />
          <View
            style={{
              maxHeight: "80%",
              backgroundColor: colors.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingBottom: Math.max(insets.bottom, 12),
            }}
          >
            <View style={{ alignItems: "center", paddingTop: 8 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 }}>
              <Text style={{ flex: 1, fontSize: 18, fontWeight: "bold", color: colors.text }}>{modalTitle}</Text>
              <Pressable onPress={cerrar} hitSlop={12} accessibilityLabel="Cerrar">
                <Ionicons name="close" size={24} color={colors.subText} />
              </Pressable>
            </View>

            {conBuscador && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginHorizontal: 20,
                  marginBottom: 8,
                  paddingHorizontal: 12,
                  borderRadius: 10,
                  backgroundColor: colors.inputBg,
                }}
              >
                <Ionicons name="search" size={18} color={colors.placeholder} />
                <TextInput
                  value={busqueda}
                  onChangeText={setBusqueda}
                  placeholder="Buscar..."
                  placeholderTextColor={colors.placeholder}
                  autoCorrect={false}
                  style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 16, color: colors.text }}
                />
                {busqueda ? (
                  <Pressable onPress={() => setBusqueda("")} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                    <Ionicons name="close-circle" size={18} color={colors.placeholder} />
                  </Pressable>
                ) : null}
              </View>
            )}

            <FlatList
              data={filtradas}
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0 }}
              ItemSeparatorComponent={() => (
                <View style={{ height: 1, marginLeft: 20, backgroundColor: colors.divider }} />
              )}
              ListEmptyComponent={
                <Text style={{ textAlign: "center", padding: 20, color: colors.subText }}>
                  {busqueda ? `Sin resultados para "${busqueda}"` : "No hay opciones todavía."}
                </Text>
              }
              renderItem={({ item }) => {
                const activo = item.value === value;
                return (
                  <Pressable
                    onPress={() => elegir(item.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: 14,
                      paddingHorizontal: 20,
                      backgroundColor: activo ? `${colors.primary}1F` : pressed ? colors.inputBg : "transparent",
                    })}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 16,
                        color: activo ? colors.primary : colors.text,
                        fontWeight: activo ? "600" : "normal",
                      }}
                    >
                      {item.label}
                    </Text>
                    {activo && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
                  </Pressable>
                );
              }}
            />

            {acciones.length > 0 && (
              <View style={{ borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 8, paddingHorizontal: 20 }}>
                {acciones.map((item) => (
                  <Pressable
                    key={item.value}
                    onPress={() => elegir(item.value)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      marginTop: 4,
                      paddingVertical: 12,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderStyle: "dashed",
                      borderColor: colors.primary,
                      backgroundColor: pressed ? `${colors.primary}1F` : "transparent",
                    })}
                  >
                    <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                    <Text style={{ fontSize: 15, fontWeight: "600", color: colors.primary }}>
                      {sinSignoMas(item.label)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
