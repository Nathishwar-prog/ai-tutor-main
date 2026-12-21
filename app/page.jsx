"use client";

import React, { useState, useEffect } from "react";
import { useIdentity } from "@/components/account";
import dynamic from "next/dynamic";
import axios from "axios";
import { Loader2 } from "lucide-react";
import MarketingNav from "./_components/MarketingNav";
import MarketingFooter from "./_components/MarketingFooter";
import HeroSection from "./_components/landing/HeroSection";
import ProblemSolutionSection from "./_components/landing/ProblemSolutionSection";
import HowItWorksSection from "./_components/landing/HowItWorksSection";
import CTASection from "./_components/landing/CTASection";

const FeaturesSection = dynamic(() => import("./_components/landing/FeaturesSection"), {
  loading: () => <div className="py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
});
const TestimonialsSection = dynamic(() => import("./_components/landing/TestimonialsSection"));
const FAQSection = dynamic(() => import("./_components/landing/FAQSection"));
const ContinueLearningSection = dynamic(() => import("./_components/landing/ContinueLearningSection"));

export default function LandingPage() {

  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const { user, isLoaded } = useIdentity();

  useEffect(() => {
    const fetchEnrolledCourses = async () => {
      if (user && isLoaded) {
        try {
          const response = await axios.get('/api/enroll-course');
          setEnrolledCourses(response.data?.data ?? []);
        } catch (error) {
          console.error("Error fetching enrolled courses:", error);
        }
      }
    };
    fetchEnrolledCourses();
  }, [user, isLoaded]);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden font-sans selection:bg-primary/20">
      <MarketingNav />

      <main id="main-content" className="pt-16">
        {user && isLoaded && enrolledCourses.length > 0 && (
          <ContinueLearningSection enrolledCourses={enrolledCourses} />
        )}

        <HeroSection />
        <ProblemSolutionSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <FAQSection />
        <CTASection />
      </main>

      <MarketingFooter />
    </div>
  );
}
