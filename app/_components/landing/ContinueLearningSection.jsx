import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import EnrollCourseCard from "../../workspace/_components/EnrollCourseCard";

export default function ContinueLearningSection({ enrolledCourses }) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">Continue learning</h2>
        <Button asChild variant="ghost">
          <Link href="/workspace/my-learning">View all <ArrowRight /></Link>
        </Button>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {enrolledCourses.slice(0, 3).map(({ courses, enrollCourse }) => (
          <EnrollCourseCard key={courses.cid} course={courses} enrollCourse={enrollCourse} />
        ))}
      </div>
    </section>
  );
}
