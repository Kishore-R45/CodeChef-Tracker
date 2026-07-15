import { CircleStop, Clock3, LoaderCircle } from 'lucide-react'

export function ProgressBar({ progress, currentUsername, message, onCancel }) {
  return (
    <section className="panel progress-panel">
      <div className="progress-header">
        <div>
          <p className="section-label">Batch progress</p>
          <h3>{message || 'Fetching CodeChef profiles'}</h3>
        </div>
        <button className="ghost-button" type="button" onClick={onCancel}>
          <CircleStop size={16} />
          Cancel
        </button>
      </div>

      <div className="progress-track" aria-hidden="true">
        <span style={{ width: `${Math.max(2, Math.min(100, progress))}%` }} />
      </div>

      <div className="progress-meta">
        <span>
          <LoaderCircle className="spin" size={14} />
          {progress}% complete
        </span>
        <span>
          <Clock3 size={14} />
          Working on {currentUsername || 'the next profile'}
        </span>
      </div>
    </section>
  )
}