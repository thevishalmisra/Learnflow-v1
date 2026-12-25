import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "../../../backend/serverRateLimit";

export const runtime = "nodejs";

const MAX_CODE_LENGTH = 50_000;
const MAX_STDIN_LENGTH = 10_000;
const MAX_OUTPUT_LENGTH = 20_000;
const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60_000;
const ALLOWED_LANGUAGE_IDS = new Set([50, 54, 60, 62, 68, 71, 73, 74]);

type Judge0Result = {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: { id?: number; description?: string };
};

function decode(value?: string | null) {
  if (!value) return "";
  return Buffer.from(value, "base64").toString("utf8");
}

function limitOutput(value: string) {
  return value.length > MAX_OUTPUT_LENGTH
    ? `${value.slice(0, MAX_OUTPUT_LENGTH)}\n\n… Output truncated at ${MAX_OUTPUT_LENGTH.toLocaleString()} characters.`
    : value;
}

function formatResult(result: Judge0Result) {
  const statusId = result.status?.id;
  const stdout = decode(result.stdout);
  const error =
    decode(result.compile_output) ||
    decode(result.stderr) ||
    decode(result.message);

  if (statusId !== 3) {
    const label =
      statusId === 5
        ? "Time Limit Exceeded"
        : statusId === 6
          ? "Compilation Error"
          : result.status?.description || "Execution Error";
    return limitOutput(`❌ ${label}${error ? `:\n${error}` : ""}`);
  }

  const output = [
    stdout ? `Output:\n${stdout}` : "Code executed successfully (no output)",
  ];
  if (result.time) output.push(`Execution Time: ${result.time} seconds`);
  if (result.memory) output.push(`Memory Usage: ${result.memory} KB`);
  const formatted = output.join("\n");
  return limitOutput(formatted);
}

async function readJudge0Response(response: Response) {
  const text = await response.text();
  let data: Judge0Result & { error?: string };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Judge0 returned an invalid response.");
  }
  if (!response.ok) {
    if (response.status === 429)
      throw new Error("The execution service is busy. Try again shortly.");
    if (response.status === 401 || response.status === 403) {
      throw new Error("The execution service is not configured correctly.");
    }
    throw new Error("The execution service is temporarily unavailable.");
  }
  return data;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.JUDGE0_API_KEY?.trim();
  const apiHost =
    process.env.JUDGE0_API_HOST?.trim() || "judge0-ce.p.rapidapi.com";
  const apiUrl = (
    process.env.JUDGE0_API_URL?.trim() || "https://judge0-ce.p.rapidapi.com"
  ).replace(/\/$/, "");

  if (!apiKey) {
    return NextResponse.json(
      { error: "Code execution is not configured on the server." },
      { status: 503 },
    );
  }

  const rateLimit = checkRateLimit(
    "execute",
    getClientIp(request.headers),
    RATE_LIMIT,
    RATE_WINDOW_MS,
  );
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: "Too many executions. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_CODE_LENGTH + MAX_STDIN_LENGTH + 5_000) {
      return NextResponse.json(
        { error: "Execution request is too large." },
        { status: 413 },
      );
    }
    const body = await request.json();
    const { code, languageId, stdin = "" } = body ?? {};

    if (typeof code !== "string" || !code.trim()) {
      return NextResponse.json(
        { error: "Source code is required." },
        { status: 400 },
      );
    }
    if (code.length > MAX_CODE_LENGTH) {
      return NextResponse.json(
        { error: "Source code is too large." },
        { status: 413 },
      );
    }
    if (
      !Number.isInteger(languageId) ||
      !ALLOWED_LANGUAGE_IDS.has(languageId)
    ) {
      return NextResponse.json(
        { error: "Unsupported language." },
        { status: 400 },
      );
    }
    if (typeof stdin !== "string" || stdin.length > MAX_STDIN_LENGTH) {
      return NextResponse.json(
        { error: "Program input is too large." },
        { status: 413 },
      );
    }

    const parsedApiUrl = new URL(apiUrl);
    if (parsedApiUrl.protocol !== "https:") {
      throw new Error("Judge0 API URL must use HTTPS.");
    }

    const headers = {
      "Content-Type": "application/json",
      "X-RapidAPI-Key": apiKey,
      "X-RapidAPI-Host": apiHost,
    };
    const submission: Record<string, string | number> = {
      source_code: Buffer.from(code, "utf8").toString("base64"),
      language_id: languageId,
      stdin: Buffer.from(stdin, "utf8").toString("base64"),
      cpu_time_limit: 5,
      wall_time_limit: 10,
      max_file_size: 10_240,
    };
    if (languageId === 62) {
      const className = code.match(
        /public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/,
      )?.[1];
      if (className) submission.file_name = `${className}.java`;
    }

    let result = await readJudge0Response(
      await fetch(`${apiUrl}/submissions?base64_encoded=true&wait=true`, {
        method: "POST",
        headers,
        body: JSON.stringify(submission),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]),
        cache: "no-store",
      }),
    );

    if (result.token && (!result.status || (result.status.id ?? 0) <= 2)) {
      const token = result.token;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 750));
        result = await readJudge0Response(
          await fetch(
            `${apiUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=true`,
            {
              headers,
              signal: AbortSignal.any([
                request.signal,
                AbortSignal.timeout(10_000),
              ]),
              cache: "no-store",
            },
          ),
        );
        if ((result.status?.id ?? 0) > 2) break;
      }
    }

    if (!result.status || (result.status.id ?? 0) <= 2) {
      return NextResponse.json(
        { error: "Code execution timed out." },
        { status: 504 },
      );
    }

    return NextResponse.json({ output: formatResult(result) });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 },
      );
    }
    console.error("Judge0 execution failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Code execution failed.",
      },
      { status: 502 },
    );
  }
}
