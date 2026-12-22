"use client";
import QuizGenerateAI from "../_components/QuizGenerateAI";
import { useRouter } from "next/navigation";
export default function Page() {
  const router = useRouter();
  return (
    <QuizGenerateAI inline isOpen onClose={() => router.push("/workspace")} />
  );
}
