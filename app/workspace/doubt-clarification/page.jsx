"use client";
import DoubtClearAI from "../_components/DoubtClearAI";
import { useRouter } from "next/navigation";
export default function Page() {
  const router = useRouter();
  return (
    <DoubtClearAI inline isOpen onClose={() => router.push("/workspace")} />
  );
}
