// Minimal ambient typings for the node builtins used by asset-guard tests.
// tsconfig restricts "types" to vite/client, so @types/node is not loaded.
declare module 'node:fs' {
  export function readdirSync(path: string, options?: { recursive?: boolean }): string[];
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string): Uint8Array;
}

declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function dirname(path: string): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}
