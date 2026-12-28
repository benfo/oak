import { spawn } from 'child_process'
import { AsyncLocalStorage } from 'async_hooks'
import { canNameGitDir, changesOnlyIndex, createGitDirs, hasIndexHook } from './gitDirs.ts'

interface GitOptions {
  input?: string
  okCodes?: number[]
  /** Fail instead of asking for credentials (also suppresses Git Credential Manager's window). */
  noPrompt?: boolean
  env?: Record<string, string>
}

const BASE_ARGS = ['--no-optional-locks', '-c', 'core.quotepath=false', '-c', 'color.ui=false']

const ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GIT_EDITOR: 'true',
  GIT_SEQUENCE_EDITOR: 'true',
  GIT_MERGE_AUTOEDIT: 'no'
}

/**
 * When set (via `outputSink.run(fn, ...)`), every git process started inside that async call
 * streams its stdout/stderr, including hook output and --progress, to the function.
 */
export const outputSink = new AsyncLocalStorage<(text: string) => void>()

const PROGRESS =
  /^(remote: )?(Enumerating|Counting|Compressing|Writing|Receiving|Resolving|Total|Delta compression|Unpacking|Updating files)/

/** Error text without progress noise: carriage-return overwrites collapsed, progress lines dropped. */
function cleanError(text: string) {
  return text
    .split('\n')
    .map((l) => l.split('\r').filter(Boolean).pop() ?? '')
    .filter((l) => l.trim() && !PROGRESS.test(l.trim()))
    .join('\n')
    .trim()
}

/**
 * Runs a git command on many paths, handed over on stdin: thousands of them do not fit on a Windows command line.
 * `args` end where the paths would start.
 */
export const gitOnPaths = (cwd: string, args: string[], paths: string[]) =>
  git(cwd, [...args, '--pathspec-from-file=-', '--pathspec-file-nul'], { input: paths.join('\0') })

/** The git executable: "git" from PATH unless Preferences names one. */
let gitBinary = 'git'
export const setGitBinary = (p: string) => void (gitBinary = p.trim() || 'git')
export const getGitBinary = () => gitBinary

// Outside any output sink: the lookup is not part of what the user asked to see.
const gitDirOf = createGitDirs((repo) => outputSink.exit(() => run(repo, ['rev-parse', '--absolute-git-dir', '--show-prefix'])))

/** Extra environment for a command in `repo`: its git directory when the command can use it, so Git need not search. */
export async function gitDirEnv(repo: string, args: string[]): Promise<Record<string, string>> {
  const indexOnly = changesOnlyIndex(args)
  const dir = indexOnly || canNameGitDir(args) ? await gitDirOf(repo) : null
  if (!dir || (indexOnly && (await mayRunIndexHook(repo)))) return {}
  return { GIT_DIR: dir }
}

/** Asked every time, since a hook can be added at any moment. When unsure, assume there is one. */
const mayRunIndexHook = (repo: string) =>
  outputSink.exit(() => hasIndexHook(repo, (args, okCodes) => git(repo, args, { okCodes })).catch(() => true))

/** Runs the system git binary and resolves with stdout. Rejects with stderr on failure. */
export async function git(cwd: string, args: string[], opts: GitOptions = {}): Promise<string> {
  return run(cwd, args, { ...opts, env: { ...(await gitDirEnv(cwd, args)), ...opts.env } })
}

function run(cwd: string, args: string[], opts: GitOptions = {}): Promise<string> {
  const sink = outputSink.getStore()
  return new Promise((resolve, reject) => {
    const base = opts.noPrompt ? { ...ENV, GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' } : ENV
    const env = opts.env ? { ...base, ...opts.env } : base
    const child = spawn(gitBinary, [...BASE_ARGS, ...args], { cwd, env, windowsHide: true })
    const out: Buffer[] = []
    const err: Buffer[] = []
    child.stdout.on('data', (d: Buffer) => {
      out.push(d)
      sink?.(d.toString('utf8'))
    })
    child.stderr.on('data', (d: Buffer) => {
      err.push(d)
      sink?.(d.toString('utf8'))
    })
    child.on('error', (e) => reject(new Error(`Could not run git: ${e.message}`)))
    child.on('close', (code) => {
      const stdout = Buffer.concat(out).toString('utf8')
      if (code === 0 || (code !== null && opts.okCodes?.includes(code))) return resolve(stdout)
      const stderr = cleanError(Buffer.concat(err).toString('utf8'))
      reject(new Error(stderr || cleanError(stdout) || `git ${args[0]} exited with code ${code}`))
    })
    // Git can finish or reject a patch before consuming all input. Its exit status and stderr
    // remain authoritative; an early pipe closure must not become an uncaught process error.
    child.stdin.on('error', (e: NodeJS.ErrnoException) => {
      if (e.code !== 'EPIPE' && e.code !== 'EOF') reject(new Error(`Could not write to git: ${e.message}`))
    })
    child.stdin.end(opts.input)
  })
}
