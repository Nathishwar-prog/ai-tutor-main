'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, BookOpen, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import axios from 'axios';

export function useRecommendationGate() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const [gateResult, setGateResult] = useState(null);
  const [showGateDialog, setShowGateDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const checkGate = useCallback(async ({ context, currentContentId, targetContentId, onAllow, onRevise, onSimplify }) => {
    setIsChecking(true);
    setPendingAction({ onAllow, onRevise, onSimplify });

    try {
      const response = await axios.post('/api/recommendation-gate', {
        context,
        currentContentId,
        targetContentId,
      });

      const result = response.data?.data || { action: 'ALLOW_ADVANCE' };
      setGateResult(result);

      if (result.revisionRequired === true) {
        router.push('/workspace/revision');
        return;
      }

      if (result.action === 'ALLOW_ADVANCE') {
        onAllow?.();
      } else if (result.action === 'REVISE_BEFORE_NEXT') {
        router.push('/workspace/revision');
      } else {
        setShowGateDialog(true);
      }
    } catch (error) {
      console.error('Recommendation gate check failed:', error);
      onAllow?.();
    } finally {
      setIsChecking(false);
    }
  }, [router]);

  const handleProceedAnyway = useCallback(() => {
    setShowGateDialog(false);
    pendingAction?.onAllow?.();
  }, [pendingAction]);

  const handleRevise = useCallback(() => {
    setShowGateDialog(false);
    pendingAction?.onRevise?.(gateResult?.revisionTopics);
  }, [pendingAction, gateResult]);

  const handleSimplify = useCallback(() => {
    setShowGateDialog(false);
    pendingAction?.onSimplify?.(gateResult?.simplifiedContentId);
  }, [pendingAction, gateResult]);

  const closeGate = useCallback(() => {
    setShowGateDialog(false);
    setGateResult(null);
  }, []);

  return {
    isChecking,
    gateResult,
    showGateDialog,
    checkGate,
    handleProceedAnyway,
    handleRevise,
    handleSimplify,
    closeGate,
  };
}

export function RecommendationGateDialog({
  open,
  onOpenChange,
  gateResult,
  onProceedAnyway,
  onRevise,
  onSimplify,
}) {
  if (!gateResult) return null;

  const isRevise = gateResult.action === 'REVISE_BEFORE_NEXT';
  const isSimplify = gateResult.action === 'SIMPLIFY_EXPLANATION';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isRevise && <AlertTriangle className="h-5 w-5 text-amber-500" />}
            {isSimplify && <Sparkles className="h-5 w-5 text-blue-500" />}
            {isRevise ? 'Review Recommended' : 'Simplified Content Available'}
          </DialogTitle>
          <DialogDescription>
            {gateResult.message || (isRevise 
              ? 'We recommend reviewing some topics before moving forward.' 
              : 'A simplified version of this content is available.')}
          </DialogDescription>
        </DialogHeader>

        {isRevise && gateResult.revisionTopics?.length > 0 && (
          <div className="space-y-2 py-4">
            <p className="text-sm font-medium">Topics to review:</p>
            <ul className="space-y-2">
              {gateResult.revisionTopics.map((topic) => (
                <li key={topic.topicId} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                  <BookOpen className="h-4 w-4 mt-0.5 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{topic.topicName}</p>
                    <p className="text-xs text-muted-foreground">{topic.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isSimplify && (
          <div className="py-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
              <RefreshCw className="h-5 w-5 text-blue-500" />
              <p className="text-sm">
                Load an easier-to-understand version of this content.
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onProceedAnyway}>
            Continue Anyway
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
          {isRevise && (
            <Button onClick={onRevise}>
              <BookOpen className="h-4 w-4 mr-1" />
              Go to Revision
            </Button>
          )}
          {isSimplify && (
            <Button onClick={onSimplify}>
              <Sparkles className="h-4 w-4 mr-1" />
              Load Simplified
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default RecommendationGateDialog;
