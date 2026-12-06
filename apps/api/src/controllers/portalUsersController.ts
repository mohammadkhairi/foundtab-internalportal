import * as userRepository from '../repositories/userRepository'
import * as userService from '../services/userService'
import type { z } from 'zod'
import type { createPortalUserSchema, setActiveSchema, setRoleSchema } from '../request/portalUsers'

async function getCallerRole(callerEmail: string | undefined): Promise<string | null> {
  if (!callerEmail) return null
  const caller = await userRepository.findByEmail({ email: callerEmail })
  return caller?.role ?? null
}

export async function list() {
  const users = await userRepository.listUsers()
  return users.map(({ passwordHash: _, ...u }) => u)
}

export async function create(
  input: z.infer<typeof createPortalUserSchema> & { callerEmail: string | undefined },
): Promise<
  | { ok: true; user: Omit<Awaited<ReturnType<typeof userRepository.createUser>>, 'passwordHash'> }
  | { ok: false; error: 'FORBIDDEN' | 'EMAIL_TAKEN'; message: string }
> {
  const { name, email, password, role, callerEmail } = input

  if (role === 'SUPERADMIN') {
    const callerRole = await getCallerRole(callerEmail)
    if (callerRole !== 'SUPERADMIN') {
      return { ok: false, error: 'FORBIDDEN', message: 'Only a superadmin can create a superadmin user' }
    }
  }

  const existing = await userRepository.findByEmail({ email })
  if (existing) {
    return { ok: false, error: 'EMAIL_TAKEN', message: 'A user with this email already exists' }
  }

  const user = await userService.createAdminUser({ name, email, password, role })
  const { passwordHash: _, ...safe } = user
  return { ok: true, user: safe }
}

export async function setActive({ id, isActive }: z.infer<typeof setActiveSchema> & { id: string }) {
  await userRepository.setUserActive({ id, isActive })
}

export async function setRole(
  input: z.infer<typeof setRoleSchema> & { id: string; callerEmail: string | undefined },
): Promise<{ ok: true } | { ok: false; error: 'FORBIDDEN'; message: string }> {
  const { id, role, callerEmail } = input

  if (role === 'SUPERADMIN') {
    const callerRole = await getCallerRole(callerEmail)
    if (callerRole !== 'SUPERADMIN') {
      return { ok: false, error: 'FORBIDDEN', message: 'Only a superadmin can promote to superadmin' }
    }
  }

  await userRepository.updateUserRole({ id, role })
  return { ok: true }
}
