export function label(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
}

export function pasteRows<T extends object>(
  rows: T[],
  columns: {
    id: keyof T;
    label: string;
    disabled?: (row: T) => boolean;
    options?: readonly string[];
  }[],
  start: number,
  left: number,
  text: string,
) {
  const next = rows.slice();
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  for (const [offset, line] of lines.entries()) {
    const index = start + offset;
    if (!rows[index]) throw Error("Add enough rows before pasting.");
    const row = { ...rows[index] };
    for (const [x, raw] of line.split("\t").entries()) {
      const column = columns[left + x];
      if (!column) throw Error("Paste exceeds the available columns.");
      const value = raw.trim();
      if (column.disabled?.(row)) {
        if (value && value !== "—")
          throw Error(`Row ${index + 1} · ${column.label} is unavailable.`);
        continue;
      }
      const parsed = column.options?.find(
        (option) => label(option).toLowerCase() === label(value).toLowerCase(),
      );
      if (column.options && !parsed)
        throw Error(`Choose a valid ${column.label}.`);
      const nextValue = parsed ?? (value || null);
      Object.assign(row, { [column.id]: nextValue ?? "" });
    }
    next[index] = row;
  }
  return next;
}

export function history<T>() {
  const past: T[] = [],
    future: T[] = [];
  function move(from: T[], to: T[], current: T) {
    if (!from.length) return current;
    to.push(current);
    return from.pop() ?? current;
  }
  return {
    record(value: T) {
      past.push(value);
      if (past.length > 100) past.shift();
      future.length = 0;
    },
    undo: (current: T) => move(past, future, current),
    redo: (current: T) => move(future, past, current),
    clear() {
      past.length = future.length = 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    get canUndo() {
      return past.length > 0;
    },
  };
}
