'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const confidenceLevels = [
  { value: 1, label: 'Not confident', emoji: '😟', color: 'bg-red-500' },
  { value: 2, label: 'Slightly confident', emoji: '😕', color: 'bg-orange-500' },
  { value: 3, label: 'Somewhat confident', emoji: '😐', color: 'bg-yellow-500' },
  { value: 4, label: 'Confident', emoji: '🙂', color: 'bg-lime-500' },
  { value: 5, label: 'Very confident', emoji: '😊', color: 'bg-green-500' },
];

export function ConfidenceCapture({
  open,
  onOpenChange,
  onSubmit,
  sourceType,
  externalRefId,
  timeSpentSeconds,
  quizScore,
  title = 'How confident do you feel?',
  description,
}) {
  const [selectedScore, setSelectedScore] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultDescription =
    sourceType === 'LMS_QUIZ'
      ? 'Rate your understanding of the quiz material'
      : 'Rate your understanding of this chapter';

  async function handleSubmit() {
    if (selectedScore === null) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        sourceType,
        externalRefId,
        confidenceScore: selectedScore,
        timeSpentSeconds,
        ...(quizScore !== undefined && { quizScore }),
      });
      onOpenChange(false);
      setSelectedScore(null);
    } catch (error) {
      console.error('Failed to submit confidence:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSkip() {
    onOpenChange(false);
    setSelectedScore(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description || defaultDescription}</DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-2 py-4">
          {confidenceLevels.map((level) => (
            <button
              key={level.value}
              type="button"
              onClick={() => setSelectedScore(level.value)}
              className={cn(
                'flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-all hover:scale-105',
                selectedScore === level.value
                  ? `border-primary ${level.color} text-white`
                  : 'border-muted hover:border-primary/50'
              )}
            >
              <span className="text-2xl">{level.emoji}</span>
              <span className="text-xs font-medium">{level.value}</span>
            </button>
          ))}
        </div>

        {selectedScore && (
          <p className="text-center text-sm text-muted-foreground">
            {confidenceLevels.find((l) => l.value === selectedScore)?.label}
          </p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={handleSkip} disabled={isSubmitting}>
            Skip
          </Button>
          <Button onClick={handleSubmit} disabled={selectedScore === null || isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ConfidenceCapture;
