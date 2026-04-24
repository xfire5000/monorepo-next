// gateway/src/routes/auth.ts
import { Request, Response, Router } from 'express'
import { apiFetch, apiPost } from '@repo/shared-config/server'
import { TokenPayload, generateToken } from '../utils/token'

const router = Router()

router.post('/login', async (req: Request, res: Response) => {
	const { email, password } = req.body

	try {
		const csharpResponse = await apiPost<{
			success: boolean
			user: {
				id: string
				email: string
				name: string
				role: string
				permissions: string[]
				subsystems: string[]
			}
		}>('/api/auth/login', { email, password })

		if (!csharpResponse.success) {
			return res.status(401).json({
				success: false,
				error: 'Invalid email or password',
			})
		}

		const { user } = csharpResponse

		const userPayload: TokenPayload = {
			userId: user.id,
			email: user.email,
			name: user.name,
			role: user.role,
			permissions: user.permissions || ['*'],
			subsystems: user.subsystems || ['shell', 'subsystem1', 'subsystem2'],
		}

		const token = generateToken(userPayload)

		res.json({
			success: true,
			token,
			user: {
				id: userPayload.userId,
				email: userPayload.email,
				name: userPayload.name,
				role: userPayload.role,
			},
		})
	} catch (error) {
		console.error('Login error:', error)
		res.status(500).json({
			success: false,
			error: 'Gateway error: Unable to reach authentication service',
		})
	}
})

router.get('/validate', async (req: Request, res: Response) => {
	const authHeader = req.headers.authorization

	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return res.status(401).json({
			success: false,
			error: 'No token provided',
		})
	}

	const token = authHeader.substring(7)

	try {
		const response = await apiFetch<{
			success: boolean
			user: {
				id: string
				email: string
				name: string
				role: string
				permissions: string[]
				subsystems: string[]
			}
		}>('/api/auth/validate', {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		})

		if (!response.success) {
			return res.status(401).json({
				success: false,
				error: 'Invalid or expired token',
			})
		}

		req.user = {
			userId: response.user.id,
			email: response.user.email,
			name: response.user.name,
			role: response.user.role,
			permissions: response.user.permissions,
			subsystems: response.user.subsystems,
		}

		res.json({
			success: true,
			user: req.user,
		})
	} catch (error) {
		console.error('Validation error:', error)
		res.status(500).json({
			success: false,
			error: 'Gateway error: Unable to validate token',
		})
	}
})

router.post('/refresh', async (req: Request, res: Response) => {
	const authHeader = req.headers.authorization

	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return res.status(401).json({
			success: false,
			error: 'No token provided',
		})
	}

	const token = authHeader.substring(7)

	try {
		const response = await apiPost<{
			success: boolean
			token: string
		}>(
			'/api/auth/refresh',
			{},
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		)

		if (!response.success) {
			return res.status(401).json({
				success: false,
				error: 'Unable to refresh token',
			})
		}

		res.json({
			success: true,
			token: response.token,
		})
	} catch (error) {
		console.error('Refresh error:', error)
		res.status(500).json({
			success: false,
			error: 'Gateway error: Unable to refresh token',
		})
	}
})

router.post('/logout', async (req: Request, res: Response) => {
	const authHeader = req.headers.authorization

	if (authHeader && authHeader.startsWith('Bearer ')) {
		const token = authHeader.substring(7)

		try {
			await apiFetch('/api/auth/logout', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${token}`,
				},
			})
		} catch (error) {
			console.warn('Logout notification to C# failed:', error)
		}
	}

	res.json({
		success: true,
		message: 'Logged out successfully',
	})
})

export default router
