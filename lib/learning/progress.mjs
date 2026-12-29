// Map the ordered file outline onto the same chapter/topic model used by the catalog and reader.
export function pythonCourseInfo(course, state) {
  const groups = new Map();
  const completed = new Set(
    (state?.done || [])
      .filter((x) => x.kind === "lesson" || x.kind === "project")
      .map((x) => x.lesson_id),
  );
  for (const page of course.outline) {
    const { chapter } = page;
    if (!groups.has(chapter.id))
      groups.set(chapter.id, {
        chapterId: chapter.id,
        chapterName: chapter.title,
        levelTitle: chapter.level,
        courseData: { topics: [] },
      });
    groups
      .get(chapter.id)
      .courseData.topics.push({
        id: page.id,
        topic: page.title,
        done: completed.has(page.id),
      });
  }
  const courseContent = [...groups.values()];
  const completedChapters = courseContent.flatMap((ch, i) =>
    ch.courseData.topics.every((t) => t.done) ? [i] : [],
  );
  return {
    courses: {
      cid: "python",
      name: course.title,
      level: course.startingLevel,
      category: course.category,
      description: course.description,
      noOfChapters: courseContent.length,
      hasContent: true,
      fileVersion: course.version,
      courseContent,
    },
    enrollCourse: state
      ? {
          id: "python",
          cid: "python",
          completedChapters,
          xp: state.xp,
          sectionPercent: Math.round(
            (100 * course.outline.filter((x) => completed.has(x.id)).length) /
              course.outline.length,
          ),
        }
      : null,
  };
}

export function courseProgress(course, enrollment) {
  const chapters = Array.isArray(course?.courseContent)
    ? course.courseContent
    : [];
  const total = chapters.length || Number(course?.noOfChapters) || 0;
  const saved = enrollment?.completedChapters;
  const done = new Set(
    (Array.isArray(saved) ? saved : []).filter(
      (i) => Number.isInteger(i) && i >= 0 && i < total,
    ),
  );
  const next = chapters.findIndex((_, i) => !done.has(i));
  return {
    chapters,
    total,
    done,
    next,
    percent:
      enrollment?.sectionPercent ??
      (total ? Math.round((100 * done.size) / total) : 0),
  };
}

export function streakFor(days, today) {
  const dayNumber = (iso) => Date.parse(iso + "T00:00:00Z") / 86400000;
  const end = dayNumber(today);
  const dates = new Set(days.map(dayNumber).filter((d) => d <= end));
  let longest = 0,
    run = 0,
    last = -Infinity;
  for (const day of [...dates].sort((a, b) => a - b)) {
    run = day === last + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = end - 6 + i;
    return {
      date: new Date(day * 86400000).toISOString().slice(0, 10),
      active: dates.has(day),
    };
  });
  return {
    current: end - last <= 1 ? run : 0,
    longest,
    today: dates.has(end),
    week,
  };
}
