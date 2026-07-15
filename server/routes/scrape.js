import { randomUUID } from 'node:crypto'
import express from 'express'
import { apiRateLimiter, delay } from '../middleware/rateLimiter.js'
import { scrapeCodechefProfile } from '../services/codechefScraper.js'

const jobs = new Map()

function createJob(usernames) {
  const id = randomUUID()
  const job = {
    id,
    usernames,
    results: [],
    progress: 0,
    currentUsername: '',
    completed: false,
    cancelled: false,
    subscribers: new Set(),
  }

  jobs.set(id, job)
  return job
}

function emit(job, eventName, payload) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`
  for (const response of job.subscribers) {
    response.write(message)
  }
}

async function runJob(job) {
  for (let index = 0; index < job.usernames.length; index += 1) {
    if (job.cancelled) {
      break
    }

    const username = job.usernames[index]
    job.currentUsername = username
    job.progress = Math.round((index / job.usernames.length) * 100)
    emit(job, 'progress', {
      progress: job.progress,
      username,
      message: `Fetching ${username}`,
    })

    try {
      const result = await scrapeCodechefProfile(username)
      job.results.push(result)
      job.progress = Math.round(((index + 1) / job.usernames.length) * 100)
      emit(job, 'progress', {
        progress: job.progress,
        username,
        message: `Fetched ${username}`,
        result,
      })
    } catch (error) {
      const failure = {
        username,
        error: error.message || 'Failed to scrape profile.',
        status: 'error',
      }
      job.results.push(failure)
      job.progress = Math.round(((index + 1) / job.usernames.length) * 100)
      emit(job, 'progress', {
        progress: job.progress,
        username,
        message: failure.error,
        result: failure,
      })
    }

    if (index < job.usernames.length - 1) {
      await delay(1000)
    }
  }

  job.completed = true
  job.progress = 100
  emit(job, 'complete', {
    jobId: job.id,
    results: job.results,
    progress: job.progress,
  })
}

export function createScrapeRouter() {
  const router = express.Router()

  router.use('/scrape', apiRateLimiter)

  router.get('/scrape/:username', async (request, response, next) => {
    try {
      const result = await scrapeCodechefProfile(request.params.username)
      response.json(result)
    } catch (error) {
      next(error)
    }
  })

  router.post('/scrape/batch', async (request, response) => {
    const usernames = Array.isArray(request.body.usernames) ? request.body.usernames.filter(Boolean) : []

    if (!usernames.length) {
      return response.status(400).json({ message: 'usernames[] is required.' })
    }

    const job = createJob(usernames)
    response.status(202).json({ jobId: job.id })
    setTimeout(() => {
      void runJob(job)
    }, 150)
  })

  router.get('/scrape/jobs/:jobId/stream', (request, response) => {
    const job = jobs.get(request.params.jobId)
    if (!job) {
      response.status(404).end()
      return
    }

    response.setHeader('Content-Type', 'text/event-stream')
    response.setHeader('Cache-Control', 'no-cache')
    response.setHeader('Connection', 'keep-alive')
    response.flushHeaders?.()
    response.write(`event: progress\ndata: ${JSON.stringify({ progress: job.progress, username: job.currentUsername, message: 'Job connected.' })}\n\n`)

    job.subscribers.add(response)

    const heartbeat = setInterval(() => {
      response.write(': heartbeat\n\n')
    }, 15000)

    request.on('close', () => {
      clearInterval(heartbeat)
      job.subscribers.delete(response)
    })
  })

  router.post('/scrape/jobs/:jobId/cancel', (request, response) => {
    const job = jobs.get(request.params.jobId)
    if (!job) {
      return response.status(404).json({ message: 'Job not found.' })
    }

    job.cancelled = true
    job.completed = true
    emit(job, 'complete', {
      jobId: job.id,
      results: job.results,
      progress: job.progress,
      cancelled: true,
    })

    response.json({ ok: true })
  })

  router.get('/scrape/jobs/:jobId', (request, response) => {
    const job = jobs.get(request.params.jobId)
    if (!job) {
      return response.status(404).json({ message: 'Job not found.' })
    }

    response.json({
      jobId: job.id,
      progress: job.progress,
      currentUsername: job.currentUsername,
      completed: job.completed,
      cancelled: job.cancelled,
      results: job.results,
    })
  })

  return router
}