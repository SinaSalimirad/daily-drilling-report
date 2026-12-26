export const PIT_STATUS_VALUE = {
  ACTIVE: "active",
  RESERVED: "reserved",
  NOT_MUD: "not mud",
} as const;

export const PIT_STATUS = [
  PIT_STATUS_VALUE.ACTIVE,
  PIT_STATUS_VALUE.RESERVED,
  PIT_STATUS_VALUE.NOT_MUD,
] as const;
