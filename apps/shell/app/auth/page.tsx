// apps/shell/app/page.tsx
'use client'

import { useState } from 'react'
import { useAuth } from '../providers/auth-provider'

export default function LoginPage() {
	const { login } = useAuth()
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')

	const handleSubmit = async (e: React.SubmitEvent) => {
		e.preventDefault()
		try {
			// فراخوانی Gateway برای لاگین
			await login(email, password)
			// پس از لاگین موفق، به داشبورد هدایت می‌شود
			window.location.href = 'http://localhost:8080/'
		} catch (error) {
			console.error('Login failed:', error)
		}
	}

	return (
		<form onSubmit={handleSubmit}>
			<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
			<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
			<button type="submit">Login</button>
		</form>
	)
}
