import { useNavigation } from "@react-navigation/native";
import { useEffect } from "react";
import { type InventarioValue, useInventarioContext } from "../context/InventarioContext";

export function useInventario(): InventarioValue {
  const inventario = useInventarioContext();
  const navigation = useNavigation();
  const { recargarLocal } = inventario;

  useEffect(() => navigation.addListener("focus", () => void recargarLocal()), [navigation, recargarLocal]);

  return inventario;
}
