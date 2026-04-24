// gateway/src/middleware/rateLimit.ts
import rateLimit from 'express-rate-limit'
import { config } from '../config'

export const limiter = rateLimit({
	windowMs: config.rateLimit.windowMs,
	max: config.rateLimit.max,
	message: {
		success: false,
		error: 'Too many requests, please try again later.',
	},
	standardHeaders: true,
	legacyHeaders: false,
})
