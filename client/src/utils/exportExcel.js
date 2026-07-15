import * as XLSX from 'xlsx'

export function exportStudentsToExcel(rows, selectedColumns, datasetName) {
  const workbook = XLSX.utils.book_new()
  const orderedColumns = selectedColumns.map((column) => column.label)
  const sheet = XLSX.utils.json_to_sheet(rows, { header: orderedColumns })

  const widths = selectedColumns.map((column) => ({
    wch: Math.max(16, String(column.label).length + 6),
  }))

  sheet['!cols'] = widths
  XLSX.utils.book_append_sheet(workbook, sheet, 'CodeChef Students')
  XLSX.writeFile(workbook, `${datasetName || 'codechef-students'}.xlsx`)
}