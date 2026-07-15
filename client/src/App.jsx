import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Filter,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react'
import { Header } from './components/Header.jsx'
import { FileUpload } from './components/FileUpload.jsx'
import { ProgressBar } from './components/ProgressBar.jsx'
import { StudentTable } from './components/StudentTable.jsx'
import { ExportPanel } from './components/ExportPanel.jsx'
import { StorageManager } from './components/StorageManager.jsx'
import { ErrorBoundary } from './components/ErrorBoundary.jsx'
import { useLocalStorage } from './hooks/useLocalStorage.js'
import { useFetchStats } from './hooks/useFetchStats.js'
import {
  DEFAULT_COLUMNS,
  getDefaultVisibleColumns,
  normalizeTrackerRow,
} from './utils/columns.js'
import { parseStudentWorkbook } from './utils/excelParser.js'
import { applyFilters, paginateRows, sortRows } from './utils/sorting.js'
import { exportStudentsToExcel } from './utils/exportExcel.js'
import { exportStudentsToPdf } from './utils/exportPdf.js'
import './App.css'

const STORAGE_KEY = 'codechef-tracker-datasets'
const ACTIVE_DATASET_KEY = 'codechef-tracker-active-dataset'

function buildSavedDataset(fileName, rows) {
  return {
    id: crypto.randomUUID(),
    name: fileName,
    createdAt: new Date().toISOString(),
    count: rows.length,
    rows,
  }
}

function App() {
  const [savedDatasets, setSavedDatasets] = useLocalStorage(STORAGE_KEY, [])
  const [activeDatasetId, setActiveDatasetId] = useLocalStorage(
    ACTIVE_DATASET_KEY,
    null,
  )
  const [students, setStudents] = useState([])
  const [datasetName, setDatasetName] = useState('No dataset loaded')
  const [loadError, setLoadError] = useState('')
  const [selectedColumns, setSelectedColumns] = useState(
    getDefaultVisibleColumns(),
  )
  const [filters, setFilters] = useState({})
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' })
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)

  const {
    isFetching,
    progress,
    currentUsername,
    statusMessage,
    startFetch,
    cancelFetch,
  } = useFetchStats()

  useEffect(() => {
    if (!activeDatasetId || !savedDatasets.length) {
      return
    }

    const active = savedDatasets.find((dataset) => dataset.id === activeDatasetId)
    if (active) {
      setStudents(active.rows.map(normalizeTrackerRow))
      setDatasetName(active.name)
    }
  }, [activeDatasetId, savedDatasets])

  const visibleRows = useMemo(() => {
    const filtered = applyFilters(students, filters)
    return sortRows(filtered, sortConfig)
  }, [students, filters, sortConfig])

  const pagedRows = useMemo(() => {
    return paginateRows(visibleRows, currentPage, pageSize)
  }, [visibleRows, currentPage, pageSize])

  const tableSummary = useMemo(() => {
    const total = students.length
    const withRatings = students.filter((row) => row.rating !== null).length
    const withErrors = students.filter((row) => row.error).length
    const averageRating =
      withRatings === 0
        ? 0
        : Math.round(
            students
              .filter((row) => row.rating !== null)
              .reduce((sum, row) => sum + Number(row.rating || 0), 0) /
              withRatings,
          )

    return { total, withRatings, withErrors, averageRating }
  }, [students])

  async function handleFile(file) {
    setLoadError('')
    try {
      const parsed = await parseStudentWorkbook(file)
      const rows = parsed.rows.map(normalizeTrackerRow)
      const dataset = buildSavedDataset(file.name, rows)

      setStudents(rows)
      setDatasetName(file.name)
      setSavedDatasets((existing) => [dataset, ...existing].slice(0, 12))
      setActiveDatasetId(dataset.id)
      setCurrentPage(1)
    } catch (error) {
      setLoadError(error.message || 'Unable to read the workbook.')
    }
  }

  function handleUsePrevious(dataset) {
    setStudents(dataset.rows.map(normalizeTrackerRow))
    setDatasetName(dataset.name)
    setActiveDatasetId(dataset.id)
    setCurrentPage(1)
  }

  function handleDeleteDataset(datasetId) {
    setSavedDatasets((existing) => existing.filter((item) => item.id !== datasetId))
    if (datasetId === activeDatasetId) {
      setActiveDatasetId(null)
      setStudents([])
      setDatasetName('No dataset loaded')
    }
  }

  function handleClearAll() {
    setSavedDatasets([])
    setActiveDatasetId(null)
    setStudents([])
    setDatasetName('No dataset loaded')
  }

  async function handleFetchStats() {
    setLoadError('')

    const usernames = students
      .map((row) => row.username)
      .filter(Boolean)

    if (!usernames.length) {
      setLoadError('Upload a workbook with CodeChef URLs or usernames first.')
      return
    }

    await startFetch(usernames, {
      onProgress: ({ username, result }) => {
        if (!result) {
          return
        }

        setStudents((current) =>
          current.map((row) =>
            row.username === username ? normalizeTrackerRow({ ...row, ...result }) : row,
          ),
        )
      },
      onComplete: ({ results }) => {
        setStudents((current) =>
          current.map((row) => {
            const match = results.find((result) => result.username === row.username)
            return match ? normalizeTrackerRow({ ...row, ...match }) : row
          }),
        )
      },
      onError: (error) => {
        setLoadError(error.message)
      },
    })
  }

  function handleSortChange(key) {
    setCurrentPage(1)
    setSortConfig((current) => {
      if (current.key !== key) {
        return { key, direction: 'asc' }
      }

      if (current.direction === 'asc') {
        return { key, direction: 'desc' }
      }

      return { key: '', direction: 'asc' }
    })
  }

  function handleFilterChange(key, value) {
    setCurrentPage(1)
    setFilters((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function handleExport(format) {
    const selectedColumnDefs = DEFAULT_COLUMNS.filter((column) =>
      selectedColumns.includes(column.key),
    )

    if (!selectedColumnDefs.length) {
      setLoadError('Select at least one column before exporting.')
      return
    }

    const exportRows = visibleRows.map((row) =>
      selectedColumnDefs.reduce((accumulator, column) => {
        accumulator[column.label] = row[column.key] ?? '—'
        return accumulator
      }, {}),
    )

    if (format === 'pdf') {
      exportStudentsToPdf(exportRows, selectedColumnDefs, datasetName)
      return
    }

    exportStudentsToExcel(exportRows, selectedColumnDefs, datasetName)
  }

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / pageSize))

  return (
    <ErrorBoundary>
      <div className="tracker-shell">
        <Header />

        <main className="tracker-main">
          <section className="hero-card">
            <div className="hero-copy">
              <p className="eyebrow">
                <Sparkles size={14} />
                CodeChef Student Tracker
              </p>
              <h1>Upload once, fetch everyone, export what matters.</h1>
              <p className="hero-text">
                Parse an Excel roster, fetch CodeChef stats in a streamed batch job,
                and keep the full dataset searchable, sortable, and export-ready.
              </p>
            </div>

            <div className="hero-stats">
              <article>
                <Users size={18} />
                <strong>{tableSummary.total}</strong>
                <span>Students loaded</span>
              </article>
              <article>
                <BarChart3 size={18} />
                <strong>{tableSummary.averageRating || '—'}</strong>
                <span>Average rating</span>
              </article>
              <article>
                <FileSpreadsheet size={18} />
                <strong>{tableSummary.withErrors}</strong>
                <span>Rows needing attention</span>
              </article>
            </div>
          </section>

          <FileUpload
            datasetName={datasetName}
            savedDatasets={savedDatasets}
            onFileSelected={handleFile}
            onUsePrevious={handleUsePrevious}
            onUploadNew={() => {
              setStudents([])
              setDatasetName('No dataset loaded')
            }}
            error={loadError}
          />

          {isFetching ? (
            <ProgressBar
              progress={progress}
              currentUsername={currentUsername}
              message={statusMessage}
              onCancel={cancelFetch}
            />
          ) : null}

          <section className="toolbar-card">
            <div className="toolbar-left">
              <button className="primary-button" type="button" onClick={handleFetchStats}>
                {isFetching ? <LoaderCircle className="spin" size={16} /> : <RefreshCw size={16} />}
                {isFetching ? 'Fetching stats' : 'Fetch Stats'}
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => handleExport('xlsx')}
                disabled={!students.length}
              >
                <Download size={16} />
                Export Excel
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => handleExport('pdf')}
                disabled={!students.length}
              >
                <Download size={16} />
                Export PDF
              </button>
            </div>

            <div className="toolbar-meta">
              <Filter size={16} />
              <span>{visibleRows.length} filtered rows</span>
              <span className="toolbar-dot" />
              <span>{datasetName}</span>
            </div>
          </section>

          <section className="content-grid">
            <div className="table-shell">
              <StudentTable
                rows={pagedRows}
                allRows={students}
                columns={DEFAULT_COLUMNS}
                visibleColumns={selectedColumns}
                filters={filters}
                sortConfig={sortConfig}
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                onSortChange={handleSortChange}
                onFilterChange={handleFilterChange}
                onPageChange={setCurrentPage}
                onPageSizeChange={(value) => {
                  setCurrentPage(1)
                  setPageSize(Number(value))
                }}
              />
            </div>

            <aside className="side-panel">
              <ExportPanel
                columns={DEFAULT_COLUMNS}
                selectedColumns={selectedColumns}
                onSelectedColumnsChange={setSelectedColumns}
                onExport={handleExport}
              />

              <StorageManager
                datasets={savedDatasets}
                activeDatasetId={activeDatasetId}
                onLoad={handleUsePrevious}
                onDelete={handleDeleteDataset}
                onClearAll={handleClearAll}
              />

              <section className="insight-card">
                <h3>Data availability</h3>
                <div className="insight-list">
                  <div>
                    <span>Available</span>
                    <strong>Rating, contests, solved total, ranks, division, stars</strong>
                  </div>
                  <div>
                    <span>Displayed when present</span>
                    <strong>Last active date, country, profile URL</strong>
                  </div>
                  <div>
                    <span>Export controls</span>
                    <strong>Pick columns from the selector, then export that exact view</strong>
                  </div>
                </div>
                <p className="insight-note">
                  The backend scrapes public CodeChef profiles and will keep empty
                  fields as dashes so inactive students and missing ranks stay readable.
                </p>
              </section>
            </aside>
          </section>
        </main>
      </div>
    </ErrorBoundary>
  )
}

export default App
