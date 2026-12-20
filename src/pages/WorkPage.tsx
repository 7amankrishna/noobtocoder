import { useState } from 'react'
import {
  Cloud,
  Copy,
  Download,
  Edit3,
  FolderOpen,
  GitCompare,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  Upload
} from 'lucide-react'
import { files, fresh, labels, languages, learning, validateState, type Lang, type Program } from '../model'
import { navigateTo } from '../router'
import { storageError } from '../drafts'
import { useSyncStatus } from '../session'
import { Button, EmptyState, LanguageBadge, SmallDialog } from '../components/ui/Primitives'

export function WorkPage({
  currentProgram,
  onOpenProgram,
  onRestoreWorkspace
}: {
  currentProgram: Program
  onOpenProgram: (p: Program) => void
  onRestoreWorkspace: () => void
}) {
  const [query, setQuery] = useState('')
  const [langFilter, setLangFilter] = useState<'all' | Lang>('all')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [menuOpenIdx, setMenuOpenIdx] = useState<number | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [renameTarget, setRenameTarget] = useState<{ index: number; name: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ index: number; name: string } | null>(null)
  const [notice, setNotice] = useState('')
  const [, setTick] = useState(0)
  const syncStatus = useSyncStatus()

  const projects = learning.state.projects
  const refresh = () => {
    learning.commit()
    if (learning.address) {
      window.accountSync?.flush().catch(e => setNotice(e instanceof Error ? e.message : 'Firestore sync failed.'))
    }
    document.dispatchEvent(new Event('lens-save'))
    setTick(t => t + 1)
  }

  const filtered = (() => {
    const q = query.trim().toLowerCase()
    return projects
      .map((p, index) => ({ p, index }))
      .filter(({ p }) => {
        if (langFilter !== 'all' && p.language !== langFilter) return false
        if (q && !(p.name + ' ' + labels[p.language]).toLowerCase().includes(q)) return false
        return true
      })
  })()

  function handleSaveCurrent(e: React.FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name || !currentProgram.source.trim()) {
      setNotice('Add a program title and source code in Code Lab first.')
      return
    }
    if (projects.length >= 20 || currentProgram.source.length > 16000 || currentProgram.input.length > 4096) {
      setNotice('Limit reached: up to 20 saved programs, 16,000 source chars, and 4,096 input chars.')
      return
    }
    const entry={
      name: name.slice(0, 60),
      files: { ...currentProgram.files },
      activeFile: currentProgram.activeFile || '',
      language: currentProgram.language,
      source: currentProgram.source,
      input: currentProgram.input,
      time: Date.now()
    }
    const next=[entry,...projects]
    const error=storageError({...learning.state,projects:next})
    if(error){setNotice(error);return}
    learning.state.projects=next
    refresh()
    setSaveOpen(false)
    setNewName('')
    setNotice(`Saved "${name}" to My Work.`)
  }

  function handleRename(e: React.FormEvent) {
    e.preventDefault()
    if (!renameTarget) return
    const name = renameTarget.name.trim()
    if (!name || name.length > 60) return
    projects[renameTarget.index].name = name
    refresh()
    setRenameTarget(null)
    setNotice('Program renamed.')
  }

  function handleDuplicate(index: number) {
    if (projects.length >= 20) {
      setNotice('Maximum of 20 saved programs reached.')
      return
    }
    const orig = projects[index]
    const copyName = (orig.name + ' (copy)').slice(0, 60)
    projects.splice(index + 1, 0, { ...orig, name: copyName, time: Date.now() })
    refresh()
    setMenuOpenIdx(null)
    setNotice(`Duplicated "${orig.name}".`)
  }

  function handleDelete() {
    if (!deleteTarget) return
    projects.splice(deleteTarget.index, 1)
    refresh()
    setDeleteTarget(null)
    setNotice('Program deleted.')
  }

  function exportWorkspace() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(learning.state, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'codelens-workspace.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importWorkspace(file?: File) {
    if (!file) return
    if (file.size > 2_000_000) {
      setNotice('Backup file exceeds 2 MB.')
      return
    }
    try {
      const data = validateState(JSON.parse(await file.text()))
      if (!confirm('Replace current progress and saved programs with this backup file?')) return
      const s = learning.state as Record<string, unknown>
      for (const key of Object.keys(fresh())) s[key] = (data as Record<string, unknown>)[key]
      refresh()
      onRestoreWorkspace()
      setNotice('Workspace restored from backup.')
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Invalid backup file.')
    }
  }

  return (
    <div className="cl-page cl-work-page">
      <header className="cl-work-header">
        <div>
          <span className="cl-eyebrow">FILE WORKSPACE</span>
          <h1 className="cl-page-heading">My Work</h1>
          <p className="cl-subtitle">
            {projects.length} / 20 programs synced per user ·{' '}
            {learning.address
              ? `Firebase Firestore: ${syncStatus==='Sync failed'?'Sync failed':learning.dirty ? 'Syncing…' : syncStatus}`
              : 'Saved locally in this browser — sign in to sync up to 20 programs to Firestore'}
          </p>
        </div>

        <div className="cl-work-actions">
          <Button
            variant="primary"
            onClick={() => {
              setNewName((currentProgram.name || files[currentProgram.language]).slice(0, 60))
              setSaveOpen(true)
            }}
          >
            <Plus size={15} /> Save current draft
          </Button>
          {learning.address ? (
            <Button
              variant="secondary"
              onClick={async () => {
                setNotice('Syncing programs to Firebase Firestore…')
                try {
                  await window.accountSync.flush()
                  setNotice(`Synced ${projects.length}/20 programs to Firebase Firestore.`)
                } catch (e) {
                  setNotice(e instanceof Error ? e.message : String(e))
                }
              }}
            >
              <Cloud size={15} /> Sync now
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => navigateTo('/login')}>
              <Cloud size={15} /> Sign in to sync
            </Button>
          )}
        </div>
      </header>

      {notice && (
        <p className="cl-inline-banner" role="status">
          {notice}
        </p>
      )}

      {/* Filter & View Bar */}
      <div className="cl-work-toolbar">
        <div className="cl-search-field">
          <Search size={15} />
          <input
            aria-label="Search saved programs"
            placeholder="Search programs or languages…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <select aria-label="Filter by language" value={langFilter} onChange={e => setLangFilter(e.target.value as 'all' | Lang)}>
          <option value="all">All languages</option>
          {languages.map(l => (
            <option key={l} value={l}>
              {labels[l]}
            </option>
          ))}
        </select>

        <div className="cl-view-toggle" role="group" aria-label="View layout">
          <button type="button" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')} title="List view">
            <List size={16} />
          </button>
          <button type="button" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')} title="Grid view">
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {/* Saved Programs List / Grid */}
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderOpen size={24} />}
          title="No saved programs yet"
          description="Save your active Code Lab draft here to organize snippets, compare revisions, or sync across devices."
          action={
            <Button variant="primary" onClick={() => navigateTo('/lab')}>
              Open Code Lab
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <div className="cl-panel cl-empty-inline">
          <p>No programs match your filter.</p>
          <Button variant="secondary" size="sm" onClick={() => { setQuery(''); setLangFilter('all') }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className={`cl-work-collection ${viewMode === 'grid' ? 'is-grid' : 'is-list'}`}>
          {filtered.map(({ p, index }) => (
            <article key={index} className="cl-work-item">
              <div className="cl-work-item-main" onClick={() => onOpenProgram(p)}>
                <LanguageBadge lang={p.language} />
                <div className="cl-work-item-copy">
                  <strong>{p.name}</strong>
                  <small>
                    {labels[p.language]} · {1 + Object.keys(p.files || {}).length} file(s) ·{' '}
                    {p.time ? new Date(p.time).toLocaleDateString() : 'Saved'}
                  </small>
                </div>
              </div>

              <div className="cl-work-item-actions">
                <Button variant="secondary" size="sm" onClick={() => onOpenProgram(p)}>
                  Open
                </Button>
                <div className="cl-context-wrap">
                  <button
                    type="button"
                    className="cl-icon-btn"
                    aria-label={`More actions for ${p.name}`}
                    aria-expanded={menuOpenIdx === index}
                    onClick={() => setMenuOpenIdx(menuOpenIdx === index ? null : index)}
                  >
                    <MoreVertical size={16} />
                  </button>
                  {menuOpenIdx === index && (
                    <div className="cl-context-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpenIdx(null)
                          setRenameTarget({ index, name: p.name })
                        }}
                      >
                        <Edit3 size={14} /> Rename
                      </button>
                      <button type="button" role="menuitem" onClick={() => handleDuplicate(index)}>
                        <Copy size={14} /> Duplicate
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpenIdx(null)
                          navigateTo('/lab/compare')
                        }}
                      >
                        <GitCompare size={14} /> Compare
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="is-danger"
                        onClick={() => {
                          setMenuOpenIdx(null)
                          setDeleteTarget({ index, name: p.name })
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Backup & Export Footer */}
      <section className="cl-panel cl-backup-strip">
        <div>
          <h3>Workspace backup</h3>
          <p>Export a JSON archive of your lesson progress, challenge results, and saved programs—or restore from a previous export.</p>
        </div>
        <div className="cl-backup-buttons">
          <Button variant="secondary" size="sm" onClick={exportWorkspace}>
            <Download size={14} /> Export JSON
          </Button>
          <label className="cl-btn cl-btn-secondary cl-btn-sm cl-upload-label">
            <Upload size={14} /> Restore backup
            <input
              type="file"
              accept=".json"
              hidden
              onChange={e => {
                importWorkspace(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </section>

      {/* Small Dialogs */}
      <SmallDialog open={saveOpen} title="Save active draft" onClose={() => setSaveOpen(false)}>
        <form onSubmit={handleSaveCurrent} className="cl-dialog-form">
          <label className="cl-field-label" htmlFor="work-new-name">Program name</label>
          <input
            id="work-new-name"
            className="cl-input"
            maxLength={60}
            autoFocus
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />
          <div className="cl-dialog-actions">
            <Button type="button" variant="secondary" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!newName.trim()}>Save copy</Button>
          </div>
        </form>
      </SmallDialog>

      <SmallDialog open={!!renameTarget} title="Rename program" onClose={() => setRenameTarget(null)}>
        <form onSubmit={handleRename} className="cl-dialog-form">
          <label className="cl-field-label" htmlFor="work-rename-input">New name</label>
          <input
            id="work-rename-input"
            className="cl-input"
            maxLength={60}
            autoFocus
            value={renameTarget?.name || ''}
            onChange={e => renameTarget && setRenameTarget({ ...renameTarget, name: e.target.value })}
          />
          <div className="cl-dialog-actions">
            <Button type="button" variant="secondary" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!renameTarget?.name.trim()}>Save name</Button>
          </div>
        </form>
      </SmallDialog>

      <SmallDialog open={!!deleteTarget} title="Delete saved program" onClose={() => setDeleteTarget(null)}>
        <div className="cl-dialog-form">
          <p>Delete <strong>{deleteTarget?.name}</strong> from My Work? This cannot be undone.</p>
          <div className="cl-dialog-actions">
            <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </SmallDialog>
    </div>
  )
}
