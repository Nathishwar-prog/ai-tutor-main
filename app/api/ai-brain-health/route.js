import { NextResponse } from 'next/server';

export async function GET() {
  const AI_BRAIN_BASE_URL = process.env.AI_BRAIN_BASE_URL;
  
  if (!AI_BRAIN_BASE_URL) {
    return NextResponse.json({ healthy: false, error: 'Not configured' }, { status: 503 });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${AI_BRAIN_BASE_URL.replace(/\/$/, '')}/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      return NextResponse.json({ healthy: true });
    }
    
    return NextResponse.json({ healthy: false }, { status: 503 });
  } catch (error) {
    return NextResponse.json({ healthy: false, error: 'Unreachable' }, { status: 503 });
  }
}
