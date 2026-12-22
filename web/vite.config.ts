import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig, loadEnv } from "vite"
import type { Plugin } from "vite"

const rootDir = fileURLToPath(new URL("..", import.meta.url))
const publicDir = fileURLToPath(new URL("./public", import.meta.url))

// Lists every file of the build for the service worker (web/public/sw.js), with a hash of their content: a new release is
// a new list. Fonts for alphabets the app does not use are left out, the browser never asks for them.
const precache = (): Plugin => ({
  name: "refrain:precache",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const hash = createHash("sha256").update(readFileSync(new URL("./index.html", import.meta.url)))
    const files = ["/"]
    for (const [name, file] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) {
      hash.update(name).update(file.type === "chunk" ? file.code : file.source)
      if (name.startsWith("assets/") && !/cyrillic|vietnamese/.test(name)) files.push(`/${name}`)
    }
    for (const name of readdirSync(publicDir).sort()) {
      hash.update(name).update(readFileSync(join(publicDir, name)))
      if (name !== "sw.js") files.push(`/${name}`)
    }
    const source = `const RELEASE = ${JSON.stringify(hash.digest("hex").slice(0, 12))}\nconst FILES = ${JSON.stringify(files, null, 2)}\n`
    this.emitFile({ type: "asset", fileName: "precache.js", source })
  }
})

export default defineConfig(({ mode }) => {
  // The dev proxy targets the API port from the environment or the root .env, like the server does.
  const port = process.env.PORT ?? loadEnv(mode, rootDir, "").PORT ?? "4343"
  return {
    root: fileURLToPath(new URL(".", import.meta.url)),
    plugins: [react(), tailwindcss(), precache()],
    resolve: {
      alias: { "@shared": fileURLToPath(new URL("../src/shared", import.meta.url)) }
    },
    server: {
      proxy: { "/api": `http://localhost:${port}` }
    },
    build: { outDir: "dist", emptyOutDir: true, target: "es2022" }
  }
})
