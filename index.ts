import "react-native-gesture-handler";
import { registerRootComponent } from "expo";
import { createElement } from "react";
import App from "./App";
import { ConfigErrorScreen } from "./src/screens/ConfigErrorScreen";
import { supabaseConfigError } from "./src/services/supabaseClient";

function ConfigError() {
  return createElement(ConfigErrorScreen, { message: supabaseConfigError ?? "" });
}

registerRootComponent(supabaseConfigError ? ConfigError : App);
