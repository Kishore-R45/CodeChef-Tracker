import axios from 'axios'
import * as cheerio from 'cheerio'

const http = axios.create({
  timeout: 20000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.8',
  },
})

function safeNumber(value) {
  const parsed = Number(String(value || '').replace(/[^\d]/g, ''))
  return Number.isFinite(parsed) ? parsed : null
}

function safePositiveNumber(value) {
  const parsed = safeNumber(value)
  return parsed && parsed > 0 ? parsed : null
}

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function findElementByText($, patterns) {
  const searchPatterns = Array.isArray(patterns) ? patterns : [patterns]
  const elements = $('body *').toArray()

  return elements.find((element) => {
    const text = normalizeText($(element).text())
    if (!text) {
      return false
    }

    return searchPatterns.some((pattern) => {
      return pattern instanceof RegExp ? pattern.test(text) : text.includes(pattern)
    })
  })
}

function textFromElement($, element) {
  return element ? normalizeText($(element).text()) : ''
}

function extractLabelValue(text, label) {
  const match = normalizeText(text).match(new RegExp(`${label}\\s*:?\\s*([^|]+?)(?=\\s+[A-Z][a-z]|\\s*\\||$)`, 'i'))
  return match ? normalizeText(match[1]) : ''
}

function inferDivision(rating) {
  if (!Number.isFinite(rating)) {
    return 'Unrated'
  }
  if (rating >= 2000) return 'Div 1'
  if (rating >= 1600) return 'Div 2'
  return 'Div 3'
}

function inferStars(rating) {
  if (!Number.isFinite(rating)) return null
  if (rating >= 2200) return 5
  if (rating >= 2000) return 4
  if (rating >= 1800) return 3
  if (rating >= 1600) return 2
  if (rating > 0) return 1
  return null
}

function extractLastActiveDate(ratingText, activityText) {
  const ratingDate = ratingText.match(/\((20\d{2}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\)/)?.[1] || ''
  if (ratingDate) {
    return ratingDate
  }

  const allDates = [...`${ratingText} ${activityText}`.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)].map((match) => match[1])
  if (allDates.length) {
    return allDates.sort().at(-1) || ''
  }

  const activityDates = [...activityText.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)].map((match) => match[1])
  return activityDates.at(0) || ''
}

function parseContestsCount($) {
  const section = findElementByText($, [/Contests\s*\(\d+\)/i, /No\. of Contests Participated:/i])
  const text = textFromElement($, section)
  const count = text.match(/Contests\s*\((\d+)\)/i)?.[1] || text.match(/No\. of Contests Participated:\s*(\d+)/i)?.[1] || null
  return count ? Number(count) : null
}

function parseSolvedCount($) {
  const section = findElementByText($, /Total Problems Solved:/i)
  const text = textFromElement($, section)
  const match = text.match(/Total Problems Solved:\s*(\d+)/i)
  return match ? Number(match[1]) : null
}

async function fetchWithRetry(url, attempts = 3) {
  let lastError = null
  for (let index = 0; index < attempts; index += 1) {
    try {
      return await http.get(url)
    } catch (error) {
      lastError = error

      const status = error?.response?.status
      const retryable = !status || status === 429 || status >= 500
      if (!retryable) {
        throw error
      }

      if (index < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (index + 1)))
      }
    }
  }

  throw lastError || new Error('Unable to fetch profile page.')
}

export async function scrapeCodechefProfile(username) {
  const cleanUsername = String(username || '').trim()
  if (!cleanUsername) {
    throw new Error('Username is required.')
  }

  const url = `https://www.codechef.com/users/${encodeURIComponent(cleanUsername)}`
  const response = await fetchWithRetry(url)
  const html = response.data
  const $ = cheerio.load(html)

  const name = normalizeText($('h1').first().text()) || normalizeText($('meta[property="og:title"]').attr('content')?.replace(/\s*\|.*$/, '')) || cleanUsername

  const profileInfoBlock = findElementByText($, /Username:\s*/i)
  const profileInfoText = textFromElement($, profileInfoBlock)
  const country = extractLabelValue(profileInfoText, 'Country')

  const ratingBlock = findElementByText($, [/CodeChef Rating/i, /DSA Rating/i, /Global Rank/i])
  const ratingText = textFromElement($, ratingBlock)
  const rating = safeNumber(ratingText.match(/(?:CodeChef Rating|DSA Rating)\s*(\d{3,4})/)?.[1] || ratingText.match(/Rating\s*(\d{3,4})/)?.[1])
  const contestsParticipated = parseContestsCount($)
  const totalProblemsSolved = parseSolvedCount($)
  const activityBlock = findElementByText($, /Recent Activity/i)
  const activityText = textFromElement($, activityBlock)
  const lastActiveDate = extractLastActiveDate(ratingText, activityText)
  const division = ratingText.match(/Div\s*\d/i)?.[0]?.replace(/\s+/g, ' ') || inferDivision(rating)
  const stars = inferStars(rating)
  const globalRank = safePositiveNumber(
    ratingText.match(/Global Rank:\s*(\d+)/i)?.[1] || ratingText.match(/Global Rank\s*(\d+)/i)?.[1],
  )
  const countryRank = safePositiveNumber(
    ratingText.match(/Country Rank:\s*(\d+)/i)?.[1] || ratingText.match(/Country Rank\s*(\d+)/i)?.[1],
  )

  return {
    username: cleanUsername,
    name,
    profileUrl: url,
    country,
    rating,
    division,
    stars,
    contestsParticipated,
    totalProblemsSolved,
    lastActiveDate,
    globalRank,
    countryRank,
    easySolved: null,
    mediumSolved: null,
    hardSolved: null,
    status: 'ok',
  }
}