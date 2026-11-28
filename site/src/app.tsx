import { MetaProvider } from "@solidjs/meta"
import { Router } from "@solidjs/router"
import { FileRoutes } from "@solidjs/start/router"
import { Suspense } from "solid-js"
import { clientOnly } from "@solidjs/start"
import "~/lib/nav-menus/nav-menus.css"
import "./app.css"
import "~/components/language-picker.css"
import "~/components/view-controls.css"

// Design mode is a development tool: production never loads it.
const DesignMode = import.meta.env.DEV ? clientOnly(() => import("~/design/mode")) : () => null

export default function App() {
  return (
    // Plain links load a document: the site is one page, and its links go to sections of it or to other sites.
    <Router explicitLinks={true} root={(props) => <MetaProvider><Suspense>{props.children}</Suspense><DesignMode /></MetaProvider>}>
      <FileRoutes />
    </Router>
  )
}
