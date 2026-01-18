import { NextResponse } from 'next/server';
import { sendOutcome } from '@/lib/aiBrainClient';

export async function POST(request) {
  try {
    const payload = await request.json();

    const { sourceType, externalRefId, outcomeType, attempts } = payload;

    if (!sourceType || !externalRefId || !outcomeType) {
      return NextResponse.json(
        { error: 'Missing required fields: sourceType, externalRefId, outcomeType' },
        { status: 400 }
      );
    }

    const validSourceTypes = ['LMS_CHAPTER', 'LMS_QUIZ'];
    if (!validSourceTypes.includes(sourceType)) {
      return NextResponse.json(
        { error: 'sourceType must be LMS_CHAPTER or LMS_QUIZ' },
        { status: 400 }
      );
    }

    const validOutcomeTypes = ['PASSED', 'FAILED', 'ABANDONED'];
    if (!validOutcomeTypes.includes(outcomeType)) {
      return NextResponse.json(
        { error: 'outcomeType must be PASSED, FAILED, or ABANDONED' },
        { status: 400 }
      );
    }

    const result = await sendOutcome({
      sourceType,
      externalRefId,
      outcomeType,
      attempts,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 200 });
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 200 });
  }
}
