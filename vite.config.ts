import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "next/link": path.resolve(__dirname, "./src/compat/next-link.tsx"),
      "next/navigation": path.resolve(__dirname, "./src/compat/next-navigation.ts"),
      "next/image": path.resolve(__dirname, "./src/compat/next-image.tsx"),
    },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "development"),
    "process.env.NEXT_PUBLIC_API_BASE_URL": JSON.stringify("https://api.sheep.market/api"),
    "process.env.NEXT_PUBLIC_SERVER_URL": JSON.stringify("https://api.sheep.market"),
    "process.env.NEXT_PUBLIC_IMAGE_BASE_URL": JSON.stringify("https://api.sheep.market/img"),
    "process.env": {
      NODE_ENV: process.env.NODE_ENV || "development",
      NEXT_PUBLIC_API_BASE_URL: "https://api.sheep.market/api",
      NEXT_PUBLIC_SERVER_URL: "https://api.sheep.market",
      NEXT_PUBLIC_IMAGE_BASE_URL: "https://api.sheep.market/img",
    },
  },
  server: {
    port: 3000,
  },
});
