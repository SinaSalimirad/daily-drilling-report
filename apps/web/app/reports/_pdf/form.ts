import { PageSizes, PDFDocument, type PDFImage, StandardFonts } from "pdf-lib";

// Match the printed DMR sheet using Excel row numbers and the horizontal
// coordinates of the 884 px wide reference page.
const scale = PageSizes.A4[0] / 884;
const rowHeight = (1154 - 328) / (86 - 18);
const equipmentHeight = 173 / 14;

export type Cell = string | number | null | undefined;
type Style = {
  bold?: boolean;
  align?: "left" | "center" | "right";
  size?: number;
  height?: number;
};

export async function createForm() {
  const pdf = await PDFDocument.create();
  const logo = async (side: string) => {
    const response = await fetch(`/dmr-${side}.png`);
    if (!response.ok) throw Error("Missing report logo");
    return pdf.embedPng(await response.arrayBuffer());
  };
  const [normal, bold, left, right] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
    logo("left"),
    logo("right"),
  ]);
  const supported = new Set(normal.getCharacterSet());
  const pending: Promise<void>[] = [];
  const labels = new Map<string, Promise<PDFImage>>();

  // Let the browser shape non-Latin names (including Persian) that cannot
  // be encoded by the PDF's built-in Helvetica font.
  function renderLabel(value: string) {
    const existing = labels.get(value);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw Error("Cannot render report text");
    context.font = "48px sans-serif";
    canvas.width = Math.ceil(context.measureText(value).width) + 8;
    canvas.height = 72;
    context.font = "48px sans-serif";
    context.textAlign = "left";
    context.fillText(value, 4, 51);
    const image = pdf.embedPng(canvas.toDataURL());
    labels.set(value, image);
    return image;
  }

  function addPage(extraRows: number, equipmentExtra: number) {
    // Share the additional table height equally between the two A4 margins.
    const equipmentGrowth = equipmentExtra * equipmentHeight;
    const lift =
      ((equipmentGrowth + (extraRows - equipmentExtra) * rowHeight) * scale) /
      2;
    const page = pdf.addPage(PageSizes.A4);
    page.drawImage(left, {
      x: 33.5,
      y: page.getHeight() + lift - 103,
      width: 56,
      height: 38.25,
    });
    page.drawImage(right, {
      x: 521.25,
      y: page.getHeight() + lift - 102.25,
      width: 49,
      height: 38.75,
    });

    function block(offset: number) {
      function y(row: number) {
        const index = row + offset;
        const bodyRow = index - 18 - equipmentExtra;
        const top =
          bodyRow < 0
            ? 155 + (index - 4) * equipmentHeight
            : 328 + equipmentGrowth + bodyRow * rowHeight;
        return page.getHeight() - top * scale + lift;
      }

      function line(
        x1: number,
        row1: number,
        x2: number,
        row2: number,
        thickness = 0.55,
      ) {
        page.drawLine({
          start: { x: x1 * scale, y: y(row1) },
          end: { x: x2 * scale, y: y(row2) },
          thickness,
        });
      }

      function grid(
        columns: readonly number[],
        start: number,
        end: number,
        count = end - start,
      ) {
        for (const x of columns) line(x, start, x, end);
        for (let i = 0; i <= count; i++) {
          const row = start + ((end - start) * i) / count;
          line(columns[0], row, columns[columns.length - 1], row);
        }
      }

      function text(
        value: Cell,
        x: number,
        end: number,
        row: number,
        style: Style = {},
      ) {
        if (value == null || value === "") return;
        const str = String(value).replace(/\s+/g, " ").trim();
        if (!str) return;
        const { align = "center", height = 1 } = style;
        const width = (end - x - 4) * scale;
        const center = y(row + height / 2);
        const size = Math.min(
          style.size ?? 6.6,
          height * rowHeight * scale * 0.82,
        );
        function start(w: number) {
          if (align === "left") return (x + 2) * scale;
          if (align === "right") return (end - 2) * scale - w;
          return ((x + end) * scale - w) / 2;
        }
        if ([...str].some((char) => !supported.has(char.codePointAt(0) ?? 0))) {
          pending.push(
            renderLabel(str).then((image) => {
              const { width: w, height: h } = image.scaleToFit(
                width,
                size * 1.5,
              );
              page.drawImage(image, {
                x: start(w),
                y: center - h / 2,
                width: w,
                height: h,
              });
            }),
          );
          return;
        }
        const font = style.bold ? bold : normal;
        const fitted = Math.min(size, width / font.widthOfTextAtSize(str, 1));
        page.drawText(str, {
          x: start(font.widthOfTextAtSize(str, fitted)),
          y: center - fitted * 0.34,
          size: fitted,
          font,
        });
      }

      function cells(
        values: Cell[],
        columns: readonly number[],
        row: number,
        style?: Style,
      ) {
        values.forEach((value, i) => {
          text(value, columns[i], columns[i + 1], row, style);
        });
      }

      function heading(title: string, x: number, end: number, row: number) {
        grid([x, end], row, row + 1);
        text(title, x, end, row, { bold: true });
      }

      return { text, cells, grid, line, heading };
    }
    return block;
  }

  return {
    addPage,
    async save() {
      await Promise.all(pending);
      const bytes = await pdf.save();
      return new Blob([bytes.slice()], { type: "application/pdf" });
    },
  };
}

type Page = ReturnType<Awaited<ReturnType<typeof createForm>>["addPage"]>;
export type Form = ReturnType<Page>;

export function number(value: number | null | undefined, decimals = 2) {
  return value == null ? "" : String(Number(value.toFixed(decimals)));
}

export function pair(first: Cell, second: Cell) {
  if ((first == null || first === "") && (second == null || second === ""))
    return "";
  return `${first ?? ""} / ${second ?? ""}`;
}
