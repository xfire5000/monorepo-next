// gateway/src/middleware/auth.ts
import { NextFunction, Request, Response } from 'express'
import { config } from '../config'
import { TokenPayload, extractTokenFromHeader, verifyToken } from '../utils/token'

declare global {
	namespace Express {
		interface Request {
			user?: TokenPayload
		}
	}
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
	// بررسی مسیرهای عمومی
	if (config.publicPaths.some((path) => req.path.startsWith(path))) {
		return next()
	}

	// استخراج توکن
	const token = extractTokenFromHeader(req.headers.authorization)

	if (!token) {
		return res.status(401).json({
			success: false,
			error: 'No token provided. Please login first.',
		})
	}

	// اعتبارسنجی توکن
	const user = verifyToken(token)

	if (!user) {
		return res.status(401).json({
			success: false,
			error: 'Invalid or expired token. Please login again.',
		})
	}

	// بررسی دسترسی به زیرسیستم مقصد
	const targetSubsystem = req.params.subsystem || extractSubsystemFromPath(req.path)

	if (
		targetSubsystem &&
		(Array.isArray(targetSubsystem)
			? !user.subsystems.some((item) => user.subsystems.includes(item))
			: !user.subsystems.includes(targetSubsystem)) &&
		user.role !== 'admin'
	) {
		return res.status(403).json({
			success: false,
			error: `Access denied to ${targetSubsystem}. You don't have permission.`,
		})
	}

	req.user = user
	next()
}

function extractSubsystemFromPath(path: string): string | null {
	// مثال: /subsystem1/api/users -> subsystem1
	const match = path.match(/^\/([^/]+)/)
	return match ? match[1] : null
}
