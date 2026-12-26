export const TOOL = [
  "drill_pipe",
  "heavy_weight_drill_pipe",
  "drill_collar",
  "drill_bit",
  "mud_motor",
  "stabilizer",
  "mwd",
  "lwd",
  "drilling_jar",
  "reamer",
  "crossover_sub",
  "float_sub",
  "bit_sub",
  "other",
] as const;

export const ASSEMBLY_MODE = {
  SIMPLE: "simple",
  DETAILED: "detailed",
} as const;
export const MODE = [ASSEMBLY_MODE.SIMPLE, ASSEMBLY_MODE.DETAILED] as const;
