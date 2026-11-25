declare module "node:sqlite" {
  interface RunResult {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  interface Statement {
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): RunResult;
    setReadBigInts(enabled: boolean): void;
  }

  export class DatabaseSync {
    constructor(location: string, options?: { open?: boolean; readOnly?: boolean });
    exec(sql: string): void;
    prepare(sql: string): Statement;
    close(): void;
  }
}
