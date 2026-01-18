import { NextResponse } from 'next/server';
import { sendConfidence } from '@/lib/aiBrainClient';

export async function POST(request) {
  try {
    const payload = await request.json();

    const { sourceType, externalRefId, confidenceScore, timeSpentSeconds, quizScore } = payload;

    if (!sourceType || !externalRefId || confidenceScore === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: sourceType, externalRefId, confidenceScore' },
        { status: 400 }
      );
    }

    if (confidenceScore < 1 || confidenceScore > 5) {
      return NextResponse.json(
        { error: 'confidenceScore must be between 1 and 5' },
        { status: 400 }
      );
    }

    const result = await sendConfidence({
      sourceType,
      externalRefId,
      confidenceScore,
      timeSpentSeconds,
      quizScore,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 200 });
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 200 });
  }
}
