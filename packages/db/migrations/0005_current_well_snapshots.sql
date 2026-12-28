ALTER TABLE "assembly_grid" ALTER COLUMN "date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "assembly_grid" ADD COLUMN "operating" jsonb;--> statement-breakpoint
ALTER TABLE "snapshot" ADD COLUMN "document" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "assembly_grid_current_unique" ON "assembly_grid" USING btree ("well_id") WHERE "assembly_grid"."date" IS NULL;--> statement-breakpoint
-- Preserve dated grids, including deliberately empty ones.
WITH latest AS (
  SELECT DISTINCT ON (well_id) well_id, id
  FROM assembly_grid WHERE date IS NOT NULL
  ORDER BY well_id, date DESC
), grids AS (
  INSERT INTO assembly_grid (well_id)
  SELECT well_id FROM latest RETURNING id, well_id
), tools AS (
  SELECT gen_random_uuid() AS new_id, g.id AS new_grid_id, a.*
  FROM latest l JOIN grids g USING (well_id)
  JOIN assembly a ON a.grid_id = l.id
), inserted AS (
  INSERT INTO assembly (id, grid_id, sort_order, tool, mode, length, inner_diameter, outer_diameter)
  SELECT new_id, new_grid_id, sort_order, tool, mode, length, inner_diameter, outer_diameter
  FROM tools RETURNING id
)
INSERT INTO assembly_section (assembly_id, name, sort_order, length, inner_diameter, outer_diameter)
SELECT i.id, s.name, s.sort_order, s.length, s.inner_diameter, s.outer_diameter
FROM inserted i JOIN tools t ON i.id = t.new_id
JOIN assembly_section s ON s.assembly_id = t.id;
