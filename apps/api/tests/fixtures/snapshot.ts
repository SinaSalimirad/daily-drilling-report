import { snapshotDocumentSchema } from "@daily-drilling-report/validations";

const uuid = () => crypto.randomUUID();

export function createSnapshot() {
  const well_id = uuid(),
    mud_id = uuid(),
    pump_id = uuid(),
    pit_id = uuid();
  const stamp = "2026-03-01T00:00:00.000Z";
  return snapshotDocumentSchema.parse({
    version: 1,
    well: { id: well_id, name: "Test" },
    inventory: [],
    assembly: {
      well_id,
      revision: uuid(),
      operating: {
        bit: "5000",
        total: "5000",
        start: "0",
        od: "5",
        bore: "4",
        pressure: "2500",
      },
      rows: [
        {
          id: uuid(),
          tool: "drill_collar",
          mode: "detailed",
          sections: [
            {
              id: uuid(),
              name: "A",
              inner_diameter: 4,
              outer_diameter: 5,
              length: 120,
            },
          ],
        },
      ],
    },
    wellbores: [
      {
        well_id,
        id: uuid(),
        sort_order: 1,
        section_type: "open_hole",
        top_md: 0,
        bottom_md: 5000,
        inner_diameter: 8.5,
        outer_diameter: null,
        planned: null,
        planned_wellbore_id: null,
        linear_weight: null,
        grade: null,
        created_at: stamp,
        updated_at: stamp,
      },
    ],
    bit: {
      id: uuid(),
      diameter_in: 8.5,
      nozzles: [{ id: uuid(), size: 16, count: 3 }],
    },
    hydraulics: {
      revision: uuid(),
      settings: {
        rop_ft_hr: 80,
        motor_loss_psi: 200,
        downhole_tools_loss_psi: 30,
        surface_equipment_loss_psi: 40,
        cutting_diameter_in: 0.03,
        cutting_thickness_in: 0.02,
        cutting_specific_gravity: 2.5,
      },
    },
    pumps: [
      { id: pump_id, well_id, sort_order: 1, stroke_length: 12, routed: true },
    ],
    pumpReadings: [
      {
        id: uuid(),
        pump_id,
        well_id,
        liner_diameter: 6,
        spm: 119,
        efficiency_percent: 95,
      },
    ],
    pits: [{ id: pit_id, well_id, sort_order: 1, capacity: 300 }],
    pitReadings: [
      {
        id: uuid(),
        pit_id,
        mud_id,
        well_id,
        volume: 100,
        mud_weight: 94,
        status: "active",
        is_onloop: true,
      },
    ],
    muds: [{ well_id, id: mud_id }],
    mudProperties: [
      {
        id: uuid(),
        well_id,
        mud_id,
        sort_order: 1,
        mud_weight: 100,
        rpm_600: 12,
      },
      {
        id: uuid(),
        well_id,
        mud_id,
        sort_order: 2,
        mud_weight: 89.7662,
        selected_for_hydraulics: true,
        rpm_600: 64,
        rpm_300: 38,
        rpm_100: 14,
        rpm_3: 2,
      },
    ],
  });
}
