import { useColorScheme } from "react-native";
import { BRAND, PALETTES } from "./colors";

export function useTheme() {
  const isDarkMode = useColorScheme() === "dark";
  return {
    isDarkMode,
    colors: { ...BRAND, ...(isDarkMode ? PALETTES.dark : PALETTES.light) },
  };
}
