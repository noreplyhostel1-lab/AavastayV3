export async function withRetry(fn, retries = 2, delayMs = 400) {
  let lastError
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (attempt >= retries) break
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }
  }
  throw lastError
}
