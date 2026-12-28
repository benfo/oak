import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { git, outputSink } from '../src/main/git.ts'
import { canNameGitDir, createGitDirs } from '../src/main/gitDirs.ts'

let root: string
const sh = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8' })

function makeRepo(name: string) {
  const repo = path.join(root, name)
  mkdirSync(path.join(repo, 'sub'), { recursive: true })
  sh(repo, 'init', '-q', '-b', 'main')
  writeFileSync(path.join(repo, 'sub', 'a.txt'), 'one\n')
  sh(repo, 'add', '-A')
  sh(repo, 'commit', '-qm', 'first')
  return repo
}

const discover = (counter: { calls: number }) => async (repo: string) => {
  counter.calls++
  return sh(repo, 'rev-parse', '--absolute-git-dir', '--show-prefix')
}

before(() => (root = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'oak-git-dirs-')))))
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }))

test('only commands that read may be told their git directory', () => {
  const reads = [
    ['status', '--porcelain'],
    ['-c', 'core.quotepath=off', 'log'],
    ['config', '--get', 'merge.tool'],
    ['config', '--local', '--list', '-z'],
    ['symbolic-ref', '--short', '-q', 'HEAD'],
    ['stash', 'list'],
    ['remote'],
    ['branch', '-r', '--contains', 'HEAD'],
    ['diff-tree', '-r', '-M', '-z', '--numstat', 'HEAD']
  ]
  const others = [
    ['commit', '-F', '-'],
    ['-c', 'core.longpaths=true', 'worktree', 'remove', '--', 'x'],
    ['switch', 'main'],
    ['push'],
    ['add', '-A'],
    ['stash', 'pop'],
    ['remote', 'add', 'origin', 'x'],
    ['branch', '-D', 'x'],
    ['config', '--global', 'user.name', 'T'],
    ['config', '--local', 'user.name', 'T'],
    ['rev-parse', '--show-toplevel'],
    ['--version']
  ]
  for (const args of reads) assert.equal(canNameGitDir(args), true, args.join(' '))
  for (const args of others) assert.equal(canNameGitDir(args), false, args.join(' '))
})

test('a repository is discovered once, also for commands that start together', async () => {
  const repo = makeRepo('once')
  const counter = { calls: 0 }
  const gitDirOf = createGitDirs(discover(counter))
  const dirs = await Promise.all([gitDirOf(repo), gitDirOf(repo), gitDirOf(repo)])
  dirs.push(await gitDirOf(repo))
  assert.equal(new Set(dirs).size, 1)
  assert.equal(path.normalize(dirs[0]!), path.join(repo, '.git'))
  assert.equal(counter.calls, 1)
})

test('a git directory that went away is looked up again', async () => {
  const repo = makeRepo('moved')
  const gitDirOf = createGitDirs(discover({ calls: 0 }))
  assert.ok(await gitDirOf(repo))
  renameSync(path.join(repo, '.git'), path.join(repo, 'gone'))
  assert.equal(await gitDirOf(repo), null)
  renameSync(path.join(repo, 'gone'), path.join(repo, '.git'))
  assert.ok(await gitDirOf(repo))
})

test('reads give the same answer in a subfolder and in a linked worktree', async () => {
  const repo = makeRepo('places')
  const linked = path.join(root, 'linked')
  sh(repo, 'worktree', 'add', '-q', '-b', 'side', linked)
  writeFileSync(path.join(repo, 'sub', 'a.txt'), 'two\n')
  writeFileSync(path.join(linked, 'new.txt'), 'new\n')
  for (const cwd of [repo, path.join(repo, 'sub'), linked])
    for (const args of [
      ['status', '--porcelain=v2', '--branch'],
      ['diff', '--', '.'],
      ['symbolic-ref', '--short', 'HEAD']
    ])
      assert.equal(await git(cwd, args), sh(cwd, ...args), `${cwd}: ${args.join(' ')}`)
})

test('hooks do not see a git directory chosen by Oak', async () => {
  const repo = makeRepo('hooks')
  const seen = path.join(repo, 'seen.txt').replace(/\\/g, '/')
  // Git gives hooks its own relative GIT_DIR in some cases; an absolute one would come from Oak.
  writeFileSync(path.join(repo, '.git', 'hooks', 'pre-commit'), `#!/bin/sh\necho "dir=$GIT_DIR" > "${seen}"\n`, { mode: 0o755 })
  await git(repo, ['status'])
  await git(repo, ['-c', 'user.name=T', '-c', 'user.email=t@example.com', 'commit', '--allow-empty', '-qm', 'second'])
  assert.match(readFileSync(seen, 'utf8'), /^dir=(\.git)?\s*$/)
})

test('the lookup stays out of streamed output', async () => {
  const repo = makeRepo('stream')
  let streamed = ''
  const out = await outputSink.run(
    (text) => (streamed += text),
    () => git(repo, ['rev-parse', 'HEAD'])
  )
  assert.equal(streamed, out)
})
