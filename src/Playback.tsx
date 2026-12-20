import { type Trace } from './useTrace'
import { SkipBack, SkipForward, RotateCcw, Play, Pause, Square, ChevronFirst, ChevronLast, CornerRightDown, CornerRightUp, Flag, MoreHorizontal } from 'lucide-react'

export function Playback({ t, start, compact = false }: { t: Trace; start: () => void; compact?: boolean }) {
  const { s, at, total, playing, index } = t
  const pass = index.passes.findLast(p => p.at <= at)
  return (
    <section className={`playback ${compact ? 'is-compact' : ''}`} aria-label="Execution playback">
      <div className="transport">
        {!compact && <>
        <button type="button" title="Restart" aria-label="Restart" disabled={!at} onClick={() => t.jump(0)}>
          <RotateCcw size={16} />
        </button>
        <button type="button" title="Previous iteration" aria-label="Previous iteration" disabled={!at || !index.passes.length} onClick={() => t.iteration(-1)}>
          <ChevronFirst size={16} />
        </button>
        </>}
        <button type="button" title="Back one step" aria-label="Previous step" disabled={!at} onClick={() => t.jump(at - 1)}>
          <SkipBack size={16} />
        </button>
        <button type="button" className="play" aria-label={playing ? 'Pause' : 'Play'} disabled={t.busy} onClick={() => (total ? t.toggle() : start())}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button type="button" aria-label="Next step" title="Step forward" disabled={at === total} onClick={() => t.jump(at + 1)}>
          <SkipForward size={16} />
        </button>
        {!compact && <>
        <button type="button" title="Next iteration" aria-label="Next iteration" disabled={!index.passes.length || at === total} onClick={() => t.iteration(1)}>
          <ChevronLast size={16} />
        </button>
        <button type="button" aria-label="Stop" disabled={!playing && !t.busy} title="Stop execution or playback" onClick={() => t.stop()}>
          <Square size={15} />
        </button>
        </>}
      </div>

      <div className="rail">
        <div>
          <b>
            Step {at} <span>/ {total}</span>
          </b>
          <span>{s ? (s.sourceLine ? 'Line ' + s.sourceLine : 'Output') : 'Ready'}</span>
        </div>
        <input
          aria-label="Execution timeline"
          type="range"
          min="0"
          max={total}
          value={at}
          onChange={e => t.jump(+e.target.value)}
          style={{
            background: `linear-gradient(to right, var(--accent-primary) ${(at / (total || 1)) * 100}%, var(--border-subtle) 0)`
          }}
        />
      </div>

      <div className="extras">
        <select aria-label="Speed" value={t.speed} onChange={e => t.rate(+e.target.value)}>
          {[0.1, 0.25, 0.5, 1, 1.5, 2, 4, 8, 16].map(n => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
        <details
          onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
          }}
        >
          <summary title="More controls" aria-label="More controls">
            <MoreHorizontal size={16} />
          </summary>
          <div className="menu" onClick={e => {
            if (compact && (e.target as HTMLElement).closest('button')) e.currentTarget.closest('details')!.open = false
          }}>
            {compact && <>
              <button type="button" disabled={!at} onClick={() => t.jump(0)}><RotateCcw size={15} /> Restart</button>
              <button type="button" disabled={!at || !index.passes.length} onClick={() => t.iteration(-1)}><ChevronFirst size={15} /> Previous iteration</button>
              <button type="button" disabled={!index.passes.length || at === total} onClick={() => t.iteration(1)}><ChevronLast size={15} /> Next iteration</button>
              <button type="button" disabled={!playing && !t.busy} onClick={() => t.stop()}><Square size={15} /> Stop</button>
            </>}

            <button type="button" disabled={!total || at === total} onClick={() => t.stepOver()}>
              <CornerRightDown size={15} />
              Step over
            </button>
            <button type="button" disabled={!s || s.stackFrames.length < 2} onClick={() => t.stepOver(true)}>
              <CornerRightUp size={15} />
              Step out
            </button>
            <button type="button" disabled={!total || !t.points.length || !t.events[0].sourceLine} onClick={() => t.nextBreak()}>
              <Flag size={15} />
              Run to breakpoint
            </button>
            <label>
              Jump to iteration
              <select value={pass?.at ?? ''} disabled={!index.passes.length} onChange={e => t.jump(+e.target.value)}>
                <option value="">Start</option>
                {index.passes.map(p => (
                  <option key={p.at} value={p.at}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Jump to line
              <select
                value=""
                disabled={!total || !t.events[0].sourceLine}
                onChange={e => {
                  const n = +e.target.value
                  const match = t.events.find(x => x.step > at && x.sourceLine === n) || t.events.find(x => x.sourceLine === n)
                  if (match) t.jump(match.step)
                }}
              >
                <option value="">Choose line</option>
                {[...new Set(t.events.map(e => e.sourceLine).filter(Boolean))]
                  .sort((a, b) => a - b)
                  .map(n => (
                    <option key={n}>{n}</option>
                  ))}
              </select>
            </label>
          </div>
        </details>
      </div>
    </section>
  )
}
