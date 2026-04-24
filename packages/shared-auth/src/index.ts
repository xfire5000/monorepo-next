// packages/shared-auth/src/index.ts
import { headers } from 'next/headers'

export interface User {
	id: string
	email: string
	role: string
	permissions: string[]
}

export async function getCurrentUser(): Promise<User | null> {
	const headersList = await headers()

	const userId = headersList.get('x-user-id')
	if (!userId) return null

	return {
		id: userId,
		email: headersList.get('x-user-email') || '',
		role: headersList.get('x-user-role') || 'user',
		permissions: JSON.parse(headersList.get('x-user-permissions') || '[]'),
	}
}

export async function requireAuth(): Promise<User> {
	const user = await getCurrentUser()
	if (!user) {
		throw new Error('Unauthorized')
	}
	return user
}

export async function hasPermission(permission: string): Promise<boolean> {
	const user = await getCurrentUser()
	if (!user) return false
	return user.permissions.includes(permission) || user.role === 'admin'
}
