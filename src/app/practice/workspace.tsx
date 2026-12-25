"use client";

import { useEffect, useRef, useState } from "react";
import { practiceProblems } from "../../frontend/constants/practiceProblems";

const topics = [
  "All topics",
  ...new Set(practiceProblems.map(({ topic }) => topic)),
];
const storageKey = "learnflow:practice:v1";
const button =
  "rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-100 focus-visible:outline focus-visible:outline-green-600 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700";

type Progress = { drafts: Record<string, string>; solved: string[] };
type TestResult = {
  input: string;
  expected: string;
  output: string;
  passed: boolean;
};
const initialProgress: Progress = { drafts: {}, solved: [] };

export default function PracticeWorkspace() {
  const [topic, setTopic] = useState(topics[0]);
  const [selectedId, setSelectedId] = useState(practiceProblems[0].id);
  const [progress, setProgress] = useState(initialProgress);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [runState, setRunState] = useState<"samples" | "all" | null>(null);
  const [result, setResult] = useState<{
    tests: TestResult[];
    full: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const activeRun = useRef<{ worker: Worker; timer: number } | null>(null);
  const problem =
    practiceProblems.find(({ id }) => id === selectedId) ?? practiceProblems[0];
  const visible =
    topic === topics[0]
      ? practiceProblems
      : practiceProblems.filter((entry) => entry.topic === topic);
  const starter = `function ${problem.signature} {\n  // Write your solution here.\n}\n`;
  const code = progress.drafts[problem.id] ?? starter;

  function stopWorker() {
    if (!activeRun.current) return;
    window.clearTimeout(activeRun.current.timer);
    activeRun.current.worker.terminate();
    activeRun.current = null;
  }

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (stored?.drafts && Array.isArray(stored.solved)) {
        const drafts = Object.fromEntries(
          practiceProblems.flatMap(({ id }) =>
            typeof stored.drafts[id] === "string"
              ? [[id, stored.drafts[id]]]
              : [],
          ),
        );
        setProgress({
          drafts,
          solved: practiceProblems
            .filter(({ id }) => stored.solved.includes(id))
            .map(({ id }) => id),
        });
      }
    } catch {
      setStorageError(true);
    }
    setLoaded(true);
    return stopWorker;
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [loaded, progress]);

  function selectProblem(id: string) {
    if (id === selectedId) return;
    stopWorker();
    setSelectedId(id);
    setRunState(null);
    setResult(null);
    setError("");
  }

  function updateCode(value: string) {
    setProgress((previous) => ({
      ...previous,
      drafts: { ...previous.drafts, [problem.id]: value },
    }));
    setResult(null);
    setError("");
  }

  function run(full: boolean) {
    if (activeRun.current) return;
    setResult(null);
    setError("");
    const tests = full ? problem.tests : problem.tests.slice(0, 2);
    let worker: Worker;
    try {
      worker = new Worker("/practice-worker.js");
    } catch {
      setError(
        "The practice runner could not start. Reload the page and try again.",
      );
      return;
    }
    setRunState(full ? "all" : "samples");

    const finish = () => {
      if (activeRun.current?.worker !== worker) return false;
      stopWorker();
      setRunState(null);
      return true;
    };
    const timer = window.setTimeout(() => {
      if (finish())
        setError(
          "Time limit exceeded. Check for an infinite loop or try a faster solution.",
        );
    }, 3000);
    activeRun.current = { worker, timer };
    worker.onmessage = ({ data }) => {
      if (!finish()) return;
      if (typeof data?.error === "string") {
        setError(data.error);
        return;
      }
      if (
        !Array.isArray(data?.results) ||
        data.results.length !== tests.length
      ) {
        setError("The practice runner returned an invalid result.");
        return;
      }
      const cases: TestResult[] = data.results;
      setResult({ tests: cases, full });
      if (full && cases.every(({ passed }) => passed === true)) {
        setProgress((previous) =>
          previous.solved.includes(problem.id)
            ? previous
            : {
                ...previous,
                solved: [...previous.solved, problem.id],
              },
        );
      }
    };
    worker.onerror = () => {
      if (finish())
        setError("The practice runner failed. Reload the page and try again.");
    };
    worker.postMessage({ code, signature: problem.signature, tests });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 text-gray-900 dark:text-gray-100 sm:px-6">
      <header>
        <h1 className="text-4xl font-bold tracking-tight">Practice</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Pick a topic, solve a JavaScript problem, and check your solution
          against test cases.
        </p>
      </header>
      <div
        className="flex flex-wrap gap-2"
        aria-label="Filter by topic"
        role="group"
      >
        {topics.map((entry) => (
          <button
            type="button"
            key={entry}
            aria-pressed={topic === entry}
            className={`${button} ${topic === entry ? "border-green-600 bg-green-50 text-green-800 dark:border-green-400 dark:bg-green-950 dark:text-green-200" : ""}`}
            onClick={() => {
              setTopic(entry);
              if (entry !== topics[0] && problem.topic !== entry) {
                const first = practiceProblems.find(
                  (candidate) => candidate.topic === entry,
                );
                if (first) selectProblem(first.id);
              }
            }}
          >
            {entry}
          </button>
        ))}
      </div>
      {storageError && (
        <p role="status" className="text-sm">
          Browser storage is unavailable. Your progress will last for this
          session.
        </p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,1fr)_minmax(0,2.5fr)]">
        <aside className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Problems</h2>
            <span className="text-sm text-gray-600 dark:text-gray-300">
              {visible.filter(({ id }) => progress.solved.includes(id)).length}/
              {visible.length} solved
            </span>
          </div>
          <ul className="space-y-1">
            {visible.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={entry.id === problem.id ? "true" : undefined}
                  onClick={() => selectProblem(entry.id)}
                  className={`w-full rounded-lg border p-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 ${entry.id === problem.id ? "border-green-600 dark:border-green-400" : "border-transparent"}`}
                >
                  <span className="block font-medium">{entry.title}</span>
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {entry.difficulty}
                    {progress.solved.includes(entry.id) ? " · Solved" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section
          className="min-w-0 space-y-5 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"
          aria-labelledby="practice-challenge"
        >
          <div>
            <p className="mb-1 text-sm font-medium text-green-700 dark:text-green-300">
              {problem.topic} · {problem.difficulty}
            </p>
            <h2 id="practice-challenge" className="text-2xl font-bold">
              {problem.title}
            </h2>
            <p className="mt-2">{problem.description}</p>
          </div>
          <div>
            <h3 className="mb-2 font-semibold">Examples</h3>
            <div className="space-y-2">
              {problem.tests.slice(0, 2).map(({ args, expected }, index) => (
                <pre
                  key={index}
                  className="overflow-x-auto rounded-lg bg-gray-100 p-3 text-sm dark:bg-gray-900"
                >
                  <code>{`${problem.signature.split("(")[0]}(${args.map((arg) => JSON.stringify(arg)).join(", ")}) → ${JSON.stringify(expected)}`}</code>
                </pre>
              ))}
            </div>
            <details key={problem.id} className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium">
                Show hint
              </summary>
              <p className="mt-1">{problem.hint}</p>
            </details>
          </div>
          <div>
            <label htmlFor="practice-code" className="mb-2 block font-semibold">
              JavaScript solution
            </label>
            <textarea
              id="practice-code"
              value={code}
              spellCheck={false}
              autoCapitalize="off"
              maxLength={20000}
              readOnly={!loaded || runState !== null}
              onChange={(event) => updateCode(event.target.value)}
              className="block min-h-64 w-full resize-y rounded-lg border border-gray-700 bg-gray-950 p-4 font-mono text-sm leading-relaxed text-gray-100"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={button}
                disabled={!loaded || runState !== null}
                onClick={() => run(false)}
              >
                Run examples
              </button>
              <button
                type="button"
                disabled={!loaded || runState !== null}
                onClick={() => run(true)}
                className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                Submit solution
              </button>
              <button
                type="button"
                className={button}
                disabled={!loaded || runState !== null || code === starter}
                onClick={() => updateCode(starter)}
              >
                Reset code
              </button>
            </div>
          </div>
          {runState && (
            <p role="status">
              Running {runState === "all" ? "all tests" : "examples"}…
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="whitespace-pre-wrap break-words text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}
          {result && (
            <div>
              <h3 role="status" className="font-semibold">
                {result.full && result.tests.every(({ passed }) => passed)
                  ? "Solved · "
                  : ""}
                {result.tests.filter(({ passed }) => passed).length}/
                {result.tests.length} {result.full ? "tests" : "examples"}{" "}
                passed
              </h3>
              <ul className="mt-2 space-y-2">
                {result.tests.map((test, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-700"
                  >
                    <p
                      className={
                        test.passed
                          ? "font-medium text-green-700 dark:text-green-300"
                          : "font-medium text-red-700 dark:text-red-300"
                      }
                    >
                      {test.passed ? "Passed" : "Failed"} · Case {index + 1}
                    </p>
                    {!test.passed && (
                      <pre className="mt-1 whitespace-pre-wrap break-all">
                        <code>{`Arguments: ${test.input}\nExpected: ${test.expected}\nReturned: ${test.output}`}</code>
                      </pre>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
