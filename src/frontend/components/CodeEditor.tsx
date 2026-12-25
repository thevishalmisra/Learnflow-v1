"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import Editor, { loader, type EditorProps } from "@monaco-editor/react";
import { CodeExecutionService } from "../services/CodeExecutionService";
import { languages } from "../constants/languages";
import { exampleCode } from "../constants/exampleCode";
import { saveCodeToFile, getSuggestedFilename } from "../utils/fileUtils";
import { saveFilesAsZip } from "../utils/zipUtils";
import "../styles/editor.css";
import TechIcon from "./TechIcon";

const MonacoEditor = React.memo(function MonacoEditor(
  props: Omit<EditorProps, "onChange"> & {
    onChange: (value: string) => void;
  },
) {
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const onEditorChange = props.onChange;

  useEffect(() => {
    let active = true;
    // Use Monaco's AMD loader so language workers can resolve their assets.
    loader.init().then(
      () => {
        if (active) setReady(true);
      },
      () => {
        if (active) setLoadFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const handleChange = useCallback(
    (value: string | undefined) => {
      onEditorChange(value ?? "");
    },
    [onEditorChange],
  );

  if (ready) {
    return <Editor {...props} onChange={handleChange} />;
  }

  return (
    <>
      {loadFailed && (
        <p role="status">
          Monaco could not load. You can keep editing in the basic editor.
        </p>
      )}
      <textarea
        aria-label={`${props.language ?? "Code"} editor`}
        className="block w-full rounded-lg border border-gray-300 bg-white p-3 font-mono text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        style={{ height: props.height, fontSize: props.options?.fontSize }}
        value={props.value ?? ""}
        onChange={(event) => props.onChange(event.target.value)}
        spellCheck={false}
      />
    </>
  );
});

interface CodeEditorProps {
  initialLanguage?: string;
  code: string;
  setCode: React.Dispatch<React.SetStateAction<string>>;
  onOutputChange?: (output: string) => void;
  onPreviewChange?: (previewContent: string) => void;
  onLanguageChange?: (language: string) => void;
  isDarkMode: boolean;
}

interface ErrorExplanation {
  title: string;
  summary: string;
  errorType: string;
  probableLine: number | null;
  cause: string;
  hint: string;
  suggestedFix: string;
  correctedCode?: string | null;
}

interface ExplanationSource {
  title: string;
  sourceName: string;
  url: string | null;
  similarity: number;
}

const looksLikeExecutionError = (value: string) =>
  /(^|\n)(error:|❌)|compilation error|runtime error|syntax error|traceback|exception|time limit|timed out|panic:/i.test(
    value,
  );

const codeDraftKey = (language: string) =>
  `learnflow:code-draft:v2:${language}`;
const webDraftKey = "learnflow:web-draft:v2";

const CodeEditor: React.FC<CodeEditorProps> = ({
  initialLanguage = "javascript",
  code,
  setCode,
  onOutputChange,
  onPreviewChange,
  onLanguageChange,
  isDarkMode,
}) => {
  const [language, setLanguage] = useState(initialLanguage);
  const [isExecuting, setIsExecuting] = useState(false);
  const [stdin, setStdin] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [fontSize, setFontSize] = useState(14);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const executionController = useRef<AbortController | null>(null);
  const skipDraftSave = useRef(true);

  // Live preview state for web
  const [isWebFullscreen, setIsWebFullscreen] = useState(false);
  const previewRef = React.useRef<HTMLIFrameElement>(null);

  // Output state for non-web languages
  const [output, setOutput] = useState<string>("");
  const [explanation, setExplanation] = useState<ErrorExplanation | null>(null);
  const [explanationSources, setExplanationSources] = useState<
    ExplanationSource[]
  >([]);
  const [explanationError, setExplanationError] = useState("");
  const [isExplaining, setIsExplaining] = useState(false);
  const explanationRequest = React.useRef<AbortController | null>(null);

  // Web language: separate HTML, CSS, JS editors
  const [webHtml, setWebHtml] = useState<string>(exampleCode.web);
  const [webCss, setWebCss] = useState<string>("/* CSS */\n");
  const [webJs, setWebJs] = useState<string>("// JavaScript\n");

  // For web editor: which file is open ("html" | "css" | "js")
  const [webActiveFile, setWebActiveFile] = useState<"html" | "css" | "js">(
    "html",
  );

  // Combine for preview
  const webPreview = `<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <title>Live Web Preview</title>\n  <style>\n${webCss}\n  </style>\n</head>\n<body>\n${webHtml.match(/<body[\s\S]*?>([\s\S]*)<\/body>/i)?.[1] || ""}\n  <script>\n${webJs}\n  <\/script>\n</body>\n</html>`;

  const webEditorOptions = useMemo<NonNullable<EditorProps["options"]>>(
    () => ({
      fontSize,
      minimap: { enabled: false },
      wordWrap: "on",
      automaticLayout: true,
      smoothScrolling: false,
      mouseWheelZoom: false,
      scrollBeyondLastLine: false,
      scrollbar: {
        vertical: "auto",
        horizontal: "auto",
        alwaysConsumeMouseWheel: false,
        useShadows: false,
      },
    }),
    [fontSize],
  );

  const codeEditorOptions = useMemo<NonNullable<EditorProps["options"]>>(
    () => ({
      fontSize,
      lineNumbers: showLineNumbers ? "on" : "off",
      wordWrap: "on",
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 2,
      insertSpaces: true,
      renderWhitespace: "selection",
      folding: true,
      lineDecorationsWidth: 10,
      lineNumbersMinChars: 3,
      glyphMargin: false,
      contextmenu: true,
      mouseWheelZoom: false,
      smoothScrolling: false,
      cursorBlinking: "blink",
      cursorSmoothCaretAnimation: "off",
      selectOnLineNumbers: true,
      roundedSelection: false,
      readOnly: false,
      cursorStyle: "line",
      fontFamily:
        "'JetBrains Mono', 'Monaco', 'Menlo', 'Ubuntu Mono', monospace",
      scrollbar: {
        vertical: "auto",
        horizontal: "auto",
        alwaysConsumeMouseWheel: false,
        useShadows: false,
      },
    }),
    [fontSize, showLineNumbers],
  );

  // Map our language IDs to Monaco Editor language IDs
  const getMonacoLanguage = (lang: string): string => {
    const languageMap: Record<string, string> = {
      javascript: "javascript",
      python: "python",
      typescript: "typescript",
      java: "java",
      cpp: "cpp",
      c: "c",
      php: "php",
      go: "go",
      rust: "rust",
    };
    return languageMap[lang] || "plaintext";
  };

  // Restore a language-specific draft, falling back to starter code.
  useEffect(() => {
    if (language === "web") return;
    skipDraftSave.current = true;
    try {
      const draft = localStorage.getItem(codeDraftKey(language));
      setCode(draft ?? exampleCode[language as keyof typeof exampleCode] ?? "");
    } catch {
      setCode(exampleCode[language as keyof typeof exampleCode] ?? "");
    }
  }, [language, setCode]);

  useEffect(() => {
    if (language === "web") return;
    if (skipDraftSave.current) {
      skipDraftSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(codeDraftKey(language), code);
      } catch {
        // Editing remains available when browser storage is unavailable.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [code, language]);

  useEffect(() => {
    try {
      const draft = localStorage.getItem(webDraftKey);
      if (!draft) return;
      const parsed = JSON.parse(draft);
      if (typeof parsed.html === "string") setWebHtml(parsed.html);
      if (typeof parsed.css === "string") setWebCss(parsed.css);
      if (typeof parsed.js === "string") setWebJs(parsed.js);
    } catch {
      // Use the starter web project when no valid draft is available.
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          webDraftKey,
          JSON.stringify({ html: webHtml, css: webCss, js: webJs }),
        );
      } catch {
        // Editing remains available when browser storage is unavailable.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [webHtml, webCss, webJs]);

  useEffect(() => () => executionController.current?.abort(), []);

  // Notify parent component of language change
  useEffect(() => {
    onLanguageChange?.(language);
  }, [language, onLanguageChange]);

  useEffect(() => () => explanationRequest.current?.abort(), []);

  const handleRunCode = async () => {
    if (isExecuting || language === "web") return;
    if (!code.trim()) {
      setOutput("Please enter some code to execute.");
      onOutputChange?.("Please enter some code to execute.");
      return;
    }

    const controller = new AbortController();
    executionController.current = controller;
    setIsExecuting(true);
    setOutput("Running…");
    setExplanation(null);
    setExplanationSources([]);
    setExplanationError("");
    try {
      const executionService = CodeExecutionService.getInstance();
      const result = await executionService.executeCode(
        code,
        language,
        stdin,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setOutput(result);
      onOutputChange?.(result);
    } catch (error) {
      const errMsg = controller.signal.aborted
        ? "Execution stopped."
        : `Error: ${error instanceof Error ? error.message : String(error)}`;
      setOutput(errMsg);
      onOutputChange?.(errMsg);
    } finally {
      if (executionController.current === controller) {
        executionController.current = null;
        setIsExecuting(false);
      }
    }
  };

  const handleExplainError = async () => {
    if (!output || !looksLikeExecutionError(output) || isExplaining) return;
    const controller = new AbortController();
    explanationRequest.current = controller;
    setIsExplaining(true);
    setExplanationError("");
    try {
      const response = await fetch("/api/ai/explain-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ language, code, error: output }),
      });
      const data = await response.json();
      if (!response.ok || !data.explanation) {
        throw new Error(data.error || "The error could not be explained.");
      }
      if (!controller.signal.aborted) {
        setExplanation(data.explanation);
        setExplanationSources(Array.isArray(data.sources) ? data.sources : []);
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setExplanationError(
          cause instanceof Error
            ? cause.message
            : "The error could not be explained.",
        );
      }
    } finally {
      if (explanationRequest.current === controller) {
        explanationRequest.current = null;
        setIsExplaining(false);
      }
    }
  };

  const closeExplanation = () => {
    explanationRequest.current?.abort();
    explanationRequest.current = null;
    setIsExplaining(false);
    setExplanation(null);
    setExplanationSources([]);
    setExplanationError("");
  };

  const handleStopExecution = () => executionController.current?.abort();

  const handleClearOutput = () => {
    setOutput("");
    onOutputChange?.("");
  };

  const handleCopyCode = async () => {
    const value =
      language === "web"
        ? webActiveFile === "html"
          ? webHtml
          : webActiveFile === "css"
            ? webCss
            : webJs
        : code;
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus("Copied");
      window.setTimeout(() => setCopyStatus(""), 1500);
    } catch {
      setCopyStatus("Copy failed");
    }
  };

  const handleResetCode = () => {
    if (
      !window.confirm(
        "Reset this editor to its starter code? Your current draft will be replaced.",
      )
    )
      return;
    if (language === "web") {
      localStorage.removeItem(webDraftKey);
      setWebHtml(exampleCode.web);
      setWebCss("/* CSS */\n");
      setWebJs("// JavaScript\n");
    } else {
      const starter = exampleCode[language as keyof typeof exampleCode] ?? "";
      localStorage.removeItem(codeDraftKey(language));
      setCode(starter);
    }
    handleClearOutput();
  };

  const handleFormatCode = async () => {
    if (language !== "typescript") return;
    try {
      const [prettier, parser, estree] = await Promise.all([
        import("prettier/standalone"),
        import("prettier/plugins/typescript"),
        import("prettier/plugins/estree"),
      ]);
      const formattedCode = await prettier.format(code, {
        semi: true,
        singleQuote: true,
        tabWidth: 2,
        trailingComma: "es5",
        printWidth: 80,
        parser: "typescript",
        plugins: [parser.default, estree.default],
      });
      setCode((latest) => (latest === code ? formattedCode : latest));
    } catch (error) {
      console.error("Format error:", error);
    }
  };

  // Save dialog state
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveFileName, setSaveFileName] = useState("");
  const [saveTarget, setSaveTarget] = useState<string>(""); // for web: html, css, js, zip

  // Save handler for all languages
  const handleSaveCode = () => {
    if (language === "web") {
      setSaveDialogOpen(true);
      setSaveTarget("");
      setSaveFileName("");
    } else {
      setSaveDialogOpen(true);
      setSaveFileName(getSuggestedFilename(language));
      setSaveTarget("single");
    }
  };

  // Actually save the file(s)
  const handleSaveConfirm = async () => {
    if (language === "web") {
      if (saveTarget === "html") {
        let name = saveFileName || "index.html";
        if (!name.endsWith(".html")) name += ".html";
        saveCodeToFile(webHtml, name);
      } else if (saveTarget === "css") {
        let name = saveFileName || "style.css";
        if (!name.endsWith(".css")) name += ".css";
        saveCodeToFile(webCss, name);
      } else if (saveTarget === "js") {
        let name = saveFileName || "script.js";
        if (!name.endsWith(".js")) name += ".js";
        saveCodeToFile(webJs, name);
      } else if (saveTarget === "zip") {
        const base = saveFileName || "web-code";
        await saveFilesAsZip([
          { name: base + ".html", content: webHtml },
          { name: base + ".css", content: webCss },
          { name: base + ".js", content: webJs },
        ]);
      }
    } else {
      let name = saveFileName || getSuggestedFilename(language);
      const ext = getSuggestedFilename(language).split(".").pop();
      if (ext && !name.endsWith("." + ext)) name += "." + ext;
      saveCodeToFile(code, name);
    }
    setSaveDialogOpen(false);
  };

  const handleFullscreen = () => {
    if (previewRef.current) {
      if (previewRef.current.requestFullscreen) {
        previewRef.current.requestFullscreen();
      } else if ((previewRef.current as any).webkitRequestFullscreen) {
        (previewRef.current as any).webkitRequestFullscreen();
      } else if ((previewRef.current as any).msRequestFullscreen) {
        (previewRef.current as any).msRequestFullscreen();
      }
    }
  };

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-t-lg">
        {/* Language Selection */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Language:
          </label>{" "}
          {/* Show selected language icon */}
          <TechIcon lang={language} size={20} className="mr-1" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            title="Select programming language"
            aria-label="Select programming language"
          >
            {languages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFontSize(Math.max(10, fontSize - 1))}
            className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500"
            title="Decrease font size"
          >
            A-
          </button>
          <span className="text-sm text-gray-700 dark:text-gray-300 px-2">
            {fontSize}px
          </span>
          <button
            onClick={() => setFontSize(Math.min(24, fontSize + 1))}
            className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500"
            title="Increase font size"
          >
            A+
          </button>

          <button
            onClick={() => setShowLineNumbers(!showLineNumbers)}
            className={`px-3 py-1 text-xs rounded transition-colors ${
              showLineNumbers
                ? "bg-blue-500 text-white"
                : "bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500"
            }`}
            title="Toggle line numbers"
          >
            #{showLineNumbers ? "✓" : ""}
          </button>

          {language === "typescript" && (
            <button
              onClick={handleFormatCode}
              className="px-3 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              title="Format code"
            >
              Format
            </button>
          )}

          <button
            onClick={handleSaveCode}
            className="px-3 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
            title="Save code to file"
          >
            Save
          </button>

          <button
            onClick={handleCopyCode}
            className="px-3 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
            title="Copy current code"
          >
            {copyStatus || "Copy"}
          </button>

          <button
            onClick={handleResetCode}
            disabled={isExecuting}
            className="px-3 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors disabled:opacity-50"
            title="Reset to starter code"
          >
            Reset
          </button>

          {language !== "web" &&
            (isExecuting ? (
              <button
                onClick={handleStopExecution}
                className="px-4 py-1 text-sm rounded bg-red-600 text-white hover:bg-red-700"
              >
                Stop
              </button>
            ) : (
              <button
                onClick={handleRunCode}
                className="px-4 py-1 text-sm rounded bg-green-500 text-white transition-colors hover:bg-green-600"
              >
                Run
              </button>
            ))}
        </div>
      </div>

      {/* Editor */}
      <div className="relative">
        {language === "web" ? (
          <>
            {/* File select buttons for web editor */}
            <div className="flex gap-2 mb-2">
              <button
                className={`px-3 py-1 rounded-t-md border-b-2 font-semibold transition-colors
                  ${
                    webActiveFile === "html"
                      ? "border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                      : "border-transparent bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                  }
                `}
                onClick={() => setWebActiveFile("html")}
              >
                HTML
              </button>
              <button
                className={`px-3 py-1 rounded-t-md border-b-2 font-semibold transition-colors
                  ${
                    webActiveFile === "css"
                      ? "border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                      : "border-transparent bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                  }
                `}
                onClick={() => setWebActiveFile("css")}
              >
                CSS
              </button>
              <button
                className={`px-3 py-1 rounded-t-md border-b-2 font-semibold transition-colors
                  ${
                    webActiveFile === "js"
                      ? "border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                      : "border-transparent bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                  }
                `}
                onClick={() => setWebActiveFile("js")}
              >
                JS
              </button>
            </div>
            {/* Show only the selected file's editor */}
            {webActiveFile === "html" && (
              <div>
                <div className="font-semibold mb-1">HTML</div>
                <MonacoEditor
                  width="100%"
                  height="450px"
                  language="html"
                  theme={isDarkMode ? "vs-dark" : "vs"}
                  value={webHtml}
                  onChange={setWebHtml}
                  options={webEditorOptions}
                />
              </div>
            )}
            {webActiveFile === "css" && (
              <div>
                <div className="font-semibold mb-1">CSS</div>
                <MonacoEditor
                  width="100%"
                  height="450px"
                  language="css"
                  theme={isDarkMode ? "vs-dark" : "vs"}
                  value={webCss}
                  onChange={setWebCss}
                  options={webEditorOptions}
                />
              </div>
            )}
            {webActiveFile === "js" && (
              <div>
                <div className="font-semibold mb-1">JavaScript</div>
                <MonacoEditor
                  width="100%"
                  height="450px"
                  language="javascript"
                  theme={isDarkMode ? "vs-dark" : "vs"}
                  value={webJs}
                  onChange={setWebJs}
                  options={webEditorOptions}
                />
              </div>
            )}
          </>
        ) : (
          <MonacoEditor
            width="100%"
            height="450px"
            language={getMonacoLanguage(language)}
            theme={isDarkMode ? "vs-dark" : "vs"}
            value={code}
            onChange={setCode}
            options={codeEditorOptions}
          />
        )}
      </div>

      {language !== "web" && language !== "javascript" && (
        <div className="mt-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <label
            htmlFor="program-input"
            className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200"
          >
            Program input (stdin)
          </label>
          <textarea
            id="program-input"
            value={stdin}
            onChange={(event) => setStdin(event.target.value.slice(0, 10_000))}
            rows={4}
            maxLength={10_000}
            spellCheck={false}
            placeholder="Enter input exactly as your program should read it…"
            className="block w-full resize-y rounded-md border border-gray-300 bg-gray-50 p-3 font-mono text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
          />
          <p className="mt-1 text-right text-xs text-gray-500">
            {stdin.length.toLocaleString()} / 10,000
          </p>
        </div>
      )}

      {/* Output or Live Preview */}
      {language === "web" ? (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-gray-700 dark:text-gray-200">
              Live Preview
            </span>
            <button
              onClick={handleFullscreen}
              className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            >
              Fullscreen
            </button>
          </div>
          <iframe
            ref={previewRef}
            srcDoc={webPreview}
            title="Web Live Preview"
            className="w-full h-[400px] border rounded-lg bg-white dark:bg-gray-900"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
      ) : (
        output && (
          <div className="bg-gray-100 dark:bg-gray-700 rounded-lg shadow-inner p-4 mt-2 max-h-[42rem] overflow-y-auto">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Output
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearOutput}
                  className="rounded px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:text-gray-200 dark:hover:bg-gray-600"
                >
                  Clear output
                </button>
                {looksLikeExecutionError(output) && (
                  <button
                    type="button"
                    onClick={
                      isExplaining
                        ? () => explanationRequest.current?.abort()
                        : handleExplainError
                    }
                    className={`rounded-md px-3 py-2 text-sm font-semibold text-white ${isExplaining ? "bg-red-600 hover:bg-red-700" : "bg-violet-600 hover:bg-violet-700"}`}
                  >
                    {isExplaining
                      ? "Cancel explanation"
                      : "✨ Explain error with AI"}
                  </button>
                )}
              </div>
            </div>
            <pre
              aria-live="polite"
              className="p-2 rounded-md text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap overflow-x-auto"
            >
              {output}
            </pre>
            {explanationError && (
              <p
                role="alert"
                className="mt-3 rounded-md bg-red-100 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"
              >
                {explanationError}
              </p>
            )}
            {explanation && (
              <section
                className="mt-4 space-y-4 rounded-lg border border-violet-200 bg-white p-4 text-gray-900 dark:border-violet-800 dark:bg-gray-800 dark:text-gray-100"
                aria-label="AI error explanation"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                      AI explanation · {explanation.errorType}
                    </p>
                    <h4 className="mt-1 text-lg font-bold">
                      {explanation.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={closeExplanation}
                    className="rounded px-2 py-1 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                    aria-label="Close AI explanation"
                  >
                    ×
                  </button>
                </div>
                <p>{explanation.summary}</p>
                {explanation.probableLine && (
                  <p className="text-sm font-semibold">
                    Probable line: {explanation.probableLine}
                  </p>
                )}
                <div>
                  <h5 className="font-semibold">Cause</h5>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {explanation.cause}
                  </p>
                </div>
                <div className="rounded-md bg-amber-50 p-3 dark:bg-amber-950/30">
                  <h5 className="font-semibold">Hint</h5>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {explanation.hint}
                  </p>
                </div>
                <div>
                  <h5 className="font-semibold">Suggested fix</h5>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {explanation.suggestedFix}
                  </p>
                </div>
                {explanation.correctedCode && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="font-semibold">Proposed code</h5>
                      <button
                        type="button"
                        onClick={() =>
                          setCode(explanation.correctedCode ?? code)
                        }
                        className="rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800"
                      >
                        Apply proposed code
                      </button>
                    </div>
                    <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-gray-950 p-3 text-sm text-green-200">
                      <code>{explanation.correctedCode}</code>
                    </pre>
                  </div>
                )}
                {explanationSources.length > 0 && (
                  <div>
                    <h5 className="font-semibold">Retrieved references</h5>
                    <ul className="mt-2 space-y-1 text-sm">
                      {explanationSources.map((source, index) => (
                        <li key={`${source.title}-${index}`}>
                          {source.url ? (
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 underline dark:text-blue-300"
                            >
                              {source.title} ↗
                            </a>
                          ) : (
                            source.title
                          )}
                          <span className="text-gray-500">
                            {" "}
                            · {source.sourceName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
        )
      )}

      {/* Save dialog/modal */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-xs">
            <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
              Save Code
            </h3>
            {language === "web" ? (
              <>
                <div className="mb-2">
                  <label className="block text-sm mb-1">
                    What do you want to save?
                  </label>
                  <select
                    className="w-full p-2 rounded border dark:bg-gray-700 dark:text-gray-100"
                    value={saveTarget}
                    onChange={(e) => setSaveTarget(e.target.value)}
                  >
                    <option value="">Select file(s)</option>
                    <option value="html">HTML only</option>
                    <option value="css">CSS only</option>
                    <option value="js">JS only</option>
                    <option value="zip">All as ZIP</option>
                  </select>
                </div>
                <div className="mb-2">
                  <label className="block text-sm mb-1">
                    File name (no extension for ZIP):
                  </label>
                  <input
                    className="w-full p-2 rounded border dark:bg-gray-700 dark:text-gray-100"
                    value={saveFileName}
                    onChange={(e) => setSaveFileName(e.target.value)}
                    placeholder={
                      saveTarget === "zip"
                        ? "web-code"
                        : saveTarget === "html"
                          ? "index.html"
                          : saveTarget === "css"
                            ? "style.css"
                            : saveTarget === "js"
                              ? "script.js"
                              : ""
                    }
                  />
                </div>
              </>
            ) : (
              <div className="mb-2">
                <label className="block text-sm mb-1">File name:</label>
                <input
                  className="w-full p-2 rounded border dark:bg-gray-700 dark:text-gray-100"
                  value={saveFileName}
                  onChange={(e) => setSaveFileName(e.target.value)}
                  placeholder={getSuggestedFilename(language)}
                />
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <button
                className="flex-1 px-3 py-1 rounded bg-blue-500 text-white hover:bg-blue-600"
                onClick={handleSaveConfirm}
                disabled={language === "web" && !saveTarget}
              >
                Save
              </button>
              <button
                className="flex-1 px-3 py-1 rounded bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-gray-200 hover:bg-gray-400 dark:hover:bg-gray-500"
                onClick={() => setSaveDialogOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeEditor;
