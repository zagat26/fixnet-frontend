п»їimport { API_BASE, YMAPS_KEY } from './config';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/static/",                 // Р вЂ™Р С’Р вЂ“Р СњР С› Р Т‘Р В»РЎРЏ Django
  build: { outDir: "dist", emptyOutDir: true }
});


