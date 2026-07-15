export function ColumnSelector({ columns, selectedColumns, onSelectedColumnsChange }) {
  function toggleColumn(key) {
    onSelectedColumnsChange(
      selectedColumns.includes(key)
        ? selectedColumns.filter((item) => item !== key)
        : [...selectedColumns, key],
    )
  }

  return (
    <div className="column-selector">
      {columns.map((column) => (
        <label key={column.key} className="check-item">
          <input
            type="checkbox"
            checked={selectedColumns.includes(column.key)}
            onChange={() => toggleColumn(column.key)}
          />
          <span>{column.label}</span>
        </label>
      ))}
    </div>
  )
}