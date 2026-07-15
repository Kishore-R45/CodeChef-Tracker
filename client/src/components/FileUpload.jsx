import { useRef } from 'react'
import { CloudUpload, FileUp, FolderOpen, UploadCloud } from 'lucide-react'

export function FileUpload({
  datasetName,
  savedDatasets,
  onFileSelected,
  onUsePrevious,
  onUploadNew,
  error,
}) {
  const inputRef = useRef(null)

  function handleDrop(event) {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file) {
      onFileSelected(file)
    }
  }

  return (
    <section className="panel upload-panel">
      <div className="panel-heading">
        <div>
          <p className="section-label">Workbook input</p>
          <h3>Upload the student roster Excel file</h3>
        </div>
        <span className="hint-badge">.xlsx / .xls</span>
      </div>

      <div
        className="drop-zone"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            inputRef.current?.click()
          }
        }}
      >
        <CloudUpload size={32} />
        <div>
          <strong>Drop Excel file here or click to browse</strong>
          <p>
            Expected columns: student name, registration number, and CodeChef URL or
            username.
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        className="file-input"
        type="file"
        accept=".xlsx,.xls"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            onFileSelected(file)
          }
        }}
      />

      <div className="upload-actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => inputRef.current?.click()}
        >
          <FileUp size={16} />
          Select file
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={onUploadNew}
        >
          <UploadCloud size={16} />
          Upload new file
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            if (savedDatasets.length > 0) {
              onUsePrevious(savedDatasets[0])
            }
          }}
          disabled={!savedDatasets.length}
        >
          <FolderOpen size={16} />
          Use previous data
        </button>
      </div>

      <div className="upload-footer">
        <div>
          <span>Current dataset</span>
          <strong>{datasetName}</strong>
        </div>
        <div>
          <span>Saved snapshots</span>
          <strong>{savedDatasets.length}</strong>
        </div>
      </div>

      {error ? <p className="error-banner">{error}</p> : null}
    </section>
  )
}