const BASE_COLUMNS = [
  { key: 'name', label: 'Name', type: 'text', defaultVisible: true },
  { key: 'registrationNumber', label: 'Reg No', type: 'text', defaultVisible: true },
  { key: 'username', label: 'CodeChef Username', type: 'text', defaultVisible: true },
  { key: 'rating', label: 'Rating', type: 'number', defaultVisible: true },
  { key: 'division', label: 'Division', type: 'text', defaultVisible: true },
  { key: 'stars', label: 'Stars', type: 'number', defaultVisible: true },
  { key: 'contestsParticipated', label: 'Contests', type: 'number', defaultVisible: true },
  { key: 'totalProblemsSolved', label: 'Solved', type: 'number', defaultVisible: true },
  { key: 'lastActiveDate', label: 'Last Active', type: 'date', defaultVisible: true },
  { key: 'country', label: 'Country', type: 'text', defaultVisible: false },
  { key: 'profileUrl', label: 'Profile URL', type: 'text', defaultVisible: false },
  { key: 'globalRank', label: 'Global Rank', type: 'number', defaultVisible: true },
  { key: 'countryRank', label: 'Country Rank', type: 'number', defaultVisible: true },
  { key: 'easySolved', label: 'Easy', type: 'number', defaultVisible: true },
  { key: 'mediumSolved', label: 'Medium', type: 'number', defaultVisible: true },
  { key: 'hardSolved', label: 'Hard', type: 'number', defaultVisible: true },
  { key: 'error', label: 'Status', type: 'text', defaultVisible: false },
]

export const DEFAULT_COLUMNS = BASE_COLUMNS

export function getDefaultVisibleColumns() {
  return BASE_COLUMNS.filter((column) => column.defaultVisible).map((column) => column.key)
}

export function normalizeTrackerRow(row) {
  const rating = row.rating === '' || row.rating === undefined ? null : Number(row.rating)
  const contestsParticipated =
    row.contestsParticipated === '' || row.contestsParticipated === undefined
      ? null
      : Number(row.contestsParticipated)
  const totalProblemsSolved =
    row.totalProblemsSolved === '' || row.totalProblemsSolved === undefined
      ? null
      : Number(row.totalProblemsSolved)

  return {
    name: row.name || '',
    registrationNumber: row.registrationNumber || '',
    username: row.username || row.codechefUsername || '',
    profileUrl: row.profileUrl || '',
    rating: Number.isFinite(rating) ? rating : null,
    division: row.division || inferDivision(rating),
    stars: row.stars === '' || row.stars === undefined ? null : Number(row.stars),
    contestsParticipated: Number.isFinite(contestsParticipated) ? contestsParticipated : null,
    totalProblemsSolved: Number.isFinite(totalProblemsSolved) ? totalProblemsSolved : null,
    lastActiveDate: row.lastActiveDate || '',
    country: row.country || '',
    globalRank: row.globalRank === '' || row.globalRank === undefined ? null : Number(row.globalRank),
    countryRank: row.countryRank === '' || row.countryRank === undefined ? null : Number(row.countryRank),
    easySolved: row.easySolved === '' || row.easySolved === undefined ? null : Number(row.easySolved),
    mediumSolved: row.mediumSolved === '' || row.mediumSolved === undefined ? null : Number(row.mediumSolved),
    hardSolved: row.hardSolved === '' || row.hardSolved === undefined ? null : Number(row.hardSolved),
    error: row.error || '',
  }
}

function inferDivision(rating) {
  if (!Number.isFinite(rating)) {
    return 'Unrated'
  }

  if (rating >= 2000) {
    return 'Div 1'
  }

  if (rating >= 1600) {
    return 'Div 2'
  }

  return 'Div 3'
}