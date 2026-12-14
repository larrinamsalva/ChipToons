import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { loadRustMotion } from "./rust-motion";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/outfit";
import "./styles.css";

void loadRustMotion().then(() => createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
));
