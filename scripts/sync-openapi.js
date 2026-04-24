// scripts/sync-openapi.js
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const OPENAPI_URL =
	process.env.BACKEND_OPENAPI_URL || 'http://localhost:5000/swagger/v1/swagger.json'
const OUTPUT_DIR = path.join(__dirname, '..', 'packages', 'shared-openapi', 'src', 'specs')
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'openapi.json')

if (!fs.existsSync(OUTPUT_DIR)) {
	fs.mkdirSync(OUTPUT_DIR, { recursive: true })
}

console.log(`🔄 Downloading OpenAPI spec from ${OPENAPI_URL}...`)

try {
	// Download openapi.json
	execSync(`curl -s -o ${OUTPUT_FILE} ${OPENAPI_URL}`)
	console.log('✅ OpenAPI spec downloaded')

	// Generate TypeScript types
	execSync(
		`pnpm openapi-typescript ${OUTPUT_FILE} -o ${path.join(__dirname, '..', 'packages', 'shared-openapi', 'src', 'types.ts')}`
	)
	console.log('✅ TypeScript types generated')
} catch (error) {
	console.error('❌ Error:', error.message)
	console.log('⚠️ Using sample openapi.json if available...')

	const sampleFile = path.join(OUTPUT_DIR, 'openapi.sample.json')
	if (fs.existsSync(sampleFile)) {
		fs.copyFileSync(sampleFile, OUTPUT_FILE)
		console.log('📋 Copied sample openapi.json')
		execSync(
			`pnpm openapi-typescript ${OUTPUT_FILE} -o ${path.join(__dirname, '..', 'packages', 'shared-openapi', 'src', 'types.ts')}`
		)
		console.log('✅ TypeScript types generated from sample')
	} else {
		process.exit(1)
	}
}
