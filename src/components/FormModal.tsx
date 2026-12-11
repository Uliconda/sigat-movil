import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { styles } from "../theme/styles";
import { useTheme } from "../theme/useTheme";

interface FormModalProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  confirmLabel?: string;
  confirmColor?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  /** Deshabilita el botón de confirmar (p. ej. mientras falta aceptar una condición). */
  confirmDisabled?: boolean;
  animationType?: "none" | "fade" | "slide";
}

export function FormModal({
  visible,
  title,
  subtitle,
  children,
  confirmLabel = "Confirmar",
  confirmColor,
  onConfirm,
  onCancel,
  loading = false,
  confirmDisabled = false,
  animationType = "fade",
}: FormModalProps) {
  const { colors } = useTheme();

  return (
    <Modal animationType={animationType} transparent visible={visible} onRequestClose={onCancel}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.modalOverlay, { flexGrow: 1, backgroundColor: colors.overlay }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.modalView, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.modalSubtitle, { color: colors.subText }]}>{subtitle}</Text>
            ) : (
              <View style={{ height: 15 }} />
            )}

            {children}

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.disabled }]}
                onPress={onCancel}
                disabled={loading}
              >
                <Text style={styles.textStyle}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: confirmDisabled ? colors.disabled : confirmColor ?? colors.primary }]}
                onPress={onConfirm}
                disabled={loading || confirmDisabled}
                accessibilityState={{ disabled: loading || confirmDisabled }}
              >
                {loading ? <ActivityIndicator color="white" /> : <Text style={styles.textStyle}>{confirmLabel}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
