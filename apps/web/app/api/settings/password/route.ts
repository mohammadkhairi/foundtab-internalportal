import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { adminFetch, AdminApiError } from '@/lib/adminApi'

export async function PATCH(req: Request) {
  const session = await getServerSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const callerEmail = (session.user as { email?: string } | undefined)?.email ?? ''
  if (!callerEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await req.json() as unknown
    await adminFetch('/api/admin/portal-users/me/password', {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'x-caller-email': callerEmail },
    })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminApiError && err.status === 401) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS', message: 'Current password is incorrect' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
