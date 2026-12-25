import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export type Environment = {
  databaseUrl: string;
  redisUrl: string;
  host: string;
  port: number;
  dataDir: string;
  trustedProxies: number;
  maxRepositories: number;
  maxCommitsPerRepository: number;
  maxLockfileBytes: number;
  gitTimeoutMs: number;
};

export function loadEnvironment(): Environment {
  if (existsSync('.env')) process.loadEnvFile('.env');

  return {
    databaseUrl: required('DATABASE_URL'),
    redisUrl: required('REDIS_URL'),
    // Not reachable from other machines unless someone asks for it.
    host: process.env.HOST || '127.0.0.1',
    port: wholeNumber('PORT', 3001),
    dataDir: resolve(process.env.DATA_DIR ?? '.data'),
    trustedProxies: wholeNumber('TRUSTED_PROXIES', 0),
    maxRepositories: wholeNumber('MAX_REPOSITORIES', 50),
    maxCommitsPerRepository: wholeNumber('MAX_COMMITS_PER_REPOSITORY', 1_500),
    maxLockfileBytes: wholeNumber('MAX_LOCKFILE_BYTES', 25 * 1024 * 1024),
    gitTimeoutMs: wholeNumber('GIT_TIMEOUT_MS', 120_000),
  };
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env to get started.`);
  return value;
}

function wholeNumber(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;
  if (!/^\d+$/.test(value)) throw new Error(`${name} must be a whole number, got "${value}"`);
  return Number(value);
}
