import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { formatFilterValue, getColumnType, toDisplayValue } from '../utils/sorting.js'

export function StudentTable({
  rows,
  columns,
  visibleColumns,
  filters,
  sortConfig,
  currentPage,
  totalPages,
  pageSize,
  onSortChange,
  onFilterChange,
  onPageChange,
  onPageSizeChange,
}) {
  const activeColumns = columns.filter((column) => visibleColumns.includes(column.key))

  return (
    <section className="panel table-panel">
      <div className="panel-heading table-heading">
        <div>
          <p className="section-label">Student data</p>
          <h3>Interactive, sortable roster</h3>
        </div>
        <div className="page-controls">
          <label>
            Rows
            <select value={pageSize} onChange={(event) => onPageSizeChange(event.target.value)}>
              {[20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {activeColumns.map((column) => {
                const isSorted = sortConfig.key === column.key
                return (
                  <th key={column.key} scope="col">
                    <button className="sort-button" type="button" onClick={() => onSortChange(column.key)}>
                      <span>{column.label}</span>
                      {isSorted ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      ) : (
                        <SlidersHorizontal size={14} />
                      )}
                    </button>
                  </th>
                )
              })}
            </tr>
            <tr className="filter-row">
              {activeColumns.map((column) => {
                const type = getColumnType(column.key)
                return (
                  <th key={column.key}>
                    <div className="filter-control">
                      <Search size={12} />
                      <input
                        type="text"
                        placeholder={type === 'number' ? 'Min / max' : 'Filter'}
                        value={formatFilterValue(filters[column.key])}
                        onChange={(event) => onFilterChange(column.key, event.target.value)}
                      />
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={`${row.registrationNumber || row.username}-${row.username}`} className={row.error ? 'row-error' : ''}>
                  {activeColumns.map((column) => (
                    <td key={column.key}>
                      {toDisplayValue(row[column.key], column.key, row)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty-table" colSpan={activeColumns.length}>
                  No rows match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <button type="button" className="ghost-button" onClick={() => onPageChange(Math.max(1, currentPage - 1))}>
          <ChevronLeft size={16} />
          Prev
        </button>
        <span>
          Page {currentPage} of {totalPages}
        </span>
        <button type="button" className="ghost-button" onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}>
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </section>
  )
}