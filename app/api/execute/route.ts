import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_CODE_LENGTH = 50_000;
const MAX_STDIN_LENGTH = 10_000;
const ALLOWED_LANGUAGE_IDS = new Set([54, 60, 62, 68, 73, 74]);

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

function formatResult(result: Judge0Result) {
  const statusId = result.status?.id;
  const stdout = decode(result.stdout);
  const error = decode(result.compile_output) || decode(result.stderr) || decode(result.message);

  if (statusId !== 3) {
    const label = statusId === 5
      ? "Time Limit Exceeded"
      : statusId === 6
        ? "Compilation Error"
        : result.status?.description || "Execution Error";
    return `❌ ${label}${error ? `:\n${error}` : ""}`;
  }

  const output = [stdout ? `Output:\n${stdout}` : "Code executed successfully (no output)"];
  if (result.time) output.push(`Execution Time: ${result.time} seconds`);
  if (result.memory) output.push(`Memory Usage: ${result.memory} KB`);
  return output.join("\n");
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
    throw new Error(data.error || data.message || `Judge0 request failed (${response.status}).`);
  }
  return data;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.JUDGE0_API_KEY?.trim();
  const apiHost = process.env.JUDGE0_API_HOST?.trim() || "judge0-ce.p.rapidapi.com";
  const apiUrl = (process.env.JUDGE0_API_URL?.trim() || "https://judge0-ce.p.rapidapi.com").replace(/\/$/, "");

  if (!apiKey) {
    return NextResponse.json(
      { error: "Code execution is not configured on the server." },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const { code, languageId, stdin = "" } = body ?? {};

    if (typeof code !== "string" || !code.trim()) {
      return NextResponse.json({ error: "Source code is required." }, { status: 400 });
    }
    if (code.length > MAX_CODE_LENGTH) {
      return NextResponse.json({ error: "Source code is too large." }, { status: 413 });
    }
    if (!Number.isInteger(languageId) || !ALLOWED_LANGUAGE_IDS.has(languageId)) {
      return NextResponse.json({ error: "Unsupported language." }, { status: 400 });
    }
    if (typeof stdin !== "string" || stdin.length > MAX_STDIN_LENGTH) {
      return NextResponse.json({ error: "Program input is too large." }, { status: 413 });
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
    };
    if (languageId === 62) {
      const className = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/)?.[1];
      if (className) submission.file_name = `${className}.java`;
    }

    let result = await readJudge0Response(await fetch(
      `${apiUrl}/submissions?base64_encoded=true&wait=true`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(submission),
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      },
    ));

    if (result.token && (!result.status || (result.status.id ?? 0) <= 2)) {
      const token = result.token;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 750));
        result = await readJudge0Response(await fetch(
          `${apiUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=true`,
          { headers, signal: AbortSignal.timeout(10_000), cache: "no-store" },
        ));
        if ((result.status?.id ?? 0) > 2) break;
      }
    }

    if (!result.status || (result.status.id ?? 0) <= 2) {
      return NextResponse.json({ error: "Code execution timed out." }, { status: 504 });
    }

    return NextResponse.json({ output: formatResult(result) });
  } catch (error) {
    console.error("Judge0 execution failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Code execution failed." },
      { status: 502 },
    );
  }
}
