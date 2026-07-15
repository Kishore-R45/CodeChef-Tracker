import { Download, FileText, SquareCheckBig, SquareDashed } from 'lucide-react'
import { ColumnSelector } from './ColumnSelector.jsx'

export function ExportPanel({ columns, selectedColumns, onSelectedColumnsChange, onExport }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="section-label">Exports</p>
          <h3>Choose columns and export format</h3>
        </div>
      </div>

      <div className="action-row">
        <button
          className="ghost-button"
          type="button"
          onClick={() => onSelectedColumnsChange(columns.map((column) => column.key))}
        >
          <SquareCheckBig size={16} />
          Select all
        </button>
        <button
          className="ghost-button"
          type="button"
          onClick={() => onSelectedColumnsChange([])}
        >
          <SquareDashed size={16} />
          Deselect all
        </button>
      </div>

      <ColumnSelector
        columns={columns}
        selectedColumns={selectedColumns}
        onSelectedColumnsChange={onSelectedColumnsChange}
      />

      <div className="action-row export-actions">
        <button className="primary-button" type="button" onClick={() => onExport('xlsx')}>
          <Download size={16} />
          Excel
        </button>
        <button className="secondary-button" type="button" onClick={() => onExport('pdf')}>
          <FileText size={16} />
          PDF
        </button>
      </div>
    </section>
  )
}