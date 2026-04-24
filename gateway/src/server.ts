// gateway/src/server.ts
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { Options, createProxyMiddleware } from 'http-proxy-middleware'
import morgan from 'morgan'
import { config, getSubsystemNames, getSubsystemUrl } from './config'
import { authMiddleware } from './middleware/auth'
import { limiter } from './middleware/rateLimit'
import authRoutes from './routes/auth'

const app = express()

// Middleware
app.use(
	helmet({
		// (Content Security Policy)
		contentSecurityPolicy: {
			directives: {
				defaultSrc: ["'self'"],
				styleSrc: ["'self'", "'unsafe-inline'"],
				scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
				imgSrc: ["'self'", 'data:', 'https:'],
			},
		},
		// HSTS
		hsts: {
			maxAge: 31536000,
			includeSubDomains: true,
			preload: true,
		},
		xFrameOptions: { action: 'deny' },
		noSniff: true,
		xssFilter: true,
	})
)
app.use(
	cors({
		origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
		credentials: true,
	})
)
app.use(morgan('combined'))
app.use(express.json())
app.use(cookieParser())
app.use(limiter)

// مسیرهای عمومی
app.use('/api/auth', authRoutes)
app.get('/health', (req, res) => {
	res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// میدلور احراز هویت برای بقیه مسیرها
app.use(authMiddleware)

// پراکسی داینامیک به زیرسیستم‌ها
Object.entries(config.subsystems).forEach(([name, target]) => {
	const proxyOptions: Options = {
		target,
		changeOrigin: true,
		pathRewrite: {
			[`^/${name}`]: '',
		},
	}

	// اضافه کردن event handlers
	proxyOptions.on = {
		proxyReq: (proxyReq, req, res) => {
			// تزریق اطلاعات کاربر به هدرها
			if ((req as any).user) {
				const user = (req as any).user
				proxyReq.setHeader('X-User-Id', user.userId)
				proxyReq.setHeader('X-User-Email', user.email)
				proxyReq.setHeader('X-User-Role', user.role)
				proxyReq.setHeader('X-User-Permissions', JSON.stringify(user.permissions))
			}

			// تزریق توکن اصلی
			if (req.headers.authorization) {
				proxyReq.setHeader('Authorization', req.headers.authorization)
			}
		},
		error: (err, req, res) => {
			console.error(`Proxy error for ${name}:`, err)
			;(res as any).status(502).json({
				success: false,
				error: `Gateway error: Cannot reach ${name}`,
			})
		},
	}

	app.use(`/${name}`, createProxyMiddleware(proxyOptions))
})

// مدیریت مسیرهای ناموجود
app.use('/{*any}', (req, res) => {
	res.status(404).json({
		success: false,
		error: `Route ${req.method} ${req.path} not found`,
	})
})

// شروع سرور
app.listen(config.port, () => {
	console.log(`🚀 Gateway running on http://localhost:${config.port}`)
	console.log(`🔒 HSTS enabled`)
	console.log(`📋 Proxying ${getSubsystemNames().length} subsystems:`)
	getSubsystemNames().forEach((name) => {
		console.log(`   - /${name} → ${getSubsystemUrl(name)}`)
	})
})
