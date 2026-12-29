// Runtime is Node 24. The current @types/node predates this built-in.
declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      run(...values: (string | number | null)[]): unknown;
    };
    close(): void;
  }
}
