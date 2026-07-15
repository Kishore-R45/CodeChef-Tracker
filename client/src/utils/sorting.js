import { DEFAULT_COLUMNS } from './columns.js'

export function getColumnType(key) {
  return DEFAULT_COLUMNS.find((column) => column.key === key)?.type || 'text'
}

export function formatFilterValue(value) {
  return value ?? ''
}

export function toDisplayValue(value, key, row) {
  if (value === null || value === undefined || value === '') {
    if (key === 'lastActiveDate') {
      if (Number(row?.contestsParticipated || 0) > 0) {
        return '-'
      }

      return 'Not active'
    }

    return '—'
  }

  return value
}

function parseNumberRange(filterValue) {
  const [min, max] = String(filterValue)
    .split(/[-:]/)
    .map((part) => part.trim())
  return { min, max }
}

export function applyFilters(rows, filters) {
  return rows.filter((row) => {
    return Object.entries(filters).every(([key, rawValue]) => {
      const value = String(rawValue || '').trim().toLowerCase()
      if (!value) {
        return true
      }

      const rowValue = row[key]
      const type = getColumnType(key)

      if (type === 'number') {
        const { min, max } = parseNumberRange(value)
        const numericValue = Number(rowValue)
        if (Number.isFinite(Number(min)) && numericValue < Number(min)) {
          return false
        }
        if (Number.isFinite(Number(max)) && numericValue > Number(max)) {
          return false
        }
        return String(rowValue).includes(value)
      }

      return String(rowValue || '').toLowerCase().includes(value)
    })
  })
}

export function sortRows(rows, sortConfig) {
  if (!sortConfig?.key) {
    return rows
  }

  return [...rows].sort((left, right) => {
    const leftValue = left[sortConfig.key]
    const rightValue = right[sortConfig.key]
    const type = getColumnType(sortConfig.key)

    let comparison = 0
    if (type === 'number') {
      comparison = Number(leftValue || 0) - Number(rightValue || 0)
    } else {
      comparison = String(leftValue || '').localeCompare(String(rightValue || ''))
    }

    return sortConfig.direction === 'asc' ? comparison : -comparison
  })
}

export function paginateRows(rows, currentPage, pageSize) {
  const start = (currentPage - 1) * pageSize
  return rows.slice(start, start + pageSize)
}