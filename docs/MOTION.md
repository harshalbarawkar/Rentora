# Rentora motion and dashboards

The standard build contains an original canvas implementation for rising stars, pointer-responsive particle beams and an animated homepage. Off-screen animation pauses. Reduced motion uses a static frame. The stock build needs no React Bits credentials or extra dependencies.

## Optional licensed React Bits Pro setup
The licensed implementation is not included. Keep your license key in .env.local beside package.json, or set it in your local shell environment. Use the name REACTBITS_LICENSE_KEY without a VITE_ prefix. Never paste the key into components.json, GitHub, screenshots or a public issue. The project ignores .env.local.

1. Stop the server. Keep an unmodified backup or private branch. Review the license before publishing third-party code. The standard fallback can be used in the public assessment repository.
2. In a private copy, create .env.local with the line REACTBITS_LICENSE_KEY=your_actual_key. Do not include quotes around the entire assignment. The two registry entries reference the environment variable.
3. On Windows run enable-stars.cmd inside the project. This optional script installs Tailwind v4 and its Vite plugin, runs npx shadcn@latest add @reactbits-starter/fading-stars-tw and builds. Review any prompts before changing existing files. On macOS/Linux run npm install -D tailwindcss@4 @tailwindcss/vite@4 then the same npx command and npm run build.
4. Run npm.cmd run demo and check the homepage. src/Sky.jsx looks for a FadingStars named or default export in src/components with a path containing FadingStars, fading-stars or fading_stars. The licensed overlay is masked over the photo to preserve contrast. Check for .licensedSky in the page inspector with reduced motion off. If you see .starCanvas instead, the fallback is active. Check where the CLI installed the file and its exported name. The licensed build has not been tested with a key.

Documentation
- https://pro.reactbits.dev/docs/installation
- https://pro.reactbits.dev/docs/components/fading-stars

## Dashboard changes
Owner inventory is searchable by title, category and city. Counts, rental value and CloudPulse use actual response data. See CARE.md for complaint tracking. The update uses no external image services. Run npm.cmd test to repeat API integration tests.
