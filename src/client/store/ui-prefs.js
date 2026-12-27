/** Session-scoped UI preferences (skn.ui.v1). Fails silently without sessionStorage. */
const STORAGE_KEY = 'skn.ui.v1'
const VERSION = 2

export function emptyPrefs() {
  return {
    version: VERSION,
    skills: { query: '', status: 'all', category: '', root: '' },
    conflicts: { query: '' },
    activeSubnav: 'skills',
  }
}

function storage() {
  try {
    if (typeof window !== 'undefined' && window && window.sessionStorage && typeof window.sessionStorage.getItem === 'function') return window.sessionStorage
  } catch {}
  return undefined
}

export function loadPrefs() {
  const store = storage()
  if (store === undefined) return emptyPrefs()
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (typeof raw !== 'string' || raw === '') return emptyPrefs()
    const parsed = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || parsed.version !== VERSION) return emptyPrefs()
    const base = emptyPrefs()
    const status = ['all', 'enabled', 'disabled', 'ineffective'].includes(parsed.skills?.status) ? parsed.skills.status : 'all'
    return {
      ...base,
      skills: {
        query: typeof parsed.skills?.query === 'string' ? parsed.skills.query : '',
        status,
        category: typeof parsed.skills?.category === 'string' ? parsed.skills.category : '',
        root: typeof parsed.skills?.root === 'string' ? parsed.skills.root : '',
      },
      conflicts: { query: typeof parsed.conflicts?.query === 'string' ? parsed.conflicts.query : '' },
      activePage: typeof parsed.activePage === 'string' ? parsed.activePage : undefined,
      activeSubnav: parsed.activeSubnav === 'conflicts' || parsed.activeSubnav === 'skills' ? parsed.activeSubnav : 'skills',
    }
  } catch {
    return emptyPrefs()
  }
}

export function savePrefs(ui) {
  const store = storage()
  if (store === undefined) return
  try {
    const payload = {
      version: VERSION,
      skills: {
        query: typeof ui.query === 'string' ? ui.query : '',
        status: typeof ui.statusFilter === 'string' ? ui.statusFilter : 'all',
        category: typeof ui.categoryFilter === 'string' ? ui.categoryFilter : '',
        root: typeof ui.rootFilter === 'string' ? ui.rootFilter : '',
      },
      conflicts: { query: typeof ui.conflictsQuery === 'string' ? ui.conflictsQuery : '' },
      activePage: typeof ui.activePage === 'string' ? ui.activePage : undefined,
      activeSubnav: ui.subnav === 'conflicts' ? 'conflicts' : 'skills',
    }
    store.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {}
}

export function clearPrefs() {
  const store = storage()
  if (store === undefined) return
  try { store.removeItem(STORAGE_KEY) } catch {}
}

export { STORAGE_KEY }
