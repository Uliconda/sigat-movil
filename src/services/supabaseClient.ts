import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { validateSupabaseConfig } from "./supabaseConfig";

const resultado = validateSupabaseConfig(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

export const supabaseConfigError: string | null = resultado.ok ? null : resultado.error;

if (supabaseConfigError) {
  console.error(`Configuración de Supabase inválida: ${supabaseConfigError}`);
}

export const supabase: SupabaseClient = resultado.ok
  ? createClient(resultado.config.url, resultado.config.key, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : (null as unknown as SupabaseClient);
