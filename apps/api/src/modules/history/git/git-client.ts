import { execFile, spawn } from 'node:child_process';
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
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    child.stdin.on('error', () => undefined);
    Readable.from(blobIds.map((id) => `${id}\n`)).pipe(child.stdin);

    // Restarted for each blob, so time spent processing earlier ones does not count.
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, this.timeoutMs);

    try {
      const reader = new BatchReader(child.stdout);
      for (const blobId of blobIds) {
        timer.refresh();
        const content = await reader.readBlob();
        if (timedOut) throw new GitTimeoutError(`git cat-file exceeded ${this.timeoutMs} ms`);
        if (content === null) throw new GitCommandError(`Could not read blob ${blobId}`);
        yield content;
      }
    } finally {
      clearTimeout(timer);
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

  /** Returns null when the blob is missing or the stream ends early. */
  async readBlob(): Promise<string | null> {
    const header = await this.readLine();
    const size = /^[0-9a-f]+ blob (\d+)$/.exec(header ?? '')?.[1];
    return size === undefined ? null : this.readContent(Number(size));
  }

  private async readLine(): Promise<string | null> {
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

  private async readContent(size: number): Promise<string | null> {
    const parts = [this.buffered];
    let available = this.buffered.length;
    // The record ends with a newline that is not part of the content.
    while (available < size + 1) {
      const chunk = await this.chunks.next();
      if (chunk.done) return null;
      parts.push(chunk.value);
      available += chunk.value.length;
    }
    const joined = Buffer.concat(parts);
    this.buffered = joined.subarray(size + 1);
    return joined.toString('utf8', 0, size);
  }
}
