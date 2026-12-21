'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, BookOpen, RefreshCw, ExternalLink, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import axios from 'axios';

function WeakConceptsIndicator({ enrolledCourses = [] }) {
  const [weakConcepts, setWeakConcepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWeakConcepts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/weak-concepts?limit=5');
      if (response.data?.success) {
        setWeakConcepts(response.data.data?.weakConcepts || []);
      }
    } catch (err) {
      console.error('Failed to fetch weak concepts:', err);
      setError('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeakConcepts();
  }, []);

  const findChapterLink = (topicName) => {
    if (!enrolledCourses || enrolledCourses.length === 0) return null;

    for (const enrollment of enrolledCourses) {
      const course = enrollment?.courses;
      const courseContent = course?.courseContent;
      if (!courseContent) continue;

      const chapterIndex = courseContent.findIndex(chapter => {
        const chapterName = chapter?.chapterName || chapter?.title || '';
        const chapterTopic = chapter?.topic || '';
        return chapterName.toLowerCase().includes(topicName.toLowerCase()) ||
          chapterTopic.toLowerCase().includes(topicName.toLowerCase()) ||
          topicName.toLowerCase().includes(chapterName.toLowerCase());
      });

      if (chapterIndex !== -1) {
        return {
          courseId: course?.cid,
          chapterIndex,
          courseName: course?.courseJson?.course?.title || course?.name || 'Course',
          chapterName: courseContent[chapterIndex]?.chapterName || courseContent[chapterIndex]?.title
        };
      }
    }
    return null;
  };

  if (loading) {
    return (
      <Card className="mb-8 border border-border/80 bg-card">
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2.5">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !weakConcepts || weakConcepts.length === 0) {
    return null;
  }

  return (
    <Card className="mb-8 border border-amber-500/20 bg-amber-500/5 shadow-xs">
      <CardHeader className="py-3 px-5 border-b border-amber-500/10">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Topics Needing Reinforcement
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={fetchWeakConcepts} className="h-7 w-7 text-muted-foreground hover:text-foreground">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <div className="space-y-2.5">
          {weakConcepts.map((concept, index) => {
            const link = findChapterLink(concept.topicName);
            const score = Math.round(concept.confidenceScore * 100);

            return (
              <div 
                key={index} 
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border/60 hover:border-border transition-colors text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-medium text-foreground">{concept.topicName}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Confidence: <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{score}%</span>
                  </p>
                </div>

                {link ? (
                  <Link href={`/course/${link.courseId}?chapter=${link.chapterIndex}`}>
                    <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1">
                      <span>Review</span>
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </Link>
                ) : (
                  <Link href="/workspace/revision">
                    <Button size="sm" variant="ghost" className="h-7 px-2.5 text-xs text-primary">
                      Practice
                    </Button>
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default WeakConceptsIndicator;
