import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";

const faqs = [
    {
        question: "What is KnowGrow?",
        answer: "KnowGrow is an AI-powered learning platform that creates personalized courses, adaptive quizzes, and provides real-time tutoring. Just describe what you want to learn, and our AI generates a complete learning path tailored to your goals and pace."
    },
    {
        question: "How does the AI course generation work?",
        answer: "Simply enter your learning goal—like 'Learn Python for data science' or 'Master React.js'—and our AI analyzes thousands of learning resources to create a structured course with chapters, lessons, and practice exercises customized for your skill level."
    },
    {
        question: "Is KnowGrow suitable for complete beginners?",
        answer: "Absolutely! Our AI adapts to all skill levels. Whether you're starting from zero or advancing existing skills, the platform adjusts content complexity, pacing, and explanations to match your current understanding."
    },
    {
        question: "How does the doubt clarification feature work?",
        answer: "Got stuck? Just ask! Our AI tutor is available 24/7 to answer questions in context. It understands what you're learning and provides clear, relevant explanations—like having a personal tutor always by your side."
    },
    {
        question: "Can I track my learning progress?",
        answer: "Yes! Your personalized dashboard shows real-time progress across all courses. Track completed lessons, quiz scores, project milestones, and identify areas needing more focus—all in one beautiful interface."
    },
    {
        question: "Do I need a credit card to start?",
        answer: "No credit card required! Start with our 14-day free trial to explore all features. You can cancel anytime, and we'll never charge you unexpectedly."
    },
    {
        question: "What makes KnowGrow different from other platforms?",
        answer: "Unlike static courses, KnowGrow dynamically generates and adapts content using AI. Every course is unique to you, quizzes adjust to your performance, and you get instant help for any doubt—all integrated into one seamless learning experience."
    },
    {
        question: "Can I use KnowGrow for exam preparation?",
        answer: "Yes! Set your exam syllabus as your learning goal, and the AI creates a targeted study plan. Smart quizzes help reinforce concepts, and progress tracking ensures you're exam-ready on time."
    }
];

export default function FAQSection() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions</h2>
      <Accordion type="single" collapsible className="rounded-2xl border bg-card px-6 shadow-sm">
        {faqs.map(({ question, answer }) => (
          <AccordionItem key={question} value={question}>
            <AccordionTrigger className="py-5 text-left text-base">{question}</AccordionTrigger>
            <AccordionContent className="text-base leading-7 text-muted-foreground">{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
