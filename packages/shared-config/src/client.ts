// packages/shared-config/src/client.ts
'use client'

// ✅ به Gateway متصل شوید، نه مستقیم به C#
export const clientConfig = {
	api: {
		// Gateway URL
		baseUrl: process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:8080',
		timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000'),
	},
}

export function getApiUrl(endpoint: string): string {
	// endpoint باید با نام زیرسیستم شروع شود
	// مثال: /sub1/api/users
	return `${clientConfig.api.baseUrl}${endpoint}`
}

// تابع کمکی برای فراخوانی API از طریق Gateway
export async function fetchFromGateway<T>(endpoint: string, options?: RequestInit): Promise<T> {
	const url = getApiUrl(endpoint)
	const response = await fetch(url, {
		...options,
		headers: {
			'Content-Type': 'application/json',
			...options?.headers,
		},
	})

	if (!response.ok) {
		throw new Error(`API Error: ${response.status}`)
	}

	return response.json()
}
