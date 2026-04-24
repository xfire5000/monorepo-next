// gateway/src/utils/token.ts
import jwt from 'jsonwebtoken'
import { config } from '../config'

export interface TokenPayload {
	userId: string
	email: string
	name: string
	role: string
	permissions: string[]
	subsystems: string[]
}

export function generateToken(payload: TokenPayload): string {
	return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
}

export function verifyToken(token: string): TokenPayload | null {
	try {
		return jwt.verify(token, config.jwtSecret) as TokenPayload
	} catch (error) {
		return null
	}
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return null
	}
	return authHeader.substring(7)
}
