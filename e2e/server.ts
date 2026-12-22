// The real server and the built web app, with an OpenID Connect provider and song pages that live in memory.
import { NodeFileSystem, NodeHttpServer, NodePath, NodeRuntime } from "@effect/platform-node"
import { Layer } from "effect"
import { HttpRouter } from "effect/http"
import { createServer } from "node:http"
import { makeAppLayer } from "../src/server/App.ts"
import { FakeOidcProvider } from "../src/server/test-oidc.ts"
import { SONG_URL, ultimateGuitarPage } from "../src/server/test-pages.ts"
import { APP_URL, PROVIDER_URL } from "./addresses.ts"

const provider = new FakeOidcProvider(PROVIDER_URL, APP_URL)

// The provider's sign-in page: everyone is let in. The `person` cookie, set by each test, tells who it is.
createServer((request, response) => {
  const name = /person=([^;]+)/.exec(request.headers.cookie ?? "")?.[1] ?? "Axel"
  response.writeHead(302, { location: provider.authorize(`${PROVIDER_URL}${request.url}`, { sub: name, name }) }).end()
}).listen(Number(new URL(PROVIDER_URL).port))

const app = makeAppLayer({
  databaseFile: ":memory:",
  oidc: provider.settings,
  webDir: "web/dist",
  fetch: async (input) => (String(input) === SONG_URL ? new Response(ultimateGuitarPage()) : new Response(null, { status: 404 }))
})

Layer.launch(
  HttpRouter.serve(app).pipe(
    Layer.provide(NodeHttpServer.layer(createServer, { port: Number(new URL(APP_URL).port) })),
    Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer))
  )
).pipe(NodeRuntime.runMain)
