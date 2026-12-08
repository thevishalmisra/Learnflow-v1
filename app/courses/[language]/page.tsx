import Link from "next/link";
import { notFound } from "next/navigation";
import { languages } from "../../../constants/languages";

const lessons: Record<string, { code: string; explanation: string }> = {
  python: { code: 'name = "LearnFlow"\nprint(name)', explanation: "Assign a string to name, then pass the variable to print() to display its value." },
  javascript: { code: 'const name = "LearnFlow";\nconsole.log(name);', explanation: "Use const to declare a variable you won’t reassign. Pass it to console.log() to display the value." },
  typescript: { code: 'const name: string = "LearnFlow";\nconsole.log(name);\nexport {};', explanation: "The string annotation tells TypeScript what kind of value name can hold. The export makes this file a module with its own scope." },
  java: { code: 'public class Main {\n  public static void main(String[] args) {\n    String name = "LearnFlow";\n    System.out.println(name);\n  }\n}', explanation: "Java starts in main(). Declare a String inside it and pass the value to System.out.println()." },
  c: { code: '#include <stdio.h>\n\nint main(void) {\n  const char *name = "LearnFlow";\n  puts(name);\n  return 0;\n}', explanation: "Include stdio.h to use puts(), which prints a string followed by a newline. Return 0 to signal success." },
  cpp: { code: '#include <iostream>\n#include <string>\n\nint main() {\n  const std::string name = "LearnFlow";\n  std::cout << name << \'\\n\';\n}', explanation: "Store text in a std::string and send it to the standard output stream with <<." },
  rust: { code: 'fn main() {\n    let name = "LearnFlow";\n    println!("{}", name);\n}', explanation: "Declare a variable with let. The println! macro substitutes its value at the {} placeholder." },
  go: { code: 'package main\n\nimport "fmt"\n\nfunc main() {\n    name := "LearnFlow"\n    fmt.Println(name)\n}', explanation: "Use := to declare a variable inside main. Import fmt to print the value with fmt.Println." },
  php: { code: '<?php\n$name = "LearnFlow";\necho $name;', explanation: "PHP variables start with a dollar sign. Use echo to display the value stored in the variable." },
  web: { code: '<!doctype html>\n<html lang="en">\n<head>\n  <title>My first page</title>\n  <style>h1 { color: seagreen; }</style>\n</head>\n<body>\n  <h1>LearnFlow</h1>\n</body>\n</html>', explanation: "The h1 element creates a heading. The CSS rule in the style element sets its color." },
};

export function generateStaticParams() {
  return languages.map(({ id }) => ({ language: id }));
}

export default async function CoursePage({ params }: { params: Promise<{ language: string }> }) {
  const { language } = await params;
  const track = languages.find(({ id }) => id === language);
  if (!track) notFound();
  const lesson = lessons[track.id];

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-gray-900 dark:text-gray-100">
      <Link href="/#courses" className="underline">All courses</Link>
      <h1 className="text-4xl font-bold">{track.name} tutorial</h1>
      <h2 className="text-2xl font-semibold">{language === "web" ? "Create a heading" : "Print your first message"}</h2>
      <p>{lesson.explanation}</p>
      <pre className="overflow-x-auto rounded-xl bg-gray-950 p-5 text-green-300"><code>{lesson.code}</code></pre>
      <h2 className="text-xl font-semibold">Try it yourself</h2>
      <p>{language === "web"
        ? "Paste the example into the HTML editor, change the heading and its color, then preview the page."
        : "Replace the starter code with this example. Change the message, run the program, and check the output."}</p>
      <Link href={`/app-page?language=${track.id}`} className="inline-block rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
        Practice in the workspace
      </Link>
    </article>
  );
}
