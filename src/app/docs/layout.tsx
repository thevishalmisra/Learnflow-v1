import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Documentation - LearnFlow",
  description:
    "Comprehensive guide to using LearnFlow's programming learning platform with YouTube integration and AI assistance.",
  icons: {
    icon: "/assets/learnflowlogo.png",
    shortcut: "/assets/learnflowlogo.png",
    apple: "/assets/learnflowlogo.png",
  },
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
