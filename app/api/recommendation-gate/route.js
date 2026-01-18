import { NextResponse } from 'next/server';
import { checkRecommendationGate } from '@/lib/aiBrainClient';

export async function POST(request) {
  try {
    const payload = await request.json();

    const { context, currentContentId, targetContentId } = payload;

    if (!context || !currentContentId) {
      return NextResponse.json(
        { error: 'Missing required fields: context, currentContentId' },
        { status: 400 }
      );
    }

    const validContexts = ['CHAPTER_NAVIGATION', 'COURSE_SUGGESTION', 'PROJECT_GUIDANCE'];
    if (!validContexts.includes(context)) {
      return NextResponse.json(
        { error: 'context must be CHAPTER_NAVIGATION, COURSE_SUGGESTION, or PROJECT_GUIDANCE' },
        { status: 400 }
      );
    }

    const result = await checkRecommendationGate({
      context,
      currentContentId,
      targetContentId,
    });

    if (!result.success) {
      // Default to allowing advance on failure
      return NextResponse.json({ 
        success: true, 
        data: { action: 'ALLOW_ADVANCE' } 
      });
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    // Default to allowing advance on error
    return NextResponse.json({ 
      success: true, 
      data: { action: 'ALLOW_ADVANCE' } 
    });
  }
}
