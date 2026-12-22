/** The parts of the OSV schema this project reads. https://ossf.github.io/osv-schema/ */
export type OsvEvent = { introduced?: string; fixed?: string; last_affected?: string };

export type OsvAdvisory = {
  id: string;
  modified: string;
  published?: string;
  withdrawn?: string;
  aliases?: string[];
  summary?: string;
  details?: string;
  database_specific?: { severity?: unknown };
  affected?: {
    package?: { ecosystem?: string; name?: string };
    ranges?: { type: string; events: OsvEvent[] }[];
  }[];
};

export type OsvMatch = { id: string; modified: string };

export type PackageVersion = { packageName: string; version: string };

/** Stored with each advisory so fixed versions can be worked out without another request. */
export type AffectedPackage = { packageName: string; ranges: OsvEvent[][] };
