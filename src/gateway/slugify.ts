/**
 * Normalize an app name to a valid subdomain slug.
 * "My App" → "my-app", "Storybook UI" → "storybook-ui"
 */
export function slugify(name: string): string {
	return name
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}
