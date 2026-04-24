// packages/shared-openapi/src/client.ts
'use client'

import createClient from 'openapi-fetch'
import type { paths } from './types'

export const apiClient = createClient<paths>({
	baseUrl: process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:8080',
})

export const authApi = {
	login: (email: string, password: string) =>
		apiClient.POST('/api/auth/login', {
			body: { email, password },
		}),

	validate: () => apiClient.GET('/api/auth/validate'),

	logout: () => apiClient.POST('/api/auth/logout'),
}

export type ApiResponse<T> = {
	success: boolean
	data?: T
	error?: string
}

export type { paths }
