'use client'

import { useCallback, useState } from 'react'
import { getApiUrl } from '../client'

interface UseApiOptions {
	onSuccess?: (data: any) => void
	onError?: (error: Error) => void
}

export function useApi(options?: UseApiOptions) {
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<Error | null>(null)

	const fetchApi = useCallback(
		async <T>(endpoint: string, fetchOptions?: RequestInit): Promise<T | null> => {
			setLoading(true)
			setError(null)

			try {
				const url = getApiUrl(endpoint)
				const response = await fetch(url, fetchOptions)

				if (!response.ok) {
					throw new Error(`HTTP ${response.status}`)
				}

				const data = await response.json()
				options?.onSuccess?.(data)
				return data
			} catch (err) {
				const error = err as Error
				setError(error)
				options?.onError?.(error)
				return null
			} finally {
				setLoading(false)
			}
		},
		[options]
	)

	return { fetchApi, loading, error }
}
