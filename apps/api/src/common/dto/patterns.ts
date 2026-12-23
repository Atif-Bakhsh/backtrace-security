/** Postgres refuses to compare text that contains a NUL, and no name has control characters. */
export const PRINTABLE = /^\P{Cc}*$/u;
