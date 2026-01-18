import { NextResponse } from 'next/server';
import { fetchWeakConcepts } from '@/lib/aiBrainClient';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const threshold = searchParams.get('threshold');
    const limit = searchParams.get('limit');

    const options = {};
    if (threshold) options.threshold = parseFloat(threshold);
    if (limit) options.limit = parseInt(limit, 10);

    const result = await fetchWeakConcepts(options);

    if (!result.success) {
      // Return empty data on failure - no excessive logging
      return NextResponse.json({ success: true, data: { weakConcepts: [], count: 0 } });
    }

    // result.data is already normalized { weakConcepts: [...], count: ... }
    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    // Silent failure - return empty data
    return NextResponse.json({ success: true, data: { weakConcepts: [], count: 0 } });
  }
}
