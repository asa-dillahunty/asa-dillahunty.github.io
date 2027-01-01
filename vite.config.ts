import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { viteStaticCopy } from "vite-plugin-static-copy";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        {
          // Tesseract selects the LSTM build supported by the browser.
          src: [
            "node_modules/tesseract.js/dist/worker.min.js",
            "node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt",
            "node_modules/tesseract.js-core/tesseract-core*lstm.wasm.js",
            "node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
          ],
          dest: "plate-ocr",
          rename: { stripBase: true },
        },
      ],
    }),
  ],
  build: {
    rolldownOptions: {
      input: ["index.html", "plate-mate/index.html"],
    },
  },
  server: {
    port: 3000, // Change the port here
  },
});
