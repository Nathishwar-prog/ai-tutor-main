import { resolveAIUserId } from './userIdentityResolver';

const AI_BRAIN_BASE_URL = process.env.AI_BRAIN_BASE_URL || '';
const AI_BRAIN_SERVICE_KEY = process.env.AI_BRAIN_SERVICE_KEY;

const DEFAULT_TIMEOUT = 30000;

interface AIBrainResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

interface ConfidencePayload {
  sourceType: 'LMS_CHAPTER' | 'LMS_QUIZ';
  externalRefId: string;
  confidenceScore: number;
  timeSpentSeconds?: number;
  quizScore?: number;
  timestamp?: string;
}

interface OutcomePayload {
  sourceType: 'LMS_CHAPTER' | 'LMS_QUIZ';
  externalRefId: string;
  outcomeType: 'PASSED' | 'FAILED' | 'ABANDONED';
  attempts?: number;
}

interface Recommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  priority: number;
  topicId?: string;
}

type RecommendationAction = 'ALLOW_ADVANCE' | 'REVISE_BEFORE_NEXT' | 'SIMPLIFY_EXPLANATION';

interface RecommendationGateResponse {
  action: RecommendationAction;
  revisionTopics?: Array<{
    topicId: string;
    topicName: string;
    reason: string;
  }>;
  simplifiedContentId?: string;
  message?: string;
}

interface RecommendationGateParams {
  context: 'CHAPTER_NAVIGATION' | 'COURSE_SUGGESTION' | 'PROJECT_GUIDANCE';
  currentContentId: string;
  targetContentId?: string;
}

interface WeakConcept {
  id: string;
  topicId: string;
  topicName: string;
  confidenceScore: number;
  lastAttempt?: string;
  suggestedResources?: string[];
}

interface RevisionTask {
  id: string;
  topicId: string;
  topicName: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  suggestedChapterId?: string;
  suggestedChapterName?: string;
  estimatedMinutes?: number;
}

interface RevisionStatusResponse {
  revisionRequired: boolean;
  tasks: RevisionTask[];
  message?: string;
}

// ============================================================================
// FETCH WITH TIMEOUT: No retries for feature APIs
// ============================================================================
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ============================================================================
// SINGLE FETCH: One attempt, no retries for feature APIs
// ============================================================================
async function fetchOnce<T>(
  url: string,
  options: RequestInit,
  timeout: number = DEFAULT_TIMEOUT
): Promise<AIBrainResponse<T>> {
  try {
    const response = await fetchWithTimeout(url, options, timeout);

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `HTTP ${response.status}: ${errorBody}` };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: message };
  }
}

// ============================================================================
// URL & HEADERS
// ============================================================================
function buildUrl(endpoint: string): string {
  if (typeof window !== 'undefined') {
    return ''; // Return empty on client-side, will fail gracefully
  }
  if (!AI_BRAIN_BASE_URL) {
    return '';
  }
  return `${AI_BRAIN_BASE_URL.replace(/\/$/, '')}${endpoint}`;
}

function getHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(AI_BRAIN_SERVICE_KEY ? { 'x-ai-brain-key': AI_BRAIN_SERVICE_KEY } : {}),
  };
}

// ============================================================================
// GET AI USER ID: Uses cached resolver - returns null on failure (no throw)
// ============================================================================
async function getAIUserId(): Promise<string | null> {
  try {
    return await resolveAIUserId();
  } catch {
    return null;
  }
}

// ============================================================================
// FEATURE APIs: All return graceful failures, no throws
// ============================================================================
export async function sendConfidence(
  payload: ConfidencePayload
): Promise<AIBrainResponse<{ recorded: boolean }>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved' };
  }
  
  const url = buildUrl('/api/confidence');
  if (!url) {
    return { success: false, error: 'AI Brain not configured' };
  }

  return fetchOnce(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      userId: aiUserId,
      ...payload,
      timestamp: payload.timestamp || new Date().toISOString(),
    }),
  });
}

export async function sendOutcome(
  payload: OutcomePayload
): Promise<AIBrainResponse<{ recorded: boolean; updatedMetrics?: Record<string, number> }>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved' };
  }

  const url = buildUrl('/api/outcomes');
  if (!url) {
    return { success: false, error: 'AI Brain not configured' };
  }

  return fetchOnce(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      userId: aiUserId,
      ...payload,
      timestamp: new Date().toISOString(),
    }),
  });
}

export async function fetchRecommendations(
  options?: { limit?: number; type?: string }
): Promise<AIBrainResponse<Recommendation[]>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved' };
  }

  const url = buildUrl('/api/recommendations');
  if (!url) {
    return { success: false, error: 'AI Brain not configured' };
  }

  return fetchOnce(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      aiUserId,
      ...options,
    }),
  });
}

export async function fetchWeakConcepts(
  options?: { threshold?: number; limit?: number }
): Promise<AIBrainResponse<{ weakConcepts: WeakConcept[]; count: number }>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved', data: { weakConcepts: [], count: 0 } };
  }

  const url = buildUrl('/api/weak-concepts');
  if (!url) {
    return { success: false, error: 'AI Brain not configured', data: { weakConcepts: [], count: 0 } };
  }
  
  const result = await fetchOnce<any>(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      aiUserId,
      ...options,
    }),
  });

  if (!result.success || !result.data) {
    return { success: false, error: result.error, data: { weakConcepts: [], count: 0 } };
  }

  // Normalize data structure
  let weakConcepts: WeakConcept[] = [];
  const rawData = result.data;

  if (Array.isArray(rawData)) {
    weakConcepts = rawData;
  } else if (rawData.weakConcepts && Array.isArray(rawData.weakConcepts)) {
    weakConcepts = rawData.weakConcepts;
  } else if (rawData.data && Array.isArray(rawData.data)) {
    weakConcepts = rawData.data;
  }

  return {
    success: true,
    data: {
      weakConcepts,
      count: weakConcepts.length,
    },
  };
}

export async function checkRecommendationGate(
  params: RecommendationGateParams
): Promise<AIBrainResponse<RecommendationGateResponse>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: true, data: { action: 'ALLOW_ADVANCE' } };
  }

  const url = buildUrl('/api/recommendation-gate');
  if (!url) {
    return { success: true, data: { action: 'ALLOW_ADVANCE' } };
  }

  const result = await fetchOnce<RecommendationGateResponse>(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      userId: aiUserId,
      ...params,
      timestamp: new Date().toISOString(),
    }),
  });

  // Default to allowing advance on any failure
  if (!result.success) {
    return { success: true, data: { action: 'ALLOW_ADVANCE' } };
  }

  return result;
}

export async function fetchRevisionStatus(): Promise<AIBrainResponse<RevisionStatusResponse>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved' };
  }

  const url = buildUrl('/api/revision-status');
  if (!url) {
    return { success: false, error: 'AI Brain not configured' };
  }

  return fetchOnce(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ userId: aiUserId }),
  });
}

export async function fetchRevisionTasks(): Promise<AIBrainResponse<RevisionTask[]>> {
  const aiUserId = await getAIUserId();
  if (!aiUserId) {
    return { success: false, error: 'User not resolved', data: [] };
  }

  const url = buildUrl('/api/revision-tasks');
  if (!url) {
    return { success: false, error: 'AI Brain not configured', data: [] };
  }

  return fetchOnce(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ userId: aiUserId }),
  });
}

export const aiBrainClient = {
  sendConfidence,
  sendOutcome,
  fetchRecommendations,
  fetchWeakConcepts,
  checkRecommendationGate,
  fetchRevisionStatus,
  fetchRevisionTasks,
};

export default aiBrainClient;
