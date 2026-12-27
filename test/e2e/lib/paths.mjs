import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const LIB_DIR = dirname(fileURLToPath(import.meta.url))
export const E2E_DIR = resolve(LIB_DIR, '..')
export const REPO_ROOT = resolve(E2E_DIR, '..', '..')
export const WORKSPACE_ROOT = resolve(REPO_ROOT, '..')
export const SANDBOX_ROOT = resolve(WORKSPACE_ROOT, '.sandbox')

export const DEFAULT_BASE_URL = process.env.DSH_E2E_BASE_URL || 'http://100.64.0.9:3090'
export const DEFAULT_COOKIE_JAR = process.env.DSH_E2E_COOKIE || resolve(SANDBOX_ROOT, 'run', 'cookie.txt')
export const DEFAULT_SIGNIN_FILE = process.env.DSH_E2E_SIGNIN_FILE || resolve(SANDBOX_ROOT, 'run', 'signin-url.txt')
export const DEFAULT_OUT_ROOT = process.env.DSH_E2E_OUT || resolve(SANDBOX_ROOT, 'reports', 'e2e')

export function defaultRunId() {
  return new Date().toISOString().replace(/[:.]/g, '-')
}
