import { useRef, useState } from 'react'

export function useFetchStats() {
  const [isFetching, setIsFetching] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentUsername, setCurrentUsername] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const cancelRef = useRef(null)

  async function startFetch(usernames, callbacks = {}) {
    if (!usernames.length) {
      return
    }

    setIsFetching(true)
    setProgress(0)
    setCurrentUsername(usernames[0])
    setStatusMessage('Starting batch request...')

    const controller = new AbortController()
    cancelRef.current = controller

    try {
      const response = await fetch('/api/scrape/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ usernames }),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error('Unable to start the batch scrape job.')
      }

      const payload = await response.json()
      const eventSource = new EventSource(`/api/scrape/jobs/${payload.jobId}/stream`)

      eventSource.addEventListener('progress', (event) => {
        const data = JSON.parse(event.data)
        setProgress(data.progress)
        setCurrentUsername(data.username || '')
        setStatusMessage(data.message || 'Fetching profile...')
        callbacks.onProgress?.(data)
      })

      eventSource.addEventListener('complete', (event) => {
        const data = JSON.parse(event.data)
        setProgress(100)
        setStatusMessage('Batch complete.')
        setIsFetching(false)
        eventSource.close()
        callbacks.onComplete?.(data)
      })

      eventSource.addEventListener('error', (event) => {
        const detail = event?.data ? JSON.parse(event.data) : null
        const message = detail?.message || 'The scrape stream stopped unexpectedly.'
        setIsFetching(false)
        setStatusMessage(message)
        eventSource.close()
        callbacks.onError?.(new Error(message))
      })

      cancelRef.current = {
        abort: () => {
          eventSource.close()
          fetch(`/api/scrape/jobs/${payload.jobId}/cancel`, { method: 'POST' }).catch(() => {})
        },
      }
    } catch (error) {
      setIsFetching(false)
      setStatusMessage(error.message)
      callbacks.onError?.(error)
    }
  }

  function cancelFetch() {
    cancelRef.current?.abort?.()
    setIsFetching(false)
    setStatusMessage('Cancelled by user.')
  }

  return {
    isFetching,
    progress,
    currentUsername,
    statusMessage,
    startFetch,
    cancelFetch,
  }
}