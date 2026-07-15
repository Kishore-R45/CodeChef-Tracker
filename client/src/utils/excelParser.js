import * as XLSX from 'xlsx'

const REQUIRED_HINTS = {
  name: ['name', 'student', 'full name'],
  registrationNumber: ['reg', 'registration', 'roll', 'enrol', 'enroll'],
  profile: ['url', 'profile', 'codechef', 'username', 'handle'],
}

function normalize(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function findIndex(headers, hints) {
  return headers.findIndex((header) => {
    const normalized = normalize(header)
    return hints.some((hint) => normalized.includes(normalize(hint)))
  })
}

function extractUsername(input) {
  const value = String(input || '').trim()
  if (!value) {
    return ''
  }

  const urlMatch = value.match(/codechef\.com\/(?:users|users\/profile|status)\/([A-Za-z0-9_-]+)/i)
  if (urlMatch) {
    return urlMatch[1]
  }

  if (!value.includes('://') && !value.includes('/')) {
    return value
  }

  const fallback = value.match(/\/([A-Za-z0-9_-]+)\/?$/)
  return fallback ? fallback[1] : value
}

export async function parseStudentWorkbook(file) {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const sheetName = workbook.SheetNames[0]

  if (!sheetName) {
    throw new Error('The workbook does not contain a readable sheet.')
  }

  const sheet = workbook.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })

  if (!rows.length) {
    throw new Error('The workbook is empty.')
  }

  const headers = rows[0].map((value) => String(value || '').trim())
  const nameIndex = findIndex(headers, REQUIRED_HINTS.name)
  const registrationIndex = findIndex(headers, REQUIRED_HINTS.registrationNumber)
  const profileIndex = findIndex(headers, REQUIRED_HINTS.profile)

  const fallbackIndices = {
    nameIndex: nameIndex >= 0 ? nameIndex : 0,
    registrationIndex: registrationIndex >= 0 ? registrationIndex : 1,
    profileIndex: profileIndex >= 0 ? profileIndex : 2,
  }

  const parsedRows = rows.slice(1).reduce((accumulator, row, index) => {
    const name = String(row[fallbackIndices.nameIndex] || '').trim()
    const registrationNumber = String(row[fallbackIndices.registrationIndex] || '').trim()
    const profileValue = String(row[fallbackIndices.profileIndex] || '').trim()

    if (!name && !registrationNumber && !profileValue) {
      return accumulator
    }

    accumulator.push({
      name,
      registrationNumber,
      username: extractUsername(profileValue),
      profileUrl: profileValue.includes('codechef.com') ? profileValue : '',
      sourceRow: index + 2,
    })
    return accumulator
  }, [])

  if (!parsedRows.length) {
    throw new Error('No student records were detected in the workbook.')
  }

  return {
    rows: parsedRows,
    warnings: [],
  }
}