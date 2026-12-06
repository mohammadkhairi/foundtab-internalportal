import * as userService from '../services/userService'
import * as userRepository from '../repositories/userRepository'
import type { z } from 'zod'
import type { loginSchema, setupSchema } from '../request/auth'

function validatePassword(password: string): string | null {
  if (password.length < 12) return 'Password must be at least 12 characters'
  if (!/[A-Z]/.test(password)) return 'Must contain at least one uppercase letter'
  if (!/[a-z]/.test(password)) return 'Must contain at least one lowercase letter'
  if (!/[0-9]/.test(password)) return 'Must contain at least one number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Must contain at least one special character'
  return null
}

export async function hasUsers() {
  const users = await userRepository.listUsers()
  return { hasUsers: users.length > 0 }
}

export async function login({
  email,
  password,
}: z.infer<typeof loginSchema>): Promise<
  { id: string; email: string; name: string; role: string } | null
> {
  return userService.verifyCredentials({ email, password })
}

export async function setup({ name, email, password }: z.infer<typeof setupSchema>): Promise<
  | { ok: true; user: { id: string; email: string; name: string; role: string } }
  | { ok: false; error: 'ALREADY_SETUP' | 'WEAK_PASSWORD'; message: string }
> {
  const existing = await userRepository.listUsers()
  if (existing.length > 0) {
    return { ok: false, error: 'ALREADY_SETUP', message: 'Portal is already set up' }
  }

  const pwError = validatePassword(password)
  if (pwError) {
    return { ok: false, error: 'WEAK_PASSWORD', message: pwError }
  }

  const user = await userService.createAdminUser({ name, email, password, role: 'SUPERADMIN' })
  return { ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } }
}
