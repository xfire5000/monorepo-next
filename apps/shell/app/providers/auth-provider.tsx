// apps/shell/app/providers/auth-provider.tsx
'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

interface User {
	id: string
	name: string
	email: string
	role: string
	permissions: string[]
	subsystems: string[]
}

interface AuthContextType {
	user: User | null
	token: string | null
	login: (email: string, password: string) => Promise<void>
	logout: () => void
	isLoading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)
const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:8080'

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null)
	const [token, setToken] = useState<string | null>(null)
	const [isLoading, setIsLoading] = useState(true)

	const validateToken = async (storedToken: string) => {
		try {
			const response = await fetch(`${GATEWAY_URL}/api/auth/validate`, {
				headers: { Authorization: `Bearer ${storedToken}` },
			})

			if (response.ok) {
				const data = await response.json()
				setUser(data.user)
				setToken(storedToken)
			} else {
				localStorage.removeItem('auth_token')
			}
		} catch (error) {
			console.error('Token validation failed:', error)
		} finally {
			setIsLoading(false)
		}
	}

	useEffect(() => {
		const storedToken = localStorage.getItem('auth_token')
		if (storedToken) {
			Promise.resolve(() => validateToken(storedToken))
		} else {
			Promise.resolve(() => setIsLoading(false))
		}
	}, [])

	const login = async (email: string, password: string) => {
		const response = await fetch(`${GATEWAY_URL}/api/auth/login`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password }),
		})

		if (!response.ok) {
			const error = await response.json()
			throw new Error(error.error || 'Login failed')
		}

		const data = await response.json()
		setUser(data.user)
		setToken(data.token)
		localStorage.setItem('auth_token', data.token)
	}

	const logout = () => {
		setUser(null)
		setToken(null)
		localStorage.removeItem('auth_token')
		window.location.href = '/login'
	}

	return (
		<AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
			{children}
		</AuthContext.Provider>
	)
}

export const useAuth = () => {
	const context = useContext(AuthContext)
	if (!context) throw new Error('useAuth must be used within AuthProvider')
	return context
}
