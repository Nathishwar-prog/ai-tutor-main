import { NextResponse } from 'next/server';
import { fetchRecommendations } from '@/lib/aiBrainClient';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit');
    const type = searchParams.get('type');

    const options = {};
    if (limit) options.limit = parseInt(limit, 10);
    if (type) options.type = type;

    const result = await fetchRecommendations(options);

    if (!result.success) {
      // Return empty array on failure - no excessive logging
      return NextResponse.json({ success: true, data: [] });
    }

    // Normalize data: ensure array
    let recs = result.data;
    if (recs && !Array.isArray(recs)) {
      if (recs.recommendations && Array.isArray(recs.recommendations)) {
        recs = recs.recommendations;
      } else if (recs.data && Array.isArray(recs.data)) {
        recs = recs.data;
      } else {
        recs = [];
      }
    }

    return NextResponse.json({ success: true, data: recs || [] });
  } catch (error) {
    // Silent failure - return empty data
    return NextResponse.json({ success: true, data: [] });
  }
}
