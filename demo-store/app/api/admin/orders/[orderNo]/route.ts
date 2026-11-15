import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

// Mark an order returned (or undo). The mock affiliate network will turn "returned" into a reversal.
export async function PATCH(req: Request, { params }: { params: Promise<{ orderNo: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { orderNo } = await params;
  const status = (await req.json().catch(() => null))?.status;
  if (status !== 'placed' && status !== 'returned') {
    return NextResponse.json({ error: 'status must be "placed" or "returned"' }, { status: 400 });
  }
  const order = await db().setOrderStatus(orderNo, status);
  if (!order) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(order);
}
