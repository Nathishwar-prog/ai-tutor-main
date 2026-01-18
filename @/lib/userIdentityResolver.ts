import { currentUser } from '@clerk/nextjs/server';

const AI_BRAIN_BASE_URL = process.env.AI_BRAIN_BASE_URL || '';
const AI_BRAIN_SERVICE_KEY = process.env.AI_BRAIN_SERVICE_KEY;
const RESOLVE_TIMEOUT = 10000;

interface ClerkIdentity {
  clerkUserId: string;
  userEmail: string;
}

interface AIUserMapping {
  aiUserId: string;
  clerkUserId: string;
  email: string;
}

interface ResolveUserResponse {
  success: boolean;
  aiUserId?: string;
  error?: string;
}

// ============================================================================
// SESSION CACHE: Stores resolved aiUserId per clerkUserId for the session
// This prevents repeated calls to /api/resolve-user
// ============================================================================
const sessionCache = new Map<string, string>();

// ============================================================================
// CIRCUIT BREAKER: If resolve-user fails, do NOT retry automatically
// Prevents cascade failures and infinite loops
// ============================================================================
interface CircuitState {
  isOpen: boolean;
  failedAt: number | null;
  error: string | null;
}

const circuitBreaker: CircuitState = {
  isOpen: false,
  failedAt: null,
  error: null,
};

// Circuit breaker cooldown: 60 seconds before allowing retry
const CIRCUIT_COOLDOWN_MS = 60000;

function isCircuitOpen(): boolean {
  if (!circuitBreaker.isOpen) return false;
  
  // Check if cooldown has passed
  if (circuitBreaker.failedAt && Date.now() - circuitBreaker.failedAt > CIRCUIT_COOLDOWN_MS) {
    // Reset circuit breaker after cooldown
    circuitBreaker.isOpen = false;
    circuitBreaker.failedAt = null;
    circuitBreaker.error = null;
    return false;
  }
  
  return true;
}

function tripCircuit(error: string): void {
  circuitBreaker.isOpen = true;
  circuitBreaker.failedAt = Date.now();
  circuitBreaker.error = error;
}

// ============================================================================
// CLERK IDENTITY: Get current user from Clerk (no external calls)
// ============================================================================
export async function getClerkIdentity(): Promise<ClerkIdentity | null> {
  try {
    const user = await currentUser();
    if (!user) return null;

    const email = user.emailAddresses[0]?.emailAddress;
    if (!email) return null;

    return {
      clerkUserId: user.id,
      userEmail: email,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// RESOLVE USER: Single call to AI Brain - NO RETRIES
// ============================================================================
async function callResolveUser(
  clerkUserId: string,
  userEmail: string
): Promise<ResolveUserResponse> {
  if (!AI_BRAIN_BASE_URL) {
    return { success: false, error: 'AI_BRAIN_BASE_URL not configured' };
  }
  if (!AI_BRAIN_SERVICE_KEY) {
    return { success: false, error: 'AI_BRAIN_SERVICE_KEY not configured' };
  }

  const url = `${AI_BRAIN_BASE_URL.replace(/\/$/, '')}/api/resolve-user`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RESOLVE_TIMEOUT);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-ai-brain-key': AI_BRAIN_SERVICE_KEY,
      },
      body: JSON.stringify({ clerkUserId, email: userEmail }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `HTTP ${response.status}: ${errorText}` };
    }

    const data: AIUserMapping = await response.json();
    return { success: true, aiUserId: data.aiUserId };
  } catch (error) {
    clearTimeout(timeoutId);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: message };
  }
}

// ============================================================================
// MAIN RESOLVER: Called ONCE per session, cached thereafter
// ============================================================================
export async function resolveAIUserId(): Promise<string | null> {
  const identity = await getClerkIdentity();
  if (!identity) return null;

  // Check session cache FIRST
  const cached = sessionCache.get(identity.clerkUserId);
  if (cached) {
    return cached;
  }

  // Check circuit breaker - if open, return null immediately
  if (isCircuitOpen()) {
    return null;
  }

  // Single attempt - NO RETRIES
  const result = await callResolveUser(identity.clerkUserId, identity.userEmail);

  if (result.success && result.aiUserId) {
    // Cache the successful result
    sessionCache.set(identity.clerkUserId, result.aiUserId);
    return result.aiUserId;
  }

  // Trip circuit breaker on failure - prevents repeated calls
  tripCircuit(result.error || 'Unknown error');
  return null;
}

export async function resolveAIUserIdOrThrow(): Promise<string> {
  const aiUserId = await resolveAIUserId();
  if (!aiUserId) {
    throw new Error('Failed to resolve AI Brain user identity');
  }
  return aiUserId;
}

// ============================================================================
// UTILITY: Run function with resolved AI user ID
// ============================================================================
export async function withAIUser<T>(
  fn: (aiUserId: string) => Promise<T>
): Promise<T | null> {
  const aiUserId = await resolveAIUserId();
  if (!aiUserId) return null;
  return fn(aiUserId);
}

// ============================================================================
// CACHE MANAGEMENT: For testing/debugging only
// ============================================================================
export function clearUserCache(clerkUserId?: string): void {
  if (clerkUserId) {
    sessionCache.delete(clerkUserId);
  } else {
    sessionCache.clear();
  }
}

export function resetCircuitBreaker(): void {
  circuitBreaker.isOpen = false;
  circuitBreaker.failedAt = null;
  circuitBreaker.error = null;
}

export function getCircuitState(): Readonly<CircuitState> {
  return { ...circuitBreaker };
}

export const userIdentityResolver = {
  getClerkIdentity,
  resolveAIUserId,
  resolveAIUserIdOrThrow,
  withAIUser,
  clearUserCache,
  resetCircuitBreaker,
  getCircuitState,
};

export default userIdentityResolver;
