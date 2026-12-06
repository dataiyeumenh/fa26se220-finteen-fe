import { useCallback, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Archive, ArrowLeft, BookOpen, CheckCheck, ChevronRight, Image, History, LayoutDashboard, LogOut, PenLine, Rocket } from 'lucide-react'
import { auth } from '../../api/auth.api'
import ChaptersPage from '../studio/ChaptersPage'
import EditorPage from '../studio/EditorPage'
import ReleasesPage from '../studio/ReleasesPage'
import AssetsPage from '../studio/AssetsPage'
import ArchivePage from '../studio/ArchivePage'
import { getArchiveSummary } from '../studio/archiveApi.js'
import QuestionsPage from '../studio/QuestionsPage'
import { getStudioMenu } from '../studio/portalMenu'
import RoleOverview from '../studio/RoleOverview'
import { ROLE_LABELS, turnOf } from '../studio/chapterWork'
import { studioApi } from '../studio/studioClient'
import { useStudioResource } from '../studio/useStudioResource'
import { useToast } from '../studio/useToast'
import './studio-workspace.css'
import ResponsiveSidebar from '@/components/shared/ResponsiveSidebar'
import NotFoundPage from '@/pages/NotFoundPage'
import EditorNavigationGuard from '../studio/EditorNavigationGuard'

const menuIcons = { archive: Archive, chapter: PenLine, review: CheckCheck, release: Rocket, history: History, asset: Image, question: BookOpen }

function MenuIcon({ name }) { const Icon = menuIcons[name]; return <Icon size={19} aria-hidden="true" /> }

function ViewBadge() { return <span className="studio-view-badge">Chỉ xem</span> }

export default function StudioWorkspace({ actor }) {
  const { pathname } = useLocation()
  const editorSave = useRef(null)
  const [editorNavigation, setEditorNavigation] = useState({ dirty: false, busy: false })
  const [logoutPending, setLogoutPending] = useState(false)
  const { notify, view } = useToast()
  const roleChoices = ['GAME_EDITOR', 'GAME_REVIEWER', 'GAME_MANAGER'].filter(role => actor.roles.includes('ADMIN') || actor.roles.includes(role))
  const archiveLoader = useCallback(() => pathname && getArchiveSummary(), [pathname])
  const archiveQuery = useStudioResource(archiveLoader)
  const archiveSummary = archiveQuery.data
  const allAvailable = getStudioMenu(actor)
  const available = allAvailable.filter(section => section.icon !== 'archive' || archiveSummary?.enabled !== false || archiveSummary?.archivedCount > 0)
    .map(section => section.icon === 'archive' && archiveSummary?.enabled === false ? { ...section, title: 'Đã cất đi' } : section)
  const primary = available.filter(section => section.group !== 'library')
  const shared = available.filter(section => section.group === 'library')
  const editorCode = /^\/internal\/editor\/(CH\d{1,2})$/.exec(pathname)?.[1]
  const current = allAvailable.find(section => section.path === pathname || (editorCode && section.path === '/internal/chapters'))
  // Số chương đang chờ chính mình, hiện cạnh mục menu; tải lại mỗi lần đổi màn để số luôn đúng.
  const loader = useCallback(() => pathname && studioApi.get('/api/studio/chapters'), [pathname])
  const chapters = useStudioResource(loader).data
  const count = turn => (Array.isArray(chapters) ? chapters : []).filter(draft => turnOf(actor, draft) === turn).length
  const counts = { review: count('review'), release: count('publish'), archive: archiveSummary?.enabled ? archiveSummary.dueSoonCount : 0 }
  const isAdmin = actor.roles.includes('ADMIN')
  const pageTitle = editorCode ? `Trình soạn ${editorCode}` : pathname === '/internal/archive' && archiveSummary?.enabled === false ? 'Đã cất đi' : current?.title || 'Tổng quan'
  const requestLogout = () => {
    if (editorCode && (editorSave.current?.dirty ?? editorNavigation.dirty)) setLogoutPending(true)
    else void auth.signOut()
  }
  if (pathname !== '/internal' && pathname !== '/internal/' && !current) return <NotFoundPage internal />
  const name = actor.displayName || actor.name || actor.email
  const pageProps = { notify, title: current?.title, intro: current?.description, archiveSummary, refreshArchive: archiveQuery.reload }
  return <div className={`studio-workspace${editorCode ? ' studio-workspace-editing' : ''}`}>
    <ResponsiveSidebar className="studio-sidebar" scopeClass="studio-workspace" title="Studio nội dung" role="internal">
      <Link className="studio-brand" to="/internal" aria-label="FinTeen Studio, về Tổng quan"><img src="/brand/finteen-logo-v2.webp" alt="FinTeen" /><small>Studio nội dung</small></Link>
      <div className="studio-profile"><span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span><div><strong title={name}>{name}</strong><small>{actor.roles.map(role => ROLE_LABELS[role]).filter(Boolean).join(', ')}</small></div></div>
      <nav aria-label="Điều hướng Studio">
        <p className="studio-nav-group-label studio-nav-group-first">Không gian làm việc</p>
        <NavLink end to={isAdmin ? '/internal/admin' : '/internal'} title={isAdmin ? 'Quay lại Admin' : 'Tổng quan'}>
          {isAdmin ? <ArrowLeft size={19} aria-hidden="true" /> : <LayoutDashboard size={19} aria-hidden="true" />}
          {isAdmin ? 'Quay lại Admin' : 'Tổng quan'}
        </NavLink>
        {primary.map(({ path, title, icon, readOnly }) => <NavLink key={path} to={path} title={`${title}${readOnly ? ' · Chỉ xem' : ''}`} className={editorCode && path === '/internal/chapters' ? 'active' : undefined}>
          <MenuIcon name={icon} /><span className="studio-menu-label">{title}</span>{readOnly && <ViewBadge />}{counts[icon] > 0 && <span className="sp-nav-count" aria-label={`${counts[icon]} chương chờ bạn`}>{counts[icon]}</span>}
        </NavLink>)}
        <p className="studio-nav-group-label">Thư viện dùng chung</p>
        {shared.map(({ path, title, icon, readOnly }) => <NavLink key={path} to={icon === 'archive' && archiveSummary?.enabled === false ? `${path}?tab=archived` : path} title={`${title}${readOnly ? ' · Chỉ xem' : ''}`}><MenuIcon name={icon} /><span className="studio-menu-label">{title}</span>{readOnly && <ViewBadge />}{counts[icon] > 0 && <span className="sp-nav-count" aria-label={`${counts[icon]} mục sắp cất đi`}>{counts[icon]}</span>}</NavLink>)}
      </nav>
      <div className="studio-sidebar-bottom"><button type="button" data-navigation-item title="Đăng xuất" onClick={requestLogout}><LogOut size={18} aria-hidden="true" />Đăng xuất</button></div>
    </ResponsiveSidebar>
    <div className="studio-main">
      <header className="studio-global-header">
        <div className="studio-header-title">
          <strong>Quản lý nội dung</strong>
          <span>/ {pageTitle}</span>
        </div>
        <div className="studio-header-meta">
          {current?.readOnly && <span className="studio-view-mode">Chỉ xem</span>}
          <span className="studio-role-pill">{isAdmin ? 'Quản trị viên' : 'Thành viên Studio'}</span>
        </div>
      </header>
      {editorCode && <nav className="studio-topbar" aria-label="Vị trí"><Link className="scene-editor-back" to="/internal/chapters"><ArrowLeft size={16} aria-hidden="true" />Danh sách chương</Link><ChevronRight size={14} aria-hidden="true" /><strong>{editorCode}</strong></nav>}
      {editorCode && <EditorNavigationGuard code={editorCode} saveRef={editorSave} busy={editorNavigation.busy} logoutPending={logoutPending} onCancelLogout={() => setLogoutPending(false)} onLogout={() => auth.signOut()} />}
      <main className={`studio-content${editorCode ? ' studio-content-editor' : ''}`}>
        {editorCode ? <div className="studio-api-content"><EditorPage key={editorCode} code={editorCode} notify={notify} onNavigationStateChange={setEditorNavigation} saveRef={editorSave} /></div>
          : !current ? <RoleOverview actor={actor} name={name} roles={roleChoices} />
          : pathname === '/internal/assets' ? <AssetsPage {...pageProps} />
          : pathname === '/internal/archive' ? <ArchivePage {...pageProps} />
          : pathname === '/internal/releases' ? <ReleasesPage key={pathname} {...pageProps} mode="plan" />
          : pathname === '/internal/history' ? <ReleasesPage key={pathname} {...pageProps} mode="history" />
          : pathname === '/internal/questions' ? <QuestionsPage {...pageProps} />
          : <ChaptersPage key={pathname} {...pageProps} reviewOnly={pathname === '/internal/reviews'} />}
      </main>
      {view}
    </div>
  </div>
}
