// Runs the app on this computer to try it, without an OpenID Connect provider to set up: a pretend one, reachable from
// this computer only, lets everyone in as the same person. Songs are kept in data/local.db, and imports are real.
import { NodeFileSystem, NodeHttpServer, NodePath, NodeRuntime } from "@effect/platform-node"
import { Layer } from "effect"
import { HttpRouter } from "effect/http"
import { mkdirSync } from "node:fs"
import { createServer } from "node:http"
import { makeAppLayer } from "../src/server/App.ts"
import { FakeOidcProvider } from "../src/server/test-oidc.ts"

const PORT = 4343
const PROVIDER_PORT = 4344
const HOST = "127.0.0.1"
const provider = new FakeOidcProvider(`http://localhost:${PROVIDER_PORT}`, `http://localhost:${PORT}`)

createServer((request, response) => {
  if (!request.url?.startsWith("/authorize?")) return void response.writeHead(404).end()
  response.writeHead(302, { location: provider.authorize(`${provider.issuer}${request.url}`, { sub: "local", name: "Test" }) }).end()
}).listen(PROVIDER_PORT, HOST)

mkdirSync("data", { recursive: true })
const app = makeAppLayer({ databaseFile: "data/local.db", oidc: provider.settings, webDir: "web/dist" })

Layer.launch(
  HttpRouter.serve(app).pipe(
    Layer.provide(NodeHttpServer.layer(createServer, { port: PORT, host: HOST })),
    Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer))
  )
).pipe(NodeRuntime.runMain)
