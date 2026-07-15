import rateLimit from 'express-rate-limit'

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
})

export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}