import { cpSync, existsSync } from 'fs'

// Copy static assets into the standalone output (replaces `cp -r` so the
// build also works on Windows).
if (existsSync('.next/static')) {
  cpSync('.next/static', '.next/standalone/.next/static', { recursive: true })
}
if (existsSync('public')) {
  cpSync('public', '.next/standalone/public', { recursive: true })
}
