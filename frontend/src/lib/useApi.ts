import { useCallback, useEffect, useState } from "react"

interface Result<T> {
  key: string
  data: T | null
  error: string | null
}

/**
 * Runs `load` whenever `deps` change and tracks loading / error / data.
 * Each request is tagged with a key built from `deps`; a response that arrives after the deps
 * have moved on is dropped, so a slow old request can never overwrite a newer one.
 */
export function useApi<T>(load: () => Promise<T>, deps: unknown[]) {
  const [reloadCount, setReloadCount] = useState(0)
  const key = JSON.stringify([...deps, reloadCount])
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    let stale = false
    load().then(
      (data) => !stale && setResult({ key, data, error: null }),
      (e: Error) => !stale && setResult({ key, data: null, error: e.message }),
    )
    return () => {
      stale = true
    }
    // `key` already captures every input of `load`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const reload = useCallback(() => setReloadCount((n) => n + 1), [])
  const done = result?.key === key

  return {
    data: result?.data ?? null, // keeps the previous data on screen while reloading
    error: done ? result.error : null,
    loading: !done,
    reload,
  }
}
