import { NextResponse } from 'next/server';
import { fetchRevisionTasks } from '@/lib/aiBrainClient';

export async function GET() {
  try {
    const result = await fetchRevisionTasks();

    if (!result.success) {
      return NextResponse.json({ success: true, data: [] });
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    return NextResponse.json({ success: true, data: [] });
  }
}
