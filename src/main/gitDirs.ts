import { existsSync } from 'fs'
import path from 'path'

/**
 * Commands that only read and never run hooks. Everything else keeps Git's own discovery, because a hook would
 * inherit GIT_DIR and could then act on the wrong repository.
 */
const READS = new Set([
  'blame',
  'cat-file',
  'count-objects',
  'diff',
  'diff-tree',
  'for-each-ref',
  'log',
  'ls-tree',
  'merge-base',
  'rev-list',
  'rev-parse',
  'show',
  'show-ref',
  'status'
])

/** Whether a command may be told its git directory instead of finding it. */
export function canNameGitDir(args: string[]) {
  let i = 0
  while (args[i] === '-c') i += 2
  const [command, ...rest] = args.slice(i)
  if (command === 'config') return rest[0] === '--get' || rest[0] === '--get-regexp' || (rest[0] === '--local' && rest[1] === '--list')
  if (command === 'symbolic-ref') return rest.includes('--short')
  if (command === 'stash' || command === 'worktree') return rest[0] === 'list'
  if (command === 'reflog') return rest[0] === 'show'
  if (command === 'remote') return !rest.length || rest[0] === 'get-url'
  if (command === 'branch') return rest[0] === '-r'
  // Opening a folder asks where its repository starts, which only discovery can answer.
  return READS.has(command) && !rest.includes('--show-toplevel')
}

/** Staging and unstaging: they change only the index, so the one hook they can run is post-index-change. */
export function changesOnlyIndex([command, ...rest]: string[]) {
  if (command === 'add') return true
  if (command === 'reset') return rest[0] === '-q'
  return (command === 'apply' || command === 'rm') && rest.includes('--cached')
}

/** Whether a post-index-change hook may run, as a file (`core.hooksPath` included) or from config (Git 2.54 and later). */
export async function hasIndexHook(repo: string, read: (args: string[], okCodes?: number[]) => Promise<string>) {
  const [file, events] = await Promise.all([
    read(['rev-parse', '--git-path', 'hooks/post-index-change']),
    read(['config', '--get-regexp', '^hook\\..*\\.event$'], [1])
  ])
  const hook = path.resolve(repo, file.trim())
  return existsSync(hook) || existsSync(`${hook}.exe`) || events.includes('post-index-change')
}

/**
 * Remembers each repository's git directory. Finding it can take most of a second per command on Windows domain
 * accounts. `discover` must run Git normally, so its ownership check still happens once per session.
 */
export function createGitDirs(discover: (repo: string) => Promise<string>) {
  const known = new Map<string, Promise<string | null>>()

  const find = async (repo: string) => {
    const [dir, prefix] = (await discover(repo)).split(/\r?\n/)
    // With GIT_DIR set Git takes the current folder as the top of the working tree, so a subfolder cannot use it.
    return dir && !prefix ? dir : null
  }

  return async function gitDirOf(repo: string): Promise<string | null> {
    const remembered = known.get(repo)
    if (remembered) {
      const dir = await remembered.catch(() => null)
      if (dir && existsSync(path.join(dir, 'HEAD'))) return dir
      // Deleted, moved or not a repository when asked: look again.
      if (known.get(repo) === remembered) known.delete(repo)
    }
    let lookup = known.get(repo)
    if (!lookup) {
      lookup = find(repo)
      known.set(repo, lookup)
    }
    return lookup.catch(() => null)
  }
}
