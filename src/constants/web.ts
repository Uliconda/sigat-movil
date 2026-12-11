const URL_PREDETERMINADA = "https://sigat.cesba-queretaro.edu.mx";

export const SIGAT_WEB_URL = (process.env.EXPO_PUBLIC_SIGAT_WEB_URL || URL_PREDETERMINADA).replace(/\/+$/, "");

export const SIGAT_WEB_REPORTES = `${SIGAT_WEB_URL}/reportes`;
