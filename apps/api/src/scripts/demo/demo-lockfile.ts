export type DemoPackage = {
  name: string;
  version: string;
  /** Asked for by the project itself, rather than by another package. */
  direct?: boolean;
  dev?: boolean;
  requires?: string[];
};

/** Writes a lockfile as npm 7 and later would lay it out. */
export function lockfileV3(name: string, packages: DemoPackage[]): string {
  const direct = packages.filter((entry) => entry.direct);
  const installed = packages.map(({ name, version, dev, requires }) => [
    `node_modules/${name}`,
    { version, ...(dev && { dev }), ...(requires && { dependencies: anyVersionOf(requires) }) },
  ]);
  return format({
    name,
    version: '1.0.0',
    lockfileVersion: 3,
    requires: true,
    packages: {
      '': {
        name,
        version: '1.0.0',
        dependencies: anyVersionOf(namesOf(direct.filter(({ dev }) => !dev))),
        devDependencies: anyVersionOf(namesOf(direct.filter(({ dev }) => dev))),
      },
      ...(Object.fromEntries(installed) as object),
    },
  });
}

/** Writes the older layout used by npm 5 and 6. */
export function lockfileV1(name: string, packages: DemoPackage[]): string {
  const installed = packages.map(({ name, version, dev, requires }) => [
    name,
    { version, ...(dev && { dev }), ...(requires && { requires: anyVersionOf(requires) }) },
  ]);
  return format({
    name,
    version: '1.0.0',
    lockfileVersion: 1,
    requires: true,
    dependencies: Object.fromEntries(installed) as object,
  });
}

function namesOf(packages: DemoPackage[]): string[] {
  return packages.map(({ name }) => name);
}

function anyVersionOf(names: string[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, '*']));
}

function format(value: object): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
