type ExportNote = { timestamp: string; text: string };

export async function exportNotesPdf(
  videoId: string,
  notes: ExportNote[],
  summary: string,
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  pdf.setProperties({ title: "LearnFlow Smart Notes" });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 48;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("PDF rendering is unavailable.");
  context.scale(scale, scale);
  context.textBaseline = "top";

  let y = margin;
  let page = 1;
  function startPage() {
    context!.fillStyle = "#ffffff";
    context!.fillRect(0, 0, width + 1, height + 1);
    y = margin;
  }
  function commitPage() {
    context!.font = "9px Arial, sans-serif";
    context!.fillStyle = "#475569";
    context!.fillText(String(page), margin, height - 27);
    pdf.addImage(canvas, "PNG", 0, 0, width, height);
  }
  function ensureSpace(required: number) {
    if (y + required <= height - margin) return;
    commitPage();
    pdf.addPage();
    page += 1;
    startPage();
  }
  function write(text: string, size: number, bold = false, color = "#17202a") {
    const font = `${bold ? "bold " : ""}${size}px Arial, sans-serif`;
    const lineHeight = size * 1.45;
    const maxWidth = width - 2 * margin;
    const draw = (line: string) => {
      ensureSpace(lineHeight);
      context!.font = font;
      context!.fillStyle = color;
      context!.fillText(line, margin, y);
      y += lineHeight;
    };
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    });
    for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
      let line = "";
      context!.font = font;
      for (const token of paragraph.split(/(\s+)/u)) {
        if (context!.measureText(line + token).width <= maxWidth) {
          line += token;
          continue;
        }
        if (line.trim()) draw(line.trimEnd());
        line = "";
        if (token.trim()) {
          for (const { segment } of segmenter.segment(token)) {
            if (context!.measureText(line + segment).width > maxWidth) {
              draw(line);
              line = "";
            }
            line += segment;
          }
        }
      }
      draw(line.trimEnd());
    }
  }

  startPage();
  write("LearnFlow Smart Notes", 23, true, "#166534");
  write(`https://www.youtube.com/watch?v=${videoId}`, 10);
  if (summary) {
    y += 14;
    write("AI summary", 15, true);
    write(summary, 11);
  }
  y += 14;
  ensureSpace(56);
  write("Timestamped notes", 15, true);
  for (const { timestamp, text } of notes) {
    y += 8;
    ensureSpace(36);
    write(timestamp, 11, true, "#166534");
    write(text, 11);
  }
  commitPage();
  pdf.save(`learnflow-notes-${videoId}.pdf`);
}
