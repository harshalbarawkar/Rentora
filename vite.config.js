import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
export default async function config() {
  const plugins = [];
  if (existsSync("node_modules/@tailwindcss/vite")) {
    const plugin = "@tailwindcss/vite";
    plugins.push((await import(plugin)).default());
  }
  return {
    resolve: {
      alias: {
        "rentora-pro-styles": fileURLToPath(
          new URL(
            plugins.length ? "./src/pro.css" : "./src/sky.css",
            import.meta.url,
          ),
        ),
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    plugins,
  };
}
