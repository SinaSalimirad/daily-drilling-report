
/**
 * this file is for store all the value of a day
 */

import { id, timestamps } from "./shared/columns.schema";


export const snapshot = pgTable("snapshot", {
    ...id,
    /** example 25, Dec, 2026 */
    // date: date(),

    ...timestamps,
})