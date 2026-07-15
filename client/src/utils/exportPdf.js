import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export function exportStudentsToPdf(rows, selectedColumns, datasetName) {
  const doc = new jsPDF({ orientation: 'landscape' })
  doc.setFontSize(16)
  doc.text('CodeChef Student Tracker', 14, 16)
  doc.setFontSize(10)
  doc.text(`${datasetName || 'Export'} • ${new Date().toLocaleString()}`, 14, 22)

  autoTable(doc, {
    startY: 28,
    head: [selectedColumns.map((column) => column.label)],
    body: rows.map((row) => selectedColumns.map((column) => row[column.label] ?? '—')),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [255, 107, 0] },
    margin: { top: 28 },
  })

  doc.save(`${datasetName || 'codechef-students'}.pdf`)
}