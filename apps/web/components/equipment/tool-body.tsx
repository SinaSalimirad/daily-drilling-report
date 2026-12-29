import { useId } from "react";
import type { ToolKind } from "@/types/equipment.type";

type Kind = ToolKind;

export const toolColors: Record<Kind, string> = {
  drill_pipe: "#768596",
  heavy_weight_drill_pipe: "#284d82",
  drill_collar: "#1467d4",
  drill_bit: "#d21a39",
  mud_motor: "#00815e",
  stabilizer: "#d88b09",
  mwd: "#7837bc",
  lwd: "#b82282",
  drilling_jar: "#00999c",
  reamer: "#e76710",
  crossover_sub: "#504fc2",
  float_sub: "#00a69e",
  bit_sub: "#a41d49",
  other: "#65605c",
};

// All silhouettes use a 100 × 120 local drawing with the axis at x=50.
export function ToolBody({ kind }: { kind: Kind }) {
  const id = useId();
  const paint = `url(#${id}-paint)`;
  const steel = `url(#${id}-steel)`;
  const color = toolColors[kind];
  const band = (x: number, y: number, h: number, fill = steel) => (
    <rect x={x} y={y} width={100 - 2 * x} height={h} rx={1.5} fill={fill} />
  );
  function shape() {
    switch (kind) {
      case "drill_pipe":
      case "heavy_weight_drill_pipe": {
        const heavy = kind === "heavy_weight_drill_pipe";
        return (
          <>
            {band(heavy ? 10 : 18, 8, 104, heavy ? paint : steel)}
            <path
              fill={steel}
              d="M1 0H99V13L82 21H18L1 13ZM1 120H99V107L82 99H18L1 107Z"
            />
            <path d="M1 11H99M1 109H99" />
            {heavy && <path d="M10 44L1 48V72L10 76H90L99 72V48L90 44Z" />}
          </>
        );
      }
      case "drill_collar":
        return (
          <>
            <path d="M13 5H87L99 16V104L87 115H13L1 104V16Z" />
            <path d="M1 16H99M1 104H99" />
            <path d="M3 19H97M3 102H97" stroke="#fff" opacity=".5" />
          </>
        );
      case "drilling_jar":
        return (
          <>
            {band(22, 5, 110)}
            <path d="M8 6H92L99 13V49L88 57H75V33H25V57H12L1 49V13Z" />
            <path d="M12 75H88L99 83V107L90 115H10L1 107V83Z" />
            {band(18, 65, 10)}
            <path d="M1 15H99M1 104H99" />
          </>
        );
      case "mwd":
      case "lwd":
        return (
          <>
            {band(5, 6, 108, paint)}
            {band(1, 10, 10, paint)}
            {band(1, 100, 10, paint)}
            {kind === "mwd" ? (
              <>
                <rect
                  x="29"
                  y="29"
                  width="42"
                  height="62"
                  rx="6"
                  fill="#222338"
                  stroke="#c4b5fd"
                />
                {[34, 54, 74].map((y) => (
                  <g key={y}>
                    {band(34, y, 12)}
                    <circle cx="50" cy={y + 6} r="3" fill="#13243a" />
                  </g>
                ))}
              </>
            ) : (
              <>
                {band(1, 36, 48)}
                {[8, 30, 52, 74].map((x) => (
                  <rect
                    key={x}
                    x={x}
                    y="41"
                    width="17"
                    height="38"
                    rx="3"
                    fill="#352032"
                  />
                ))}
                {band(2, 56, 8, paint)}
              </>
            )}
          </>
        );
      case "mud_motor":
        return (
          <>
            {band(11, 7, 103, paint)}
            <path d="M8 5H92L99 9V24L89 30H11L1 24V9ZM11 84H89L99 90V107L87 115H13L1 107V90Z" />
            {[18, 43, 68].map((x) => (
              <rect
                key={x}
                x={x}
                y="32"
                width="14"
                height="50"
                rx="5"
                fill="#002d27"
                fillOpacity=".45"
                stroke="#83e9c2"
                strokeWidth="1"
              />
            ))}
            <path d="M1 14H99M1 102H99" />
          </>
        );
      case "stabilizer":
        return (
          <>
            {band(15, 4, 112, paint)}
            <rect x="1" y="14" width="98" height="92" rx="19" />
            {[-18, 14, 46, 78].map((x) => (
              <path
                key={x}
                d={`M${x} 104c-9-33 47-51 45-88`}
                stroke="#693800"
                strokeWidth="10"
                fill="none"
                clipPath={`url(#${id}-blades)`}
              />
            ))}
            {[-12, 20, 52, 84].map((x) => (
              <path
                key={x}
                d={`M${x} 104c-9-33 47-51 45-88`}
                stroke="#ffe595"
                strokeWidth="3"
                fill="none"
                clipPath={`url(#${id}-blades)`}
              />
            ))}
          </>
        );
      case "reamer":
        return (
          <>
            {band(16, 6, 108, paint)}
            {band(7, 18, 84, paint)}
            {[17, 83, 50].map((x) => (
              <g
                key={x}
                transform={`translate(${x} ${x === 50 ? 69 : 52}) scale(${x === 50 ? 1.25 : 0.87} 1)`}
              >
                <ellipse rx="18" ry="33" fill={steel} />
                <ellipse rx="12" ry="26" fill="#473f38" />
                {[-19, -6, 7, 20].map((y) => (
                  <g key={y}>
                    <circle cx="-6" cy={y} r="4" fill={steel} />
                    <circle cx="6" cy={y} r="4" fill={steel} />
                  </g>
                ))}
              </g>
            ))}
          </>
        );
      case "drill_bit":
        return (
          <>
            {band(19, 5, 26, paint)}
            <path d="M18 25H82Q99 35 99 68V88Q99 119 50 119Q1 119 1 88V68Q1 35 18 25Z" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${i * 22} 0)`}>
                <path
                  d="M22 30C27 61 0 69 10 101"
                  stroke="#5b0d24"
                  strokeWidth="10"
                  fill="none"
                />
                <path
                  d="M28 34C32 61 6 76 16 107"
                  stroke="#ff8591"
                  strokeWidth="3"
                  fill="none"
                />
                {[
                  [21, 44],
                  [17, 58],
                  [11, 72],
                  [8, 86],
                  [10, 100],
                ].map(([x, y]) => (
                  <circle key={y} cx={x} cy={y} r="4.3" fill={steel} />
                ))}
              </g>
            ))}
          </>
        );
      case "crossover_sub":
        return (
          <path d="M10 5H90L99 15V53L78 78V114H22V78L1 53V15ZM1 53H99M22 78H78" />
        );
      case "float_sub":
        return (
          <>
            {band(8, 5, 110, paint)}
            {band(1, 19, 82, paint)}
            <path d="M2 28H98M2 92H98" />
          </>
        );
      case "bit_sub":
        return (
          <>
            {band(14, 4, 112, paint)}
            <path d="M14 13H86L99 25V85L86 95H14L1 85V25ZM1 25H99M1 85H99" />
            {band(13, 101, 6)}
          </>
        );
      case "other":
        return (
          <>
            {band(1, 6, 108, paint)}
            {band(1, 26, 8)}
            {band(1, 86, 8)}
          </>
        );
    }
  }
  return (
    <g stroke="#162335" strokeWidth="1.5" strokeLinejoin="round" fill={paint}>
      <defs>
        <linearGradient id={`${id}-steel`}>
          {[
            "#364251",
            "#adbac4",
            "#f8fbff",
            "#a8b4bf",
            "#536273",
            "#d8dde3",
          ].map((tone, i) => (
            <stop key={tone} offset={i / 5} stopColor={tone} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-paint`}>
          <stop
            stopColor={color}
            style={{ stopColor: `color-mix(in srgb, ${color} 45%, black)` }}
          />
          <stop offset=".22" stopColor={color} />
          <stop
            offset=".41"
            stopColor={color}
            style={{ stopColor: `color-mix(in srgb, ${color} 52%, white)` }}
          />
          <stop offset=".58" stopColor={color} />
          <stop
            offset=".9"
            stopColor={color}
            style={{ stopColor: `color-mix(in srgb, ${color} 52%, black)` }}
          />
          <stop offset="1" stopColor={color} />
        </linearGradient>
        <clipPath id={`${id}-blades`}>
          <rect x="1" y="14" width="98" height="92" rx="19" />
        </clipPath>
      </defs>
      {shape()}
      {kind !== "drill_pipe" && kind !== "heavy_weight_drill_pipe" && (
        <>
          {band(20, 0, 7)}
          {kind !== "drill_bit" && band(20, 113, 7)}
        </>
      )}
    </g>
  );
}
