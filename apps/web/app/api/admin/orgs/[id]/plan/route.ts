import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { adminFetch } from '@/lib/adminApi'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const callerEmail = (session.user as { email?: string } | undefined)?.email ?? ''
  const { id } = await params
  try {
    const body = await req.json() as unknown
    const data = await adminFetch(`/api/admin/orgs/${id}/plan`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'x-caller-email': callerEmail },
    })
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
