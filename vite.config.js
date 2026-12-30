import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // File server KKP hanya menerima asal http://localhost:3000 (CORS).
    port: 3000,
    strictPort: true,
    proxy: {
      "/api": {
        target: process.env.API_TARGET || "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});
