import { DatabaseZap, Download, Trash2, RotateCcw } from 'lucide-react'

export function StorageManager({ datasets, activeDatasetId, onLoad, onDelete, onClearAll }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="section-label">Saved datasets</p>
          <h3>Local storage snapshots</h3>
        </div>
        <button className="ghost-button" type="button" onClick={onClearAll}>
          <Trash2 size={16} />
          Clear all
        </button>
      </div>

      <div className="storage-list">
        {datasets.length ? (
          datasets.map((dataset) => (
            <article key={dataset.id} className={`storage-item ${dataset.id === activeDatasetId ? 'active' : ''}`}>
              <div>
                <strong>{dataset.name}</strong>
                <span>
                  {dataset.count} students • {new Date(dataset.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="storage-actions">
                <button className="ghost-button" type="button" onClick={() => onLoad(dataset)}>
                  <RotateCcw size={14} />
                  Load
                </button>
                <button className="ghost-button" type="button" onClick={() => onDelete(dataset.id)}>
                  <Download size={14} />
                  Remove
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <DatabaseZap size={20} />
            <p>No saved datasets yet.</p>
          </div>
        )}
      </div>
    </section>
  )
}