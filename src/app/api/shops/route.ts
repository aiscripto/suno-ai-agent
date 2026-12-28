import { NextResponse } from 'next/server'
import { connectDB, Shop } from '@/lib/db/client'

export const dynamic = 'force-dynamic'

// ── GET /api/shops — shop names for the sign-in list. Public, so no credentials ──
export async function GET() {
  try {
    await connectDB()
    const shops = await Shop.find().sort({ name: 1 }).lean()
    return NextResponse.json(shops.map((s) => ({
      id:         String(s._id),
      tenantId:   s.tenantId,
      name:       s.name,
      city:       s.city,
      branchCode: s.branchCode,
    })))
  } catch (err) {
    console.error('[GET /api/shops]', err)
    return NextResponse.json({ error: 'Failed to fetch shops' }, { status: 500 })
  }
}
