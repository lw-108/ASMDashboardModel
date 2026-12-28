import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return
          if (id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler")) {
            return "vendor-react"
          }
          if (id.includes("lucide-react")) {
            return "vendor-icons"
          }
          if (id.includes("d3-") || id.includes("topojson-client") || id.includes("world-atlas")) {
            return "vendor-charts"
          }
          if (id.includes("@base-ui")) {
            return "vendor-ui"
          }
          if (id.includes("/motion/") || id.includes("framer-motion") || id.includes("@number-flow")) {
            return "vendor-motion"
          }
          if (id.includes("react-markdown") || id.includes("remark-") || id.includes("marked")) {
            return "vendor-markdown"
          }
        },
      },
    },
  },
})
