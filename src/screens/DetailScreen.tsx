import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { type ComponentProps, useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, type StyleProp, Text, type TextStyle, TouchableOpacity, View } from "react-native";
import { FormModal } from "../components/FormModal";
import { PersonalPickerModal } from "../components/PersonalPickerModal";
import { LabeledInput } from "../components/ThemedInput";
import { ESTADOS, getCondicionInfo, getEstadoInfo } from "../constants/estados";
import { canManage, isSuperadmin } from "../constants/roles";
import { useAuth } from "../context/AuthContext";
import { getPersonalLocal } from "../services/personalData";
import { deleteEquipo, getEquipo, updateEquipo } from "../services/supabaseData";
import { styles } from "../theme/styles";
import { useTheme } from "../theme/useTheme";
import type { Equipo, StackParamList, Personal } from "../types";
import { esAdministrativo, formatearFecha } from "../utils/personal";
import { fechaIngresoDe } from "../utils/fechaIngreso";
import { describirUbicacion } from "../utils/ubicacion";

type AccionMotivo = "BAJA" | "REACTIVAR";

interface FieldProps {
  label: string;
  value: string;
  valueStyle?: StyleProp<TextStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

interface AdminActionProps {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  color: string;
  onPress: () => void;
}

const ORIGEN_APP = "Vía App Móvil 📱";

const TEXTO_RESPONSIVA =
  "La persona que se lleva el equipo se hace responsable de cuidarlo y devolverlo en las mismas condiciones. " +
  "En caso de daño, pérdida o robo, deberá reponerlo con uno igual o de mayor costo.";

const ACCIONES_MOTIVO = {
  BAJA: {
    titulo: "Dar de Baja Equipo",
    pregunta: "¿Por qué vas a dar de baja este equipo?",
    placeholder: "Ej. Pantalla rota, extraviado...",
    boton: "Dar de Baja",
    estado: ESTADOS.FUERA_DE_SERVICIO,
    accionHistorial: "BAJA",
    prefijo: "Baja del sistema",
  },
  REACTIVAR: {
    titulo: "Reactivar Equipo",
    pregunta: "¿Por qué se vuelve a activar este equipo?",
    placeholder: "Ej. Se reparó, pieza cambiada...",
    boton: "Reactivar",
    estado: ESTADOS.DISPONIBLE,
    accionHistorial: "REACTIVACIÓN",
    prefijo: "Equipo reactivado tras reparación",
  },
};

function Field({ label, value, valueStyle, labelStyle }: FieldProps) {
  const { colors } = useTheme();
  return (
    <>
      <Text style={[styles.label, { color: colors.subText }, labelStyle]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }, valueStyle]}>{value}</Text>
    </>
  );
}

function AdminAction({ icon, label, color, onPress }: AdminActionProps) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.adminAction} accessibilityRole="button">
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.adminActionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function DetailScreen({ route, navigation }: NativeStackScreenProps<StackParamList, "Detalles">) {
  const { userData } = useAuth();
  const { colors } = useTheme();
  const [item, setItem] = useState<Equipo>(route.params.item);
  const [loading, setLoading] = useState(false);

  const [loanModalVisible, setLoanModalVisible] = useState(false);
  const [nombreAlumno, setNombreAlumno] = useState("");
  const [matriculaAlumno, setMatriculaAlumno] = useState("");
  const [aceptaResponsiva, setAceptaResponsiva] = useState(false);

  const [personalModalVisible, setPersonalModalVisible] = useState(false);
  const [asignado, setAsignado] = useState<Personal | null>(null);

  const [reasonAction, setReasonAction] = useState<AccionMotivo | null>(null);
  const [reasonText, setReasonText] = useState("");

  const estado = getEstadoInfo(item.estado);
  const condicion = getCondicionInfo(item.condicion_fisica);
  const usuario = userData?.nombre || "Usuario Móvil";
  const administrativo = esAdministrativo(item);

  useEffect(() => {
    let active = true;
    if (!item.personal_id) {
      void Promise.resolve().then(() => active && setAsignado(null));
    } else {
      void getPersonalLocal()
        .then((lista) => active && setAsignado(lista.find((p) => p.id === item.personal_id) ?? null))
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [item.personal_id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItem(route.params.item);
  }, [route.params.item]);

  const refrescarDatos = useCallback(async () => {
    try {
      const equipo = await getEquipo(item.id);
      if (equipo) setItem(equipo);
    } catch (error) {
      console.error("Error al refrescar equipo:", error);
    }
  }, [item.id]);

  useEffect(() => navigation.addListener("focus", refrescarDatos), [navigation, refrescarDatos]);

  const handleConfirmarPrestamo = async () => {
    const nombre = nombreAlumno.trim();
    const matricula = matriculaAlumno.trim();
    if (!nombre || !matricula) {
      Alert.alert("Campos vacíos", "Por favor ingresa nombre y matrícula.");
      return;
    }
    if (!aceptaResponsiva) {
      Alert.alert("Falta la responsiva", "La persona debe aceptar hacerse responsable del equipo para poder prestarlo.");
      return;
    }
    setLoading(true);
    try {
      const ahora = new Date().toISOString();
      const changes = {
        estado: ESTADOS.PRESTADO,
        usuarioActual: usuario,
        alumno_nombre: nombre,
        alumno_matricula: matricula,
        poseedor_actual: `${nombre} (${matricula})`,
        fecha_prestamo: ahora,
        responsiva_aceptada_en: ahora,
      };
      await updateEquipo(item.id, changes, {
        idEquipo: item.id,
        nombreEquipo: item.nombre,
        accion: "PRÉSTAMO",
        fecha: new Date(),
        admin: userData?.nombre || "Usuario Desconocido",
        observaciones: `Prestado a: ${nombre} (${matricula}) - Aceptó la responsiva de cuidado del equipo - ${ORIGEN_APP}`,
      });

      setItem((prev) => ({ ...prev, ...changes }));
      setLoanModalVisible(false);
      setNombreAlumno("");
      setMatriculaAlumno("");
      setAceptaResponsiva(false);
      Alert.alert("¡Éxito!", "El préstamo se guardó. Se sincronizará cuando haya conexión.");
    } catch {
      Alert.alert("Error", "No se pudo registrar.");
    } finally {
      setLoading(false);
    }
  };

  const handleAsignarPersonal = async (persona: Personal) => {
    setLoading(true);
    try {
      const changes = {
        estado: ESTADOS.PRESTADO,
        usuarioActual: usuario,
        personal_id: persona.id,
        alumno_nombre: persona.nombre,
        alumno_matricula: "",
        poseedor_actual: persona.departamento ? `${persona.nombre} (${persona.departamento})` : persona.nombre,
        fecha_prestamo: new Date().toISOString(),
      };
      await updateEquipo(item.id, changes, {
        idEquipo: item.id,
        nombreEquipo: item.nombre,
        accion: "PRÉSTAMO",
        fecha: new Date(),
        admin: usuario,
        observaciones: `Asignado a personal administrativo: ${changes.poseedor_actual} - ${ORIGEN_APP}`,
      });
      setItem((prev) => ({ ...prev, ...changes }));
      setPersonalModalVisible(false);
      Alert.alert("¡Equipo asignado!", `${persona.nombre} queda como responsable. Se sincronizará cuando haya conexión.`);
    } catch {
      Alert.alert("Error", "No se pudo registrar la asignación.");
    } finally {
      setLoading(false);
    }
  };

  const abrirPersonal = () => {
    if (!item.personal_id) return;
    navigation.navigate("PersonalDetalle", { personalId: item.personal_id });
  };

  const handleConfirmReasonAction = async () => {
    const motivo = reasonText.trim();
    if (!motivo) {
      Alert.alert("Campo vacío", "Por favor ingresa un motivo para el historial.");
      return;
    }
    if (!reasonAction) return;
    const accion = ACCIONES_MOTIVO[reasonAction];
    setLoading(true);
    try {
      const changes = {
        estado: accion.estado,
        usuarioActual: usuario,
        alumno_nombre: "",
        alumno_matricula: "",
        poseedor_actual: "",
        personal_id: null,
      };
      await updateEquipo(item.id, changes, {
        idEquipo: item.id,
        nombreEquipo: item.nombre,
        accion: accion.accionHistorial,
        fecha: new Date(),
        admin: usuario,
        observaciones: `${accion.prefijo}. Motivo: ${motivo} - ${ORIGEN_APP}`,
      });

      setItem((prev) => ({ ...prev, ...changes }));
      setReasonAction(null);
      setReasonText("");
      Alert.alert("¡Éxito!", "El cambio se guardó y se sincronizará cuando haya conexión.");
    } catch {
      Alert.alert("Error", "Hubo un problema al actualizar el estado.");
    } finally {
      setLoading(false);
    }
  };

  const openReasonModal = (type: AccionMotivo) => {
    setReasonAction(type);
    setReasonText("");
  };

  const handleDelete = () => {
    Alert.alert(
      "Eliminar Equipo",
      `¿Estás seguro de que deseas eliminar permanentemente "${item.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteEquipo(item.id);
              Alert.alert("Eliminado", "El equipo ha sido borrado del inventario.");
              navigation.popToTop();
            } catch {
              Alert.alert("Error", "No se pudo eliminar el equipo.");
            }
          },
        },
      ],
    );
  };

  const handleDevolver = () => {
    Alert.alert(
      estado.isNoResponde ? "Recuperar Equipo" : "Confirmación",
      estado.isNoResponde
        ? "Vas a recibir un equipo marcado con falta. Por favor escanea el QR nuevamente para procesar el regreso."
        : "Para devolver, escanea el QR nuevamente.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Escanear QR",
          onPress: () => navigation.navigate("Scanner", { returnMode: true, expectedId: item.id }),
        },
      ],
    );
  };

  const prestarLabel = estado.isFueraDeServicio
    ? "NO DISPONIBLE"
    : estado.isNoResponde
      ? "BLOQUEADO (FALTA)"
      : estado.isPrestado
        ? "OCUPADO"
        : administrativo
          ? "ASIGNAR"
          : "PRESTAR";

  const accionMotivo = reasonAction ? ACCIONES_MOTIVO[reasonAction] : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={styles.container}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Detalles del Equipo</Text>
        <View style={[styles.detailCard, { backgroundColor: colors.card }]}>
          <Field label="Nombre del Equipo" value={item.nombre ?? "Sin nombre"} valueStyle={styles.valueLarge} />
          <Field label="ID / Código" value={item.id} />
          <Field label="Categoría" value={item.categoria || "General"} />
          <Field label="Ubicación" value={describirUbicacion(item) ?? "Sin edificio asignado"} />
          <Field label="Fecha de ingreso" value={formatearFecha(fechaIngresoDe(item)) || "Sin registrar"} />

          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 15 }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Field label="Marca" value={item.marca || "No registrada"} labelStyle={{ marginTop: 0 }} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="No. de Serie" value={item.no_serie || "No registrado"} labelStyle={{ marginTop: 0 }} />
            </View>
          </View>

          <Field
            label="Estado Actual"
            value={estado.label}
            valueStyle={{ color: estado.color, fontWeight: "bold", textTransform: "uppercase" }}
          />
          <Field
            label="Condición Física (Último Retorno)"
            value={condicion.nota ? `${condicion.label} (${condicion.nota})` : condicion.label}
            valueStyle={{ color: condicion.color, fontWeight: "bold" }}
          />
          <Field label="Descripción" value={item.descripcion || "Sin descripción"} />

          {(estado.isPrestado || estado.isNoResponde) && item.personal_id ? (
            <TouchableOpacity onPress={abrirPersonal} accessibilityRole="button" accessibilityLabel="Ver ficha del personal">
              <Field
                label="Asignado a (personal administrativo):"
                value={asignado?.nombre || item.alumno_nombre || item.poseedor_actual || "Sin datos"}
                valueStyle={styles.valueHighlight}
              />
              <Field label="Departamento:" value={asignado?.departamento || "-"} />
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "bold", marginTop: 4 }}>VER FICHA E HISTORIAL ›</Text>
            </TouchableOpacity>
          ) : (estado.isPrestado || estado.isNoResponde) && (
            <>
              <Field
                label="Poseedor / Deudor:"
                value={item.alumno_nombre || item.poseedor_actual || "Sin datos"}
                valueStyle={styles.valueHighlight}
              />
              <Field label="Matrícula:" value={item.alumno_matricula || "-"} />
            </>
          )}

          {canManage(userData) && (
            <View style={[styles.adminActions, { borderTopColor: colors.border }]}>
              <AdminAction
                icon="pencil"
                label="EDITAR"
                color={colors.primary}
                onPress={() => navigation.navigate("EditProduct", { item })}
              />
              <AdminAction
                icon="time"
                label="HISTORIAL"
                color={colors.primary}
                onPress={() => navigation.navigate("HistorialEquipo", { equipoId: item.id, nombre: item.nombre })}
              />
              {estado.isFueraDeServicio ? (
                <AdminAction icon="checkmark-circle" label="REACTIVAR" color={colors.success} onPress={() => openReasonModal("REACTIVAR")} />
              ) : (
                <AdminAction icon="close-circle" label="BAJA" color={colors.warning} onPress={() => openReasonModal("BAJA")} />
              )}
              {isSuperadmin(userData) && (
                <AdminAction icon="trash" label="ELIMINAR" color={colors.danger} onPress={handleDelete} />
              )}
            </View>
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: estado.canPrestar ? colors.success : colors.disabled }]}
            disabled={!estado.canPrestar}
            onPress={() => {
              if (administrativo) {
                setPersonalModalVisible(true);
              } else {
                setAceptaResponsiva(false);
                setLoanModalVisible(true);
              }
            }}
          >
            <Text style={[styles.buttonText, { color: estado.canPrestar ? "white" : "#AAA" }]}>{prestarLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: estado.canDevolver ? colors.danger : colors.disabled }]}
            disabled={!estado.canDevolver}
            onPress={handleDevolver}
          >
            <Text style={[styles.buttonText, { color: estado.canDevolver ? "white" : "#AAA" }]}>
              {estado.isNoResponde ? "RECUPERAR" : "DEVOLVER"}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => navigation.popToTop()} style={{ alignSelf: "center", marginTop: 20 }}>
          <Text style={{ color: colors.primary, fontSize: 16, fontWeight: "bold" }}>VOLVER AL INICIO</Text>
        </TouchableOpacity>
        <View style={{ height: 50 }} />
      </ScrollView>

      <FormModal
        visible={loanModalVisible}
        animationType="slide"
        title="Datos del Alumno o Docente"
        subtitle="Ingresa quién recibe el equipo"
        onCancel={() => setLoanModalVisible(false)}
        onConfirm={handleConfirmarPrestamo}
        confirmDisabled={!aceptaResponsiva}
        loading={loading}
      >
        <LabeledInput label="Nombre Completo:" placeholder="Ej. Juan Pérez" value={nombreAlumno} onChangeText={setNombreAlumno} />
        <LabeledInput
          label="Matrícula:"
          placeholder="Ej. 2314209"
          autoCapitalize="characters"
          autoCorrect={false}
          value={matriculaAlumno}
          onChangeText={setMatriculaAlumno}
        />
        <TouchableOpacity
          onPress={() => setAceptaResponsiva((v) => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: aceptaResponsiva }}
          accessibilityLabel={TEXTO_RESPONSIVA}
          style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 5, marginBottom: 15 }}
        >
          <Ionicons name={aceptaResponsiva ? "checkbox" : "square-outline"} size={24} color={colors.primary} />
          <Text style={{ flex: 1, color: colors.text, fontSize: 13, lineHeight: 18 }}>{TEXTO_RESPONSIVA}</Text>
        </TouchableOpacity>
      </FormModal>

      <PersonalPickerModal
        visible={personalModalVisible}
        equipoNombre={item.nombre}
        loading={loading}
        onCancel={() => setPersonalModalVisible(false)}
        onConfirm={handleAsignarPersonal}
      />

      <FormModal
        visible={accionMotivo !== null}
        title={accionMotivo?.titulo}
        subtitle={accionMotivo?.pregunta}
        confirmLabel={accionMotivo?.boton}
        confirmColor={reasonAction === "BAJA" ? colors.warning : colors.success}
        onCancel={() => setReasonAction(null)}
        onConfirm={handleConfirmReasonAction}
        loading={loading}
      >
        <LabeledInput
          label="Motivo u Observaciones:"
          placeholder={accionMotivo?.placeholder}
          multiline
          value={reasonText}
          onChangeText={setReasonText}
        />
      </FormModal>
    </View>
  );
}
