@echo off
setlocal
cd /d "%~dp0"
node --env-file-if-exists=.env.local -e "process.exit(process.env.REACTBITS_LICENSE_KEY?0:1)"
if errorlevel 1 (
echo Create .env.local with REACTBITS_LICENSE_KEY first.
pause
exit /b 1
)
call npm.cmd install -D tailwindcss@4 @tailwindcss/vite@4
if errorlevel 1 goto fail
call npx.cmd shadcn@latest add @reactbits-starter/fading-stars-tw
if errorlevel 1 goto fail
call npm.cmd run build
if errorlevel 1 goto fail
echo Check the licensed component on your local homepage before publishing.
pause
exit /b
:fail
echo Could not finish. Review the error above.
pause
exit /b 1
