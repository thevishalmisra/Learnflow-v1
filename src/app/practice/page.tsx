import type { Metadata } from "next";
import PracticeWorkspace from "./workspace";

export const metadata: Metadata = {
  title: "Practice | LearnFlow",
  description:
    "Practice JavaScript by topic and test your solutions in the browser.",
};

export default function PracticePage() {
  return <PracticeWorkspace />;
}
