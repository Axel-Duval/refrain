import { useEffect, useLayoutEffect } from "react"
import { createBrowserRouter, Outlet, RouterProvider, useLocation, useMatch, useNavigationType, useRouteError } from "react-router-dom"
import { AuthCard, AuthTitle } from "./components/AuthCard.tsx"
import { Icon } from "./components/Icon.tsx"
import { useUpdate } from "./lib/serviceWorker.ts"
import { openSignInPopup, SIGN_IN_DONE_PATH, signInUrl } from "./lib/signIn.ts"
import { library, useLibraryState } from "./lib/library.ts"
import { useOnline } from "./lib/util.ts"
import { AuthPage } from "./pages/AuthPage.tsx"
import { EditSongPage } from "./pages/EditSongPage.tsx"
import { NewSongPage } from "./pages/NewSongPage.tsx"
import { SettingsPage } from "./pages/SettingsPage.tsx"
import { SignInDonePage } from "./pages/SignInDonePage.tsx"
import { SongListPage } from "./pages/SongListPage.tsx"
import { SongPage } from "./pages/SongPage.tsx"
import { Actions, Banner, Brand, BrandLink, Button, buttonClass, Empty, PageContainer, TopBar, TopBarLink, TopBarNav } from "./ui/index.ts"

// Back/forward (POP) is left to the browser so it can restore the previous position.
function ScrollToTop() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0)
  }, [pathname, navigationType])
  return null
}

function Shell() {
  const state = useLibraryState()
  switch (state.status) {
    case "loading":
      return null
    case "unreachable":
      return (
        <AuthCard>
          <AuthTitle>Serveur injoignable</AuthTitle>
          <p className="text-center">Aucune chanson n'est encore enregistrée sur cet appareil. Vérifie ta connexion.</p>
          <Actions className="justify-center">
            <Button variant="primary" onClick={() => void library.reload()}>
              Réessayer
            </Button>
          </Actions>
        </AuthCard>
      )
    case "anonymous":
      return <AuthPage />
    case "ready":
      return <Pages expired={state.expired} />
  }
}

function Pages({ expired }: { readonly expired: boolean }) {
  const online = useOnline()
  const update = useUpdate()
  const { pathname } = useLocation()
  // A song takes the whole screen: it has its own way back, and nothing to do with the connection.
  const playing = useMatch("/songs/:id") !== null && pathname !== "/songs/new"

  // Without this the browser may drop the songs when the device runs out of space.
  useEffect(() => void navigator.storage?.persist?.(), [])

  const signIn = () => {
    // In a popup, what is being typed survives. Without one, the whole page goes to the provider and comes back.
    if (!openSignInPopup()) window.location.assign(signInUrl(`${window.location.pathname}${window.location.search}`))
  }

  return (
    <>
      {!playing && (
        <>
          <TopBar>
            <BrandLink to="/" end aria-label="Refrain, accueil">
              <Brand />
            </BrandLink>
            <TopBarNav>
              <TopBarLink to="/" end>
                <Icon name="notebook" />
                <span className="narrow:sr-only">Chansons</span>
              </TopBarLink>
              {online && (
                <TopBarLink to="/songs/new">
                  <Icon name="plus" />
                  <span className="narrow:sr-only">Ajouter</span>
                </TopBarLink>
              )}
              <TopBarLink to="/settings">
                <Icon name="toolbox" />
                <span className="narrow:sr-only">Réglages</span>
              </TopBarLink>
            </TopBarNav>
          </TopBar>
          {!online && <Banner role="status">Hors ligne : toutes tes chansons restent lisibles.</Banner>}
          {online && expired && (
            <Banner role="status">
              Session expirée : tes chansons restent lisibles.{" "}
              <Button size="sm" variant="primary" onClick={signIn}>
                Se reconnecter
              </Button>
            </Banner>
          )}
          {update.ready && (
            <Banner role="status">
              Une nouvelle version est disponible.{" "}
              <Button size="sm" variant="primary" onClick={update.apply}>
                Mettre à jour
              </Button>
            </Banner>
          )}
        </>
      )}
      <PageContainer>
        <Outlet />
      </PageContainer>
    </>
  )
}

// Replaces the page when rendering throws, instead of leaving it blank. Home is a full page load: the app starts over.
function Crash() {
  const error = useRouteError()
  useEffect(() => console.error(error), [error])
  return (
    <AuthCard>
      <AuthTitle>Fausse note</AuthTitle>
      <p className="text-center">Une erreur inattendue a interrompu la page. Recharger suffit généralement.</p>
      <Actions className="justify-center">
        <Button variant="primary" onClick={() => window.location.reload()}>
          Recharger
        </Button>
        <a className={buttonClass()} href="/">
          Accueil
        </a>
      </Actions>
    </AuthCard>
  )
}

const router = createBrowserRouter([
  {
    element: (
      <>
        <ScrollToTop />
        <Outlet />
      </>
    ),
    errorElement: <Crash />,
    children: [
      { path: SIGN_IN_DONE_PATH, element: <SignInDonePage /> },
      {
        element: <Shell />,
        children: [
          { path: "/", element: <SongListPage /> },
          { path: "/songs/new", element: <NewSongPage /> },
          { path: "/songs/:id", element: <SongPage /> },
          { path: "/songs/:id/edit", element: <EditSongPage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "*", element: <Empty as="p">Cette page n'existe pas.</Empty> }
        ]
      }
    ]
  }
])

export function App() {
  return <RouterProvider router={router} />
}
