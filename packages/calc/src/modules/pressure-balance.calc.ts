import type { PressureBalanceInput, Value } from "../types";
import { finite, magnitude, positive, round4, sum } from "./shared";

function rounded(value: Value) {
  return value === null ? null : round4(value);
}

/** Actual is a proportional allocation of measured SPP, not a sensor reading per path. */
export function calculatePressureBalance(input: PressureBalanceInput) {
  const diagnostics: string[] = [];
  const pipe = magnitude(
    input.drillStringPsi,
    "drill_string_pressure",
    diagnostics,
  );
  const annulus = magnitude(input.annularPsi, "annular_pressure", diagnostics);
  const bit = magnitude(input.bitPsi, "bit_pressure", diagnostics);
  const motor = magnitude(input.motorPsi, "motor_pressure", diagnostics);
  const tools = magnitude(
    input.downholeToolsPsi,
    "downhole_tools_pressure",
    diagnostics,
  );
  const surface = magnitude(
    input.surfaceEquipmentPsi,
    "surface_equipment_pressure",
    diagnostics,
  );
  const spp = magnitude(
    input.standpipePressurePsi,
    "standpipe_pressure",
    diagnostics,
  );
  const fixed = sum([bit, motor, tools, surface]);
  const friction = sum([pipe, annulus]);
  const predicted = sum([friction, fixed]);

  function breakdown(drillString: Value, annular: Value, total: Value) {
    const percent = (loss: Value) =>
      loss !== null && positive(total) ? round4(100 * (loss / total)) : null;
    return {
      drillStringPsi: rounded(drillString),
      annularPsi: rounded(annular),
      bitPsi: rounded(bit),
      motorPsi: rounded(motor),
      downholeToolsPsi: rounded(tools),
      surfaceEquipmentPsi: rounded(surface),
      totalPsi: rounded(total),
      percentages: {
        drillString: percent(drillString),
        annular: percent(annular),
        bit: percent(bit),
        motor: percent(motor),
        downholeTools: percent(tools),
        surfaceEquipment: percent(surface),
      },
    };
  }

  let correctionFactor: Value = null;
  if (friction === 0) diagnostics.push("zero:friction_pressure");
  if (spp !== null && fixed !== null) {
    const available = spp - fixed;
    if (available < 0) diagnostics.push("fixed_losses_exceed_spp");
    else if (available === 0 && positive(friction))
      diagnostics.push("zero:available_friction_pressure");
    else if (available > 0 && positive(friction)) {
      correctionFactor = finite(available / friction);
      if (!positive(correctionFactor)) {
        correctionFactor = null;
        diagnostics.push("invalid:correction_factor");
      }
    }
  }

  return {
    virtual: breakdown(pipe, annulus, predicted),
    actual:
      correctionFactor !== null && pipe !== null && annulus !== null
        ? breakdown(pipe * correctionFactor, annulus * correctionFactor, spp)
        : null,
    correctionFactor,
    diagnostics,
  };
}
