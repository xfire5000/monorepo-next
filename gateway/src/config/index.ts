// gateway/src/config/index.ts
import fs from 'fs'
import { SignOptions } from 'jsonwebtoken'
import path from 'path'

// ========== Backend C# Config ==========
interface IBackendConfig {
	csharp: {
		baseUrl: string
		authEndpoint: string
		validateEndpoint: string
		refreshEndpoint: string
		timeout: number
	}
}

// ========== Subsystems Config ==========
interface ISubsystemsConfig {
	shell: string
	[key: `subsystem${number}`]: string
	[key: string]: string
}

// ========== Rate Limit Config ==========
interface IRateLimitConfig {
	windowMs: number
	max: number
}

// ========== Main Config Interface ==========
interface IConfig {
	port: number
	jwtSecret: string
	jwtExpiresIn: SignOptions['expiresIn']
	backend: IBackendConfig
	subsystems: ISubsystemsConfig
	publicPaths: string[]
	rateLimit: IRateLimitConfig
}

// ========== Read subsystems from apps directory ==========
function readSubsystemsFromApps(): ISubsystemsConfig {
	const subsystems: ISubsystemsConfig = {
		shell: process.env.SHELL_URL || 'http://localhost:3000',
	}

	const appsDir = path.join(__dirname, '..', '..', '..', 'apps')

	if (!fs.existsSync(appsDir)) {
		console.warn(`⚠️ Apps directory not found at ${appsDir}`)
		return subsystems
	}

	const apps = fs.readdirSync(appsDir).filter((name) => {
		const appPath = path.join(appsDir, name)
		return fs.statSync(appPath).isDirectory() && name !== 'shell'
	})

	for (const appName of apps) {
		// خواندن پورت از فایل package.json
		const packageJsonPath = path.join(appsDir, appName, 'package.json')
		let port = 3001 // پورت پیش‌فرض

		if (fs.existsSync(packageJsonPath)) {
			try {
				const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'))
				const devScript = packageJson.scripts?.dev || ''
				const portMatch = devScript.match(/-p (\d+)/)
				if (portMatch) {
					port = parseInt(portMatch[1])
				}
			} catch (err) {
				console.warn(`⚠️ Could not read package.json for ${appName}`)
			}
		}

		// استفاده از متغیر محیطی اگر وجود داشته باشد
		const envUrl = process.env[`${appName.toUpperCase()}_URL`]
		const url = envUrl || `http://localhost:${port}`

		subsystems[appName] = url
		console.log(`📋 Discovered subsystem: ${appName} → ${url}`)
	}

	return subsystems
}

// ========== Generate subsystems config (dynamic) ==========
function generateSubsystemsConfig(): ISubsystemsConfig {
	// ابتدا از فایل سیستم بخوان
	const fsSubsystems = readSubsystemsFromApps()

	// اگر متغیر محیطی STATIC_SUBSYSTEMS وجود داشت، از آن استفاده کن
	if (process.env.STATIC_SUBSYSTEMS === 'true') {
		console.log('📋 Using static subsystems configuration from environment variables')
		return fsSubsystems
	}

	return fsSubsystems
}

// ========== Main Configuration ==========
export const config: IConfig = {
	// Server Config
	port: parseInt(process.env.GATEWAY_PORT || '8080'),
	jwtSecret: process.env.JWT_SECRET || 'your-super-secret-key-change-this',
	jwtExpiresIn: '24h',

	// Backend Config (C#)
	backend: {
		csharp: {
			baseUrl: process.env.CSHARP_API_URL || 'http://localhost:5000',
			authEndpoint: '/api/auth/login',
			validateEndpoint: '/api/auth/validate',
			refreshEndpoint: '/api/auth/refresh',
			timeout: parseInt(process.env.API_TIMEOUT || '30000'),
		},
	},

	// Subsystems (dynamically discovered)
	subsystems: generateSubsystemsConfig(),

	// Public paths (no authentication required)
	publicPaths: [
		'/api/auth/login',
		'/api/auth/register',
		'/api/auth/refresh',
		'/health',
		'/api/health',
	],

	// Rate limiting
	rateLimit: {
		windowMs: 15 * 60 * 1000, // 15 minutes
		max: 100, // maximum requests per windowMs
	},
}

// ========== Helper Functions ==========

// Get subsystem URL by name
export function getSubsystemUrl(name: string): string | undefined {
	return config.subsystems[name]
}

// Get all subsystem names
export function getSubsystemNames(): string[] {
	return Object.keys(config.subsystems)
}

// Check if a path is public
export function isPublicPath(path: string): boolean {
	return config.publicPaths.some((publicPath) => path.startsWith(publicPath))
}

// Get backend C# API URL
export function getBackendUrl(endpoint: string): string {
	return `${config.backend.csharp.baseUrl}${endpoint}`
}

// Reload subsystems configuration (for runtime updates)
export function reloadSubsystemsConfig(): ISubsystemsConfig {
	const newSubsystems = readSubsystemsFromApps()
	config.subsystems = newSubsystems
	console.log('🔄 Subsystems configuration reloaded')
	return newSubsystems
}

// ========== Validation ==========

// Validate required configuration
export function validateConfig(): void {
	const errors: string[] = []

	if (!config.jwtSecret || config.jwtSecret === 'your-super-secret-key-change-this') {
		errors.push(
			'JWT_SECRET is not set or using default value. Please set a secure secret in production!'
		)
	}

	if (!config.backend.csharp.baseUrl) {
		errors.push('CSHARP_API_URL is not set. Please configure your C# backend URL!')
	}

	if (Object.keys(config.subsystems).length === 0) {
		errors.push('No subsystems found! Please create at least one subsystem in apps/ directory.')
	}

	if (errors.length > 0) {
		console.error('❌ Configuration errors:')
		errors.forEach((err) => console.error(`   - ${err}`))
		if (process.env.NODE_ENV === 'production') {
			throw new Error('Invalid configuration')
		}
	} else {
		console.log('✅ Configuration validated successfully')
		console.log(`📋 Loaded ${Object.keys(config.subsystems).length} subsystems:`)
		Object.entries(config.subsystems).forEach(([name, url]) => {
			console.log(`   - ${name} → ${url}`)
		})
	}
}

// Export type for use in other files
export type { IBackendConfig, IConfig, IRateLimitConfig, ISubsystemsConfig }
