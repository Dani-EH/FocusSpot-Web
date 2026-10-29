import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { EmptyState, ResourceState } from './components/Workspace.tsx'
import AuthProvider from './features/auth/AuthProvider.tsx'
import { useAuth } from './features/auth/AuthContext.ts'
import FavoritesProvider from './features/favorites/FavoritesProvider.tsx'
import { useRoute } from './lib/hooks.ts'
import type { Role } from './lib/models.ts'
import ExplorePage from './features/venues/ExplorePage.tsx'

const AuthPage = lazy(() => import('./features/auth/AuthPage.tsx'))
const AccountPage = lazy(() => import('./features/auth/AccountPage.tsx'))
const FavoritesPage = lazy(() => import('./features/favorites/FavoritesPage.tsx'))
const SuggestionsPage = lazy(() => import('./features/suggestions/SuggestionsPage.tsx'))
const StaffPage = lazy(() => import('./features/staff/StaffPage.tsx'))
const VenuesPage = lazy(() => import('./features/admin/VenuesPage.tsx'))
const UsersPage = lazy(() => import('./features/admin/UsersPage.tsx'))
const AssignmentsPage = lazy(() => import('./features/admin/AssignmentsPage.tsx'))

const adminLinks = [['/admin/venues', 'Places'], ['/admin/suggestions', 'Suggestions'], ['/admin/users', 'People & access'], ['/admin/assignments', 'Assignments']]

export default function App() {
  return <AuthProvider><AppShell /></AuthProvider>
}

function AppShell() {
  const route = useRoute()
  const auth = useAuth()
  const { user } = auth
  let content: ReactNode
  switch (route) {
    case '/explore': content = <ExplorePage />; break
    case '/login': content = user ? <AlreadySignedIn /> : <AuthPage key="login" />; break
    case '/register': content = user ? <AlreadySignedIn /> : <AuthPage register key="register" />; break
    case '/account': content = <RequireAccess><AccountPage /></RequireAccess>; break
    case '/favorites': content = <RequireAccess><FavoritesPage /></RequireAccess>; break
    case '/suggestions': content = <RequireAccess><SuggestionsPage /></RequireAccess>; break
    case '/staff': content = <RequireAccess role="STAFF"><StaffPage /></RequireAccess>; break
    case '/admin/venues': content = <RequireAccess role="ADMIN"><VenuesPage /></RequireAccess>; break
    case '/admin/suggestions': content = <RequireAccess role="ADMIN"><SuggestionsPage manage /></RequireAccess>; break
    case '/admin/users': content = <RequireAccess role="ADMIN"><UsersPage /></RequireAccess>; break
    case '/admin/assignments': content = <RequireAccess role="ADMIN"><AssignmentsPage /></RequireAccess>; break
    default: content = <div className="workspace"><EmptyState title="This page isn’t here." action={<Button href="#/explore" variant="contained">Explore places</Button>}>Use the navigation to find your way back.</EmptyState></div>
  }
  return <FavoritesProvider key={user?.id || 'guest'}>
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus() }}>Skip to content</a>
    <header className="site-header app-header"><div className="page-width header-content">
      <a className="wordmark" href="#/explore" aria-label="FocusSpot home"><img className="brand-logo" src="/logo.png" width={592} height={570} alt="" />FocusSpot</a>
      <nav aria-label="Main navigation">
        <NavLink route={route} path="/explore">Explore places</NavLink>
        {user ? <><NavLink route={route} path="/favorites">Saved places</NavLink><NavLink route={route} path="/suggestions">My suggestions</NavLink></> : null}
        {user?.role === 'STAFF' ? <NavLink route={route} path="/staff">Staff workspace</NavLink> : null}
        {user?.role === 'ADMIN' ? <NavLink route={route} path="/admin/venues" active={route.startsWith('/admin/')}>Admin</NavLink> : null}
      </nav>
      <div className="account-nav">{user ? <><a href="#/account" aria-current={route === '/account' ? 'page' : undefined} className="account-link" title={user.name}>{user.name}</a><Button onClick={auth.signOut}>Sign out</Button></> : auth.loading ? <span className="muted">Restoring session…</span> : <><Button href="#/login">Sign in</Button><Button variant="contained" href="#/register">Create account</Button></>}</div>
    </div></header>
    {user?.role === 'ADMIN' && route.startsWith('/admin/') ? <div className="admin-nav"><nav className="page-width" aria-label="Admin navigation">{adminLinks.map(([path, label]) => <a key={path} href={`#${path}`} aria-current={route === path ? 'page' : undefined}>{label}</a>)}</nav></div> : null}
    {auth.notice ? <div className="page-width global-notice"><Alert severity="info">{auth.notice}</Alert></div> : null}
    {auth.error && user ? <div className="page-width global-notice"><Alert severity="warning" action={<Button onClick={() => { void auth.refresh() }}>Retry</Button>}>{auth.error}</Alert></div> : null}
    <main id="main-content" tabIndex={-1} className="app-main"><Suspense fallback={<div className="page-width"><ResourceState loading retry={() => {}} /></div>}><div key={`${user?.id || 'guest'}:${user?.role || ''}:${route}`}>{content}</div></Suspense></main>
    <footer className="site-footer page-width"><span>FocusSpot</span><span>A little less noise. A lot more focus.</span></footer>
  </FavoritesProvider>
}

function NavLink({ route, path, children, active = route === path }: { route: string; path: string; children: ReactNode; active?: boolean }) {
  return <a href={`#${path}`} aria-current={active ? 'page' : undefined}>{children}</a>
}
function AlreadySignedIn() { return <div className="workspace"><EmptyState title="You’re signed in." action={<Button href="#/explore" variant="contained">Explore places</Button>}>Your account is ready to use.</EmptyState></div> }
function RequireAccess({ children, role }: { children: ReactNode; role?: Role }) {
  const auth = useAuth()
  if (auth.loading) return <div className="workspace"><ResourceState loading retry={() => {}} /></div>
  if (auth.session && !auth.user && auth.error) return <div className="workspace"><ResourceState loading={false} error={auth.error} retry={() => { void auth.refresh() }} /><Button onClick={auth.signOut}>Sign out and try another account</Button></div>
  if (!auth.user) return <div className="workspace"><EmptyState title="Sign in to continue." action={<Button href="#/login" variant="contained">Sign in</Button>}>Create an account or sign in to use your saved places and workspace.</EmptyState></div>
  if (role && auth.user.role !== role) return <div className="workspace"><EmptyState title="This workspace needs different access." action={<Button href="#/explore" variant="outlined">Explore places</Button>}>Your current account does not have access to this page.</EmptyState></div>
  return children
}
