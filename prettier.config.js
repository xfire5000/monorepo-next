/** @type {import('prettier').Config} */
module.exports = {
	// General
	semi: false,
	singleQuote: true,
	tabWidth: 2,
	useTabs: true,
	bracketSpacing: true,
	endOfLine: 'lf',
	printWidth: 100,
	trailingComma: 'es5',
	arrowParens: 'always',

	// Plugins
	plugins: [
		'@trivago/prettier-plugin-sort-imports',
		'prettier-plugin-tailwindcss',
		'prettier-plugin-sort-json',
	],

	// Sort imports
	importOrder: ['^react$', '^next/(.*)$', '^@/(.*)$', '^@repo/(.*)$', '^[./]'],
	importOrderSortSpecifiers: true,

	// Tailwind CSS
	tailwindFunctions: ['clsx', 'cn', 'twMerge'],

	// Overrides for specific file types
	overrides: [
		{
			files: ['*.json', '*.jsonc'],
			options: {
				tabWidth: 2,
				useTabs: false,
			},
		},
		{
			files: ['*.md', '*.mdx'],
			options: {
				printWidth: 80,
				proseWrap: 'always',
			},
		},
	],
}
