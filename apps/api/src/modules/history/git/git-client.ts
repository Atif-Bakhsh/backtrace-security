import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { Readable } from 'node:stream';

export class GitTimeoutError extends Error {}
export class GitCommandError extends Error {}

const MAX_OUTPUT_BYTES = 256 * 1024 * 1024;

/** Ignore the machine's git configuration and never wait for a password. */
const GIT_ENVIRONMENT = {
  PATH: process.env.PATH,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_TERMINAL_PROMPT: '0',
  GIT_NO_LAZY_FETCH: '1',
  LC_ALL: 'C',
};

export class GitClient {
  constructor(private readonly timeoutMs: number) {}

  /** Arguments go straight to the process. No shell is involved, so nothing is interpolated. */
  run(args: string[], input?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = execFile(
        'git',
        args,
        { env: GIT_ENVIRONMENT, timeout: this.timeoutMs, maxBuffer: MAX_OUTPUT_BYTES },
        (error, stdout, stderr) => {
          if (!error) return resolve(stdout);
          if (error.killed && error.code !== 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
            return reject(new GitTimeoutError(`git ${args[0]} exceeded ${this.timeoutMs} ms`));
          }
          reject(new GitCommandError(stderr.trim() || error.message));
        },
      );
      // A process that fails early closes its input; the callback above reports why.
      child.stdin?.on('error', () => undefined);
      child.stdin?.end(input ?? '');
    });
  }

  /** Streams blobs in the order requested, holding one in memory at a time. */
  async *readBlobs(gitDir: string, blobIds: string[]): AsyncGenerator<string, void> {
    if (blobIds.length === 0) return;

    const child = spawn('git', ['--git-dir', gitDir, 'cat-file', '--batch'], {
      env: GIT_ENVIRONMENT,
      timeout: this.timeoutMs,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const closed = once(child, 'close') as Promise<[number | null, NodeJS.Signals | null]>;
    closed.catch(() => undefined);
    child.stdin.on('error', () => undefined);
    Readable.from(blobIds.map((id) => `${id}\n`)).pipe(child.stdin);

    try {
      const reader = new BatchReader(child.stdout);
      for (const blobId of blobIds) {
        const header = await reader.readLine();
        const size = /^[0-9a-f]+ blob (\d+)$/.exec(header ?? '')?.[1];
        if (size === undefined) {
          const [, signal] = header === null ? await closed : [null, null];
          if (signal) throw new GitTimeoutError(`git cat-file exceeded ${this.timeoutMs} ms`);
          throw new GitCommandError(`Could not read blob ${blobId}`);
        }
        yield await reader.readContent(Number(size));
      }
    } finally {
      child.kill();
    }
  }
}

/** Reads the `<id> blob <size>\n<content>\n` records written by `git cat-file --batch`. */
class BatchReader {
  private readonly chunks: AsyncIterator<Buffer>;
  private buffered: Buffer = Buffer.alloc(0);

  constructor(stream: Readable) {
    this.chunks = stream[Symbol.asyncIterator]() as AsyncIterator<Buffer>;
  }

  async readLine(): Promise<string | null> {
    let end = this.buffered.indexOf('\n');
    while (end === -1) {
      const chunk = await this.chunks.next();
      if (chunk.done) return null;
      this.buffered = Buffer.concat([this.buffered, chunk.value]);
      end = this.buffered.indexOf('\n');
    }
    const line = this.buffered.toString('utf8', 0, end);
    this.buffered = this.buffered.subarray(end + 1);
    return line;
  }

  async readContent(size: number): Promise<string> {
    const parts = [this.buffered];
    let available = this.buffered.length;
    // The record ends with a newline that is not part of the content.
    while (available < size + 1) {
      const chunk = await this.chunks.next();
      if (chunk.done) throw new GitCommandError('git cat-file ended in the middle of a blob');
      parts.push(chunk.value);
      available += chunk.value.length;
    }
    const joined = Buffer.concat(parts);
    this.buffered = joined.subarray(size + 1);
    return joined.toString('utf8', 0, size);
  }
}
