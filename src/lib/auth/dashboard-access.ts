import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest, type AppSession } from './session'

/** The signed-in admin or manager, or null for everyone else. */
export async function getDashboardSession(req: NextRequest): Promise<AppSession | null> {
  const session = await getSessionFromRequest(req)
  return session?.role === 'admin' || session?.role === 'manager' ? session : null
}

/** Admins reach every shop; managers only their own. */
export function canAccessShop(session: AppSession, shopId: string | null | undefined): boolean {
  return session.role === 'admin' || (Boolean(session.shopId) && session.shopId === shopId)
}

export const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
