import {
  ClerkProvider,
} from '@clerk/nextjs'
import Provider  from './provider'
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from 'sonner';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "KnowGrow",
  description: "Build a personalized engineering course with guided lessons, quizzes and AI tutoring.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      dynamic
      appearance={{
        elements: {
          formButtonPrimary: 'bg-primary hover:bg-primary/90',
        }
      }}
    >
      <html lang="en" suppressHydrationWarning className="min-h-full">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}
        >
        <Provider>
          {children}
        </Provider>
        <Toaster/>
        </body>
      </html>
    </ClerkProvider>
  );
}
