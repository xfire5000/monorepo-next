#!/usr/bin/env node

const fs = require('fs')
const path = require('path')
const readline = require('readline')
const { execSync } = require('child_process')

// Colors for console output
const colors = {
	reset: '\x1b[0m',
	bright: '\x1b[1m',
	green: '\x1b[32m',
	red: '\x1b[31m',
	yellow: '\x1b[33m',
	blue: '\x1b[34m',
	cyan: '\x1b[36m',
}

function log(message, color = 'reset') {
	console.log(`${colors[color]}${message}${colors.reset}`)
}

function logError(message) {
	log(`❌ ${message}`, 'red')
}

function logSuccess(message) {
	log(`✅ ${message}`, 'green')
}

function logInfo(message) {
	log(`ℹ️ ${message}`, 'cyan')
}

function logWarning(message) {
	log(`⚠️ ${message}`, 'yellow')
}

// Setup readline for user input
const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout,
})

function question(prompt) {
	return new Promise((resolve) => {
		rl.question(prompt, resolve)
	})
}

// Read Shell package.json to get versions
function getShellVersions() {
	const shellPackagePath = path.join(__dirname, '..', 'apps', 'shell', 'package.json')

	if (!fs.existsSync(shellPackagePath)) {
		logError('Shell app not found! Please create the Shell project first.')
		process.exit(1)
	}

	const shellPackage = JSON.parse(fs.readFileSync(shellPackagePath, 'utf-8'))

	return {
		next: shellPackage.dependencies?.next || '^16.2.4',
		react: shellPackage.dependencies?.react || '^19.2.4',
		'react-dom': shellPackage.dependencies?.['react-dom'] || '^19.2.4',
		typescript: shellPackage.devDependencies?.typescript || '^5',
		'@types/react': shellPackage.devDependencies?.['@types/react'] || '^19',
		'@types/react-dom': shellPackage.devDependencies?.['@types/react-dom'] || '^19',
		'@types/node': shellPackage.devDependencies?.['@types/node'] || '^20',
		tailwindcss: shellPackage.devDependencies?.tailwindcss || '^4',
	}
}

// Calculate next available port
function getNextPort() {
	const appsDir = path.join(__dirname, '..', 'apps')
	if (!fs.existsSync(appsDir)) return 3001

	const existingApps = fs.readdirSync(appsDir).filter((name) => {
		const appPath = path.join(appsDir, name)
		return fs.statSync(appPath).isDirectory() && (name.startsWith('subsystem') || name === 'shell')
	})

	// Find used ports by reading package.json scripts
	const usedPorts = existingApps
		.map((app) => {
			const packagePath = path.join(appsDir, app, 'package.json')
			if (fs.existsSync(packagePath)) {
				const content = JSON.parse(fs.readFileSync(packagePath, 'utf-8'))
				const devScript = content.scripts?.dev || ''
				const portMatch = devScript.match(/-p (\d+)/)
				if (portMatch) return parseInt(portMatch[1])
			}
			return null
		})
		.filter(Boolean)

	// Find next available port (starting from 3001)
	let port = 3001
	while (usedPorts.includes(port)) {
		port++
	}
	return port
}

// Generate basePath from subsystem name
function getBasePath(subsystemName) {
	// Convert subsystem3 to /subsystem3
	return `/${subsystemName}`
}

// Create next.config.ts file for Multi-Zones
function createNextConfig(subsystemName, port, versions) {
	const basePath = getBasePath(subsystemName)

	return `import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Multi-Zones configuration
  basePath: '${basePath}',

  // Optimize RAM usage
  output: 'standalone',

  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Optional: Add rewrites if needed for internal API calls
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8080/api/:path*', // API Gateway
      },
    ]
  },

	turbopack: {
		debugIds: true,
	},
}

export default nextConfig
`
}

// Create package.json file
function createPackageJson(subsystemName, port, versions) {
	return {
		name: subsystemName,
		version: '0.1.0',
		private: true,
		scripts: {
			dev: `next dev -p ${port}`,
			build: 'next build',
			start: 'next start',
			lint: 'next lint',
			typecheck: 'tsc --noEmit',
		},
		dependencies: {
			'@repo/shared-auth': 'workspace:*',
			'@repo/shared-config': 'workspace:*',
			'@repo/shared-openapi': 'workspace:*',
			'@repo/shared-types': 'workspace:*',
			'@repo/shared-ui': 'workspace:*',
			next: versions.next,
			react: versions.react,
			'react-dom': versions['react-dom'],
		},
		devDependencies: {
			'@tailwindcss/postcss': '^4',
			'@types/node': versions['@types/node'],
			'@types/react': versions['@types/react'],
			'@types/react-dom': versions['@types/react-dom'],
			eslint: '^9',
			'eslint-config-next': versions.next,
			tailwindcss: versions.tailwindcss,
			typescript: versions.typescript,
		},
	}
}

function createProxy(subsystemName) {
	return `// apps/${subsystemName}/src/proxy.ts
import { NextRequest, NextResponse } from 'next/server'

export function proxy(request: NextRequest) {
  // Read headers gateway
  const userId = request.headers.get('x-user-id')
  const userEmail = request.headers.get('x-user-email')
  const userRole = request.headers.get('x-user-role')
  const userPermissions = request.headers.get('x-user-permissions')

  // Is Authenticated
  const requestHeaders = new Headers(request.headers)

  if (userId) {
    requestHeaders.set('x-user-id', userId)
    requestHeaders.set('x-user-email', userEmail || '')
    requestHeaders.set('x-user-role', userRole || 'user')
    requestHeaders.set('x-user-permissions', userPermissions || '[]')
  }

  // Continue with extended headers
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}`
}

function createApiGatewayRoute(subsystemName) {
	return `// apps/${subsystemName}/app/api/data/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, hasPermission } from '@repo/shared-auth'

export async function GET(request: NextRequest) {
  const user = await getCurrentUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const canView = await hasPermission('view_data')
  if (!canView) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({
    message: 'Data retrieved successfully',
    user: { id: user.id, email: user.email }
  })
}`
}

// Create layout.tsx file with App Router support
function createLayout(subsystemName) {
	const basePath = getBasePath(subsystemName)

	return `import type { Metadata } from 'next'
	import '@repo/shared-ui/styles'
	import './globals.css'
import { RootProvider } from '@repo/shared-ui/client'

export const metadata: Metadata = {
  title: '${subsystemName} - Enterprise System',
  description: 'Micro-frontend subsystem with Next.js 16 Multi-Zones',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-gray-50">
        <RootProvider direction="rtl">
          {children}
        </RootProvider>
      </body>
    </html>
  )
}
`
}

// Create dashboard page
function createDashboardPage(subsystemName) {
	const basePath = getBasePath(subsystemName)

	return `'use client'

import { useState, useEffect } from 'react'
// import { getCurrentUser, hasPermission } from '@repo/shared-auth'

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true)

	// const user = await getCurrentUser()
  // const canExport = await hasPermission('export_data')

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => setIsLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="bg-linear-to-r from-blue-500 to-indigo-600 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Dashboard ${subsystemName}</h1>
        <p className="opacity-90">
          Micro-frontend subsystem built with Next.js 16 Multi-Zones architecture
        </p>
        <div className="mt-4 flex gap-2">
          <span className="bg-white/20 px-3 py-1 rounded-full text-sm">Next.js 16</span>
          <span className="bg-white/20 px-3 py-1 rounded-full text-sm">App Router</span>
          <span className="bg-white/20 px-3 py-1 rounded-full text-sm">Turbopack</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-600">Status</h3>
            <span className="text-2xl">✅</span>
          </div>
          <p className="text-green-600 font-bold text-lg">Active</p>
          <p className="text-sm text-gray-400 mt-2">Subsystem created successfully</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-600">Version</h3>
            <span className="text-2xl">📦</span>
          </div>
          <p className="text-blue-600 font-bold text-lg">v1.0.0</p>
          <p className="text-sm text-gray-400 mt-2">Next.js 16 + Multi-Zones</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-600">Architecture</h3>
            <span className="text-2xl">🏗️</span>
          </div>
          <p className="text-purple-600 font-bold text-lg">Multi-Zones</p>
          <p className="text-sm text-gray-400 mt-2">Low RAM consumption</p>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-3">
          <span className="text-2xl">ℹ️</span>
          <div>
            <h3 className="font-bold text-blue-800 mb-1">Subsystem Information</h3>
            <p className="text-blue-700 text-sm">
              This subsystem runs independently on its own port and is accessed via{' '}
              <code className="bg-blue-100 px-1 rounded">${basePath}</code> route.
              No Module Federation needed - uses Next.js native Multi-Zones!
            </p>
          </div>
        </div>
      </div>

      {/* Features List */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h2 className="text-lg font-bold text-gray-800 mb-4">✨ Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <span className="text-green-500">✓</span>
            <span>Independent deployment</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-green-500">✓</span>
            <span>Low RAM usage (~50MB per subsystem)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-green-500">✓</span>
            <span>Next.js 16 App Router support</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-green-500">✓</span>
            <span>Turbopack enabled</span>
          </div>
        </div>
      </div>
    </div>
  )
}
`
}

// Create globals.css file
function createGlobalsCss() {
	return `@import 'tailwindcss'

@theme {
  --font-sans: var(--font-geist-sans)
  --font-mono: var(--font-geist-mono)
}

:root {
  --background: #ffffff
  --foreground: #171717
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a
    --foreground: #ededed
  }
}

body {
  color: var(--foreground)
  background: var(--background)
  font-family: Arial, Helvetica, sans-serif
}
`
}

function createNextEnvTs() {
	return `/// <reference types="next" />
/// <reference types="next/image-types/global" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
`
}

function createEslintConfig() {
	return `import { defineConfig } from 'eslint/config'
import nextPlugin from '@next/eslint-plugin-next'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'

export default defineConfig([
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
      },
    },
    plugins: {
      '@next/next': nextPlugin,
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      'react/no-unescaped-entities': 'off',
      '@next/next/no-page-custom-font': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'out/**', 'dist/**'],
  },
])
`
}

function gitIgnore() {
	return `# dependencies
/node_modules
/.pnp
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/versions

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# env files
.env*
.env.local
.env.*.local

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
`
}

// Create postcss.config.mjs file
function createPostcssConfig() {
	return `const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
`
}

// Create tsconfig.json file
function createTsConfig() {
	return `{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts",
		"../../types/**/*.d.ts"
  ],
  "exclude": ["node_modules"]
}
`
}

// Update Shell rewrites to add new subsystem
function updateShellRewrites(subsystemName, port) {
	const shellConfigPath = path.join(__dirname, '..', 'apps', 'shell', 'next.config.ts')
	const basePath = getBasePath(subsystemName)

	if (!fs.existsSync(shellConfigPath)) {
		logWarning('Shell next.config.ts not found! Please add the rewrite manually.')
		return false
	}

	let content = fs.readFileSync(shellConfigPath, 'utf-8')
	const newRewrite = `      {
        source: '${basePath}/:path*',
        destination: 'http://localhost:${port}${basePath}/:path*',
      },`

	// Check if rewrite already exists
	if (content.includes(`'${basePath}/:path*'`)) {
		logWarning(`Rewrite for ${basePath} already exists in Shell.`)
		return false
	}

	// Find rewrites array and add new rewrite
	const rewritesMatch = content.match(/rewrites\(\)\s*\{\s*return\s*\[\s*([\s\S]*?)\s*\]\s*\}/)
	if (rewritesMatch) {
		const newContent = content.replace(
			/(rewrites\(\)\s*\{\s*return\s*\[\s*)([\s\S]*?)(\s*\]\s*\})/,
			(match, open, body, close) => {
				return `${open}${body}${newRewrite}\n    ${close}`
			}
		)
		fs.writeFileSync(shellConfigPath, newContent)
		logSuccess(`Rewrite for ${basePath} added to Shell.`)
		return true
	}

	// If rewrites don't exist, create the whole function
	const rewritesFunction = `
  async rewrites() {
    return [${newRewrite}
    ]
  },`

	// Insert before the last export
	const newContent = content.replace(/(const nextConfig.*?{)/, `$1${rewritesFunction}`)
	fs.writeFileSync(shellConfigPath, newContent)
	logSuccess(`Rewrites function created and ${basePath} added to Shell.`)
	return true
}

// Main function
async function main() {
	log('\n🚀 Next.js 16 Multi-Zones Subsystem Creator', 'bright')
	log('═══════════════════════════════════════════════════════════════\n', 'bright')
	logInfo('Architecture: Multi-Zones (No Module Federation needed)')
	logInfo('Benefits: Low RAM, App Router support, Turbopack enabled\n')

	// Get subsystem name
	let subsystemName = await question('📁 Subsystem name (e.g., subsystem1): ')
	subsystemName = subsystemName.trim().toLowerCase()

	if (!subsystemName) {
		logError('Subsystem name cannot be empty!')
		rl.close()
		process.exit(1)
	}

	if (!/^[a-z][a-z0-9]*$/.test(subsystemName)) {
		logError(
			'Subsystem name must start with a letter and contain only lowercase letters and numbers!'
		)
		rl.close()
		process.exit(1)
	}

	// Check if subsystem already exists
	const subsystemPath = path.join(__dirname, '..', 'apps', subsystemName)
	if (fs.existsSync(subsystemPath)) {
		logError(`Subsystem ${subsystemName} already exists!`)
		rl.close()
		process.exit(1)
	}

	// Get versions from Shell
	logInfo('Reading versions from Shell project...')
	const versions = getShellVersions()
	logSuccess('Versions retrieved successfully.')

	// Calculate port
	const port = getNextPort()
	const basePath = getBasePath(subsystemName)
	logInfo(`Suggested port: ${port}`)
	logInfo(`Base path: ${basePath}`)

	const usePort = await question(`Use port ${port}? (yes/no): `)
	const finalPort =
		usePort.toLowerCase() === 'yes' ? port : parseInt(await question('Enter custom port: '))

	log('\n📦 Creating subsystem...\n')

	// Create directories
	const appDir = path.join(subsystemPath, 'app')
	const dashboardDir = path.join(subsystemPath, 'app', 'dashboard')
	const apiDir = path.join(subsystemPath, 'app', 'api')
	const dataDir = path.join(apiDir, 'data')

	fs.mkdirSync(appDir, { recursive: true })
	fs.mkdirSync(dashboardDir, { recursive: true })
	fs.mkdirSync(apiDir, { recursive: true })
	fs.mkdirSync(dataDir, { recursive: true })

	// Create files
	fs.writeFileSync(
		path.join(subsystemPath, 'next.config.ts'),
		createNextConfig(subsystemName, finalPort, versions)
	)
	fs.writeFileSync(
		path.join(subsystemPath, 'package.json'),
		JSON.stringify(createPackageJson(subsystemName, finalPort, versions), null, 2)
	)
	fs.writeFileSync(path.join(subsystemPath, 'tsconfig.json'), createTsConfig())
	fs.writeFileSync(path.join(subsystemPath, 'postcss.config.mjs'), createPostcssConfig())
	fs.writeFileSync(path.join(subsystemPath, 'next-env.d.ts'), createNextEnvTs())
	fs.writeFileSync(path.join(subsystemPath, 'proxy.ts'), createProxy(subsystemName))
	fs.writeFileSync(path.join(dataDir, 'route.ts'), createApiGatewayRoute(subsystemName))
	fs.writeFileSync(path.join(subsystemPath, '.gitignore'), gitIgnore())
	fs.writeFileSync(path.join(subsystemPath, 'eslint.config.mjs'), createEslintConfig())
	fs.writeFileSync(path.join(subsystemPath, 'app', 'globals.css'), createGlobalsCss())
	fs.writeFileSync(path.join(subsystemPath, 'app', 'layout.tsx'), createLayout(subsystemName))
	fs.writeFileSync(path.join(dashboardDir, 'page.tsx'), createDashboardPage(subsystemName))

	logSuccess(`Subsystem ${subsystemName} created successfully!`)
	logInfo(`Path: apps/${subsystemName}`)
	logInfo(`Port: ${finalPort}`)
	logInfo(`Base path: ${basePath}`)

	// Update Shell rewrites
	log('\n🔗 Adding route to Shell (Multi-Zones)...')
	updateShellRewrites(subsystemName, finalPort)
	updateGatewayConfig(subsystemName, finalPort)

	// Install dependencies
	log('\n📥 Installing dependencies...')
	try {
		execSync(`cd apps/${subsystemName} && pnpm install`, { stdio: 'inherit' })
		logSuccess('Dependencies installed successfully.')
	} catch (error) {
		logWarning('Failed to install dependencies. Please run manually:')
		logInfo(`cd apps/${subsystemName} && pnpm install`)
	}

	// Final instructions
	log('\n═══════════════════════════════════════════════════════════════', 'bright')
	log('🎉 Subsystem created successfully with Multi-Zones architecture!', 'green')
	log('\n🔧 Next steps:')
	log(`   1. Run the subsystem: cd apps/${subsystemName} && pnpm dev`)
	log(`   2. Run the Shell: cd apps/shell && pnpm dev`)
	log(`   3. Access at: http://localhost:3000${basePath}/dashboard`)
	log(`\n📖 Multi-Zones Benefits:`)
	log(`   - ✅ App Router support`)
	log(`   - ✅ Turbopack enabled`)
	log(`   - ✅ Low RAM usage (~50-100MB per subsystem)`)
	log(`   - ✅ Independent deployment`)
	log(`   - ✅ No Module Federation needed`)
	log('═══════════════════════════════════════════════════════════════\n', 'bright')

	rl.close()
}

// Update Gateway config to include new subsystem
function updateGatewayConfig(subsystemName, port) {
	const gatewayConfigPath = path.join(__dirname, '..', 'gateway', 'src', 'config', 'index.ts')

	// Gateway config به صورت خودکار از فایل سیستم می‌خواند
	// بنابراین نیازی به تغییر دستی نیست
	logInfo(`Gateway will automatically discover ${subsystemName} on next restart`)

	// Optional: Write to a .env file for the gateway
	const envPath = path.join(__dirname, '..', 'gateway', '.env')
	if (fs.existsSync(envPath)) {
		let envContent = fs.readFileSync(envPath, 'utf-8')
		const envVar = `${subsystemName.toUpperCase()}_URL=http://localhost:${port}`
		if (!envContent.includes(envVar)) {
			fs.appendFileSync(envPath, `\n${envVar}`)
			logSuccess(`Added ${envVar} to gateway/.env`)
		}
	}
}

// Run the script
main().catch((error) => {
	logError(`Error: ${error.message}`)
	rl.close()
	process.exit(1)
})
