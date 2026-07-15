import express from 'express'
import cors from 'cors'
import { createScrapeRouter } from './routes/scrape.js'

const app = express()
const port = Number(process.env.PORT || 3001)

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_request, response) => {
  response.json({ ok: true, service: 'codechef-tracker-server' })
})

app.use('/api', createScrapeRouter())

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({
    message: error.message || 'Unexpected server error.',
  })
})

app.listen(port, () => {
  console.log(`CodeChef tracker server listening on port ${port}`)
})

export default app