import Link from "next/link";
import { notFound } from "next/navigation";
import { languages } from "../../../frontend/constants/languages";

const lessons: Record<string, { code: string; explanation: string }> = {
  python: {
    code: 'name = "LearnFlow"\nprint(name)',
    explanation:
      "Assign a string to name, then pass the variable to print() to display its value.",
  },
  javascript: {
    code: 'const name = "LearnFlow";\nconsole.log(name);',
    explanation:
      "Use const to declare a variable you won’t reassign. Pass it to console.log() to display the value.",
  },
  typescript: {
    code: 'const name: string = "LearnFlow";\nconsole.log(name);\nexport {};',
    explanation:
      "The string annotation tells TypeScript what kind of value name can hold. The export makes this file a module with its own scope.",
  },
  java: {
    code: 'public class Main {\n  public static void main(String[] args) {\n    String name = "LearnFlow";\n    System.out.println(name);\n  }\n}',
    explanation:
      "Java starts in main(). Declare a String inside it and pass the value to System.out.println().",
  },
  c: {
    code: '#include <stdio.h>\n\nint main(void) {\n  const char *name = "LearnFlow";\n  puts(name);\n  return 0;\n}',
    explanation:
      "Include stdio.h to use puts(), which prints a string followed by a newline. Return 0 to signal success.",
  },
  cpp: {
    code: "#include <iostream>\n#include <string>\n\nint main() {\n  const std::string name = \"LearnFlow\";\n  std::cout << name << '\\n';\n}",
    explanation:
      "Store text in a std::string and send it to the standard output stream with <<.",
  },
  rust: {
    code: 'fn main() {\n    let name = "LearnFlow";\n    println!("{}", name);\n}',
    explanation:
      "Declare a variable with let. The println! macro substitutes its value at the {} placeholder.",
  },
  go: {
    code: 'package main\n\nimport "fmt"\n\nfunc main() {\n    name := "LearnFlow"\n    fmt.Println(name)\n}',
    explanation:
      "Use := to declare a variable inside main. Import fmt to print the value with fmt.Println.",
  },
  php: {
    code: '<?php\n$name = "LearnFlow";\necho $name;',
    explanation:
      "PHP variables start with a dollar sign. Use echo to display the value stored in the variable.",
  },
  web: {
    code: '<!doctype html>\n<html lang="en">\n<head>\n  <title>My first page</title>\n  <style>h1 { color: seagreen; }</style>\n</head>\n<body>\n  <h1>LearnFlow</h1>\n</body>\n</html>',
    explanation:
      "The h1 element creates a heading. The CSS rule in the style element sets its color.",
  },
};

const references: Record<string, { gfg: string; w3schools: string }> = {
  python: {
    gfg: "https://www.geeksforgeeks.org/python/python-programming-language-tutorial/",
    w3schools: "https://www.w3schools.com/python/",
  },
  javascript: {
    gfg: "https://www.geeksforgeeks.org/javascript/javascript-tutorial/",
    w3schools: "https://www.w3schools.com/js/",
  },
  typescript: {
    gfg: "https://www.geeksforgeeks.org/typescript/typescript-tutorial/",
    w3schools: "https://www.w3schools.com/typescript/",
  },
  java: {
    gfg: "https://www.geeksforgeeks.org/java/java/",
    w3schools: "https://www.w3schools.com/java/",
  },
  c: {
    gfg: "https://www.geeksforgeeks.org/c/c-programming-language/",
    w3schools: "https://www.w3schools.com/c/",
  },
  cpp: {
    gfg: "https://www.geeksforgeeks.org/cpp/c-plus-plus/",
    w3schools: "https://www.w3schools.com/cpp/",
  },
  rust: {
    gfg: "https://www.geeksforgeeks.org/rust/rust-programming-language/",
    w3schools: "https://www.w3schools.com/rust/",
  },
  go: {
    gfg: "https://www.geeksforgeeks.org/go-language/golang-tutorial-learn-go-programming-language/",
    w3schools: "https://www.w3schools.com/go/",
  },
  php: {
    gfg: "https://www.geeksforgeeks.org/php/php-tutorial/",
    w3schools: "https://www.w3schools.com/php/",
  },
  web: {
    gfg: "https://www.geeksforgeeks.org/html/html-tutorial/",
    w3schools: "https://www.w3schools.com/html/",
  },
};

export function generateStaticParams() {
  return languages.map(({ id }) => ({ language: id }));
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ language: string }>;
}) {
  const { language } = await params;
  const track = languages.find(({ id }) => id === language);
  if (!track) notFound();
  const lesson = lessons[track.id];
  const reference = references[track.id];

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-gray-900 dark:text-gray-100">
      <Link href="/#courses" className="underline">
        All courses
      </Link>
      <h1 className="text-4xl font-bold">{track.name} tutorial</h1>
      <h2 className="text-2xl font-semibold">
        {language === "web" ? "Create a heading" : "Print your first message"}
      </h2>
      <p>{lesson.explanation}</p>
      <pre className="overflow-x-auto rounded-xl bg-gray-950 p-5 text-green-300">
        <code>{lesson.code}</code>
      </pre>
      <h2 className="text-xl font-semibold">Try it yourself</h2>
      <p>
        {language === "web"
          ? "Paste the example into the HTML editor, change the heading and its color, then preview the page."
          : "Replace the starter code with this example. Change the message, run the program, and check the output."}
      </p>
      <Link
        href={`/app-page?language=${track.id}`}
        className="inline-block rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800"
      >
        Practice in the workspace
      </Link>
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h2 className="text-2xl font-semibold">Continue learning</h2>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Explore these external tutorials for detailed explanations, examples,
          and exercises.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href={reference.gfg}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-green-500/50"
          >
            Learn on GeeksforGeeks ↗
          </a>
          <a
            href={reference.w3schools}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-green-700 px-5 py-2.5 font-semibold text-green-800 hover:bg-green-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-green-500/50 dark:border-green-400 dark:text-green-300 dark:hover:bg-gray-700"
          >
            Learn on W3Schools ↗
          </a>
        </div>
      </section>
    </article>
  );
}
