// packages/shared-config/src/server.ts

export const serverConfig = {
	api: {
		baseUrl: process.env.GATEWAY_BACKEND_C_SHARP_URL || 'http://localhost:5000',
		timeout: parseInt(process.env.GATEWAY_API_TIMEOUT || '30000'),
		retryCount: parseInt(process.env.GATEWAY_API_RETRY_COUNT || '3'),
	},
	auth: {
		jwtSecret: process.env.JWT_SECRET || 'your-super-secret-key',
		jwtExpiresIn: '24h',
	},
}

export async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
	const url = `${serverConfig.api.baseUrl}${endpoint}`

	let lastError: Error | null = null

	for (let i = 0; i < serverConfig.api.retryCount; i++) {
		try {
			const controller = new AbortController()
			const timeoutId = setTimeout(() => controller.abort(), serverConfig.api.timeout)

			const response = await fetch(url, {
				...options,
				headers: {
					'Content-Type': 'application/json',
					...options?.headers,
				},
				signal: controller.signal,
			})

			clearTimeout(timeoutId)

			if (!response.ok) {
				throw new Error(`API Error: ${response.status} - ${response.statusText}`)
			}

			return await response.json()
		} catch (error) {
			lastError = error as Error
			console.error(`API fetch attempt ${i + 1} failed:`, lastError.message)

			if (i < serverConfig.api.retryCount - 1) {
				await new Promise((resolve) => setTimeout(resolve, Math.pow(2, i) * 1000))
			}
		}
	}

	throw new Error(`API failed after ${serverConfig.api.retryCount} attempts: ${lastError?.message}`)
}

export async function apiPost<T>(endpoint: string, body: any, options?: RequestInit): Promise<T> {
	return apiFetch<T>(endpoint, {
		method: 'POST',
		body: JSON.stringify(body),
		...options,
	})
}

export async function apiPut<T>(endpoint: string, body: any, options?: RequestInit): Promise<T> {
	return apiFetch<T>(endpoint, {
		method: 'PUT',
		body: JSON.stringify(body),
		...options,
	})
}

export async function apiDelete<T>(endpoint: string, options?: RequestInit): Promise<T> {
	return apiFetch<T>(endpoint, {
		method: 'DELETE',
		...options,
	})
}
