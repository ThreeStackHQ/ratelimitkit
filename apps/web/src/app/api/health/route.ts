import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'ratelimitkit', ts: new Date().toISOString() })
}
