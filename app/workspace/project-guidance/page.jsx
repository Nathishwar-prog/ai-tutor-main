"use client";
import ProjectGuidanceAI from "../_components/ProjectGuidanceAI";
import { useRouter } from "next/navigation";
export default function Page() {
  const router = useRouter();
  return (
    <ProjectGuidanceAI
      inline
      isOpen
      onClose={() => router.push("/workspace")}
    />
  );
}
