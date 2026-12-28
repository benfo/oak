# Changelog

Notable changes to Oak, newest first. Each release also has notes on its [GitHub release page](https://github.com/benfo/oak/releases).

## 0.1.33

### Changed

- Faster History and staging. Selecting a commit, and staging or unstaging files and lines, no longer make Git search for the repository each time. Each took a second or more where that search is slow, such as on some Windows domain accounts. If a `post-index-change` hook is set up, staging still lets Git find the repository.

### Fixed

- Saving a copy of a file from a commit and reading a repository's Git settings skip the same search.

## 0.1.32

### Changed

- Faster Git reads. Oak finds each repository's git directory once per session instead of on every read, so opening a repository and stepping through History are quicker where that search is slow, such as on Windows domain accounts. Commands that can run hooks still let Git find it.

## 0.1.31

### Added

- Image previews. PNG, JPEG, GIF, WebP, AVIF, BMP and ICO files show as images, before and after side by side, instead of a binary diff, as SVG files already did.
- Show in Explorer from History. Files listed in History and folders in file trees have Show in Explorer in their menu. A file that is no longer in the working copy says so.

### Fixed

- A remote that was added but never fetched counts as a remote: Fetch and Pull work, and the status bar says Not fetched yet instead of No remotes.
- The status bar's repository facts appear together when a repository opens, instead of shifting as each one arrives.
- Zooming on the Welcome screen shows the zoom controls.

## 0.1.30

### Added

- Clean up repository. In the command palette or the toolbar's More actions menu, it reports branches, storage and leftover state in one dialog, then deletes the merged or gone branches you tick and compacts the repository with `git gc`.
- Worktree support. A branch checked out in another worktree is marked "worktree" in the sidebar and branch switcher. Checking it out opens that worktree instead, and its Delete is disabled with the reason. Clean up repository also offers, unticked, a finished branch held by a worktree with nothing uncommitted, and removes the worktree and then the branch.

### Changed

- Oak now runs on Electron 45.

### Fixed

- Staging, unstaging and discarding thousands of files at once works on Windows.
- Moving the selection in Changes is much faster with thousands of changed files.
- Branches refresh when a worktree is added, removed or switches branch, and a linked worktree shows branch changes made elsewhere without a focus refresh.
- A recent repository that is now a plain folder inside another repository is explained and removed from the recent list.

## 0.1.29

### Added

- Colour-blind friendly diff colours. Preferences > Diffs > Diff colours (or Switch diff colours in the command palette) swaps red and green for blue and orange, which stay distinct with red-green colour blindness. It works on top of any theme, also colours status letters and line counts, and underlines changed words.
- Windows high contrast. With a Windows contrast theme, selections, focus, changed words, find matches, the current hunk, picked lines and split lines stay visible.

### Fixed

- In History, Alt+Up after an Alt+Down walk goes back up the branch you came from, and otherwise prefers the checked-out branch.
- Selecting Working changes in History is as quick as in Changes.

## 0.1.28

### Added

- Step along a commit's line. In History, Alt+Down moves to the next commit on the selected commit's line (its first parent) and Alt+Up to the commit that continues it, skipping other branches' rows. Commit details link that child beside the parents.
- SynthWave '84 theme, with a soft glow on syntax-coloured code. Custom theme files can turn the same glow on with `"glow": true`.

### Fixed

- Bitbucket remotes using ssh.bitbucket.org are recognised, so Open in browser, Copy link and Open pull request work for them.

## 0.1.27

### Added

- Expand hidden context in diffs. Hunk headers have Expand down, Expand up and Expand all buttons (20 lines a click), and E expands around the cursor. Expanded lines work with staging, find and ignore whitespace.

## 0.1.26

### Added

- Back and Forward. Alt+Left and Alt+Right step back and forward through the places you have visited, such as commits, files and views, like a browser. Also in the command palette as Back and Forward.

## 0.1.25

### Added

- Keyboard checkout and copy. Enter on a sidebar branch checks it out; clicking still previews its commit. In a file list, Ctrl+C copies the relative path and Ctrl+Shift+C the full path. In a diff, Ctrl+Shift+C copies the cursor line's location as path:line, also offered in the Copy menu.

### Fixed

- Folders beside file names in Changes and History keep their punctuation in place, so .mca shows as .mca instead of /mca., and folders no longer show a stray slash.

## 0.1.24

### Added

- Status bar. A bar along the bottom shows results, hints and running operations, so a finished action says what happened without a toast. Errors, warnings and anything with buttons still appear as toasts, now restyled.

## 0.1.23

### Added

- Squash and fixup. Select a range of commits in History with Shift+click or Shift+arrows, then choose Combine commits from the menu, the summary buttons or the command palette. An Undo toast follows, and pushed commits warn that a force push will be needed. Oak refuses with a reason when the working tree is dirty, a merge commit is in the way or the list is a file history.
- Big repositories open progressively. Branches, stashes and the commit list show as they arrive instead of all at once, and the sidebar counts show an ellipsis until they are in. Focusing the window refreshes less often, so repeat refreshes do far fewer git calls.

### Fixed

- A History row shows at most 6 ref badges plus a +N chip, and the commit menu lists at most 12 branches, so clicking a commit in a repository with thousands of refs no longer takes seconds.
- Typing in a menu keeps searching for a second after the first letter, so "ch" or "squash" finds the item.

## 0.1.22

### Added

- SVG preview. An SVG in Changes or History opens as a picture, with a Diff | Preview switch at the start of the title to see the text diff instead. Before and after sit side by side on a checkerboard at the file's own proportions, and an added or deleted file shows one side. Press Ctrl+Shift+V, or search the command palette for Toggle preview, to switch. SVGs are drawn as images, so scripts inside them never run.
- Open in editor. Open a file at the cursor's line, or the repository, in VS Code, Cursor, Sublime Text, Notepad++ or a custom command, chosen in Preferences under External tools. Files an editor cannot edit, such as images, documents and archives, offer Open with default app instead.
- Open in browser, Open pull request and Copy link. Reach the repository, a branch, a commit, a file or a line on GitHub, GitLab, Bitbucket and Azure DevOps. Oak never offers a page that would not exist, such as a commit that has not been pushed.
- Commit options. A menu beside Amend with Skip hooks, Sign off, Sign commit (follow Git config, always or never) and Allow empty commit. The options apply to one commit, a label beside the button names any that are on, and Commit & Push also skips the push hook when hooks were skipped.
- WIP commits. The command palette has WIP commit (skip hooks), WIP commit and push (backup) and Undo WIP commit (keep changes): a save point that stages everything and commits it as WIP without hooks or signing.

### Changed

- Small windows. The diff toolbar wraps instead of switching layout at a fixed width, History drops its Commit, then Date, then Author columns as the list narrows, the file list and diff keep a minimum size, and the largest zoom steps are held back in a window too small for them.
- Side-by-side diffs scroll together sideways as well as vertically, and each side stops at its own end.
- Right-click menus use one order everywhere: actions, explore (compare, history, blame), go elsewhere (open in editor, browser), Copy, then destructive actions last.
- The staged, unstaged or untracked label is gone from the Changes diff title. The list section and the diff's buttons already say which one it is.

### Fixed

- History no longer shows two stacked horizontal scrollbars in a narrow window, and its column header now follows the list when it scrolls sideways.

## 0.1.21

### Added

- File type icons. Show an icon for each file and folder in Changes and in a commit's files. Choose Simple (quiet monochrome glyphs) or Colour in Preferences under Appearance, or search the command palette for File icons. They are off until you choose one, and rows keep their size either way. The Colour icons come from Material Icon Theme (MIT), credited in THIRD-PARTY-NOTICES.md.
- Focus mode keeps the file list. Press F11 to expand the code area and the file list stays beside the diff, in Changes and in History. Press F to hide or show that list, and F11 again to restore your layout.
- Sidebar icon rail. Ctrl+[ collapses the sidebar to a strip of view icons: Changes with its count, History and Blame. Ctrl+1 to Ctrl+3 switch between them, and Ctrl+[ again brings the sidebar back.

### Fixed

- Escape leaves focus mode while the History All files tree has focus.

## 0.1.20

### Added

- Ignore whitespace changes. Hide edits that only change spaces, tabs or line endings from the diff options menu, in Changes and in History. Added and removed blank lines stay visible, and a file with only whitespace changes stays in the list with a way to show them. The filter is off again when Oak restarts.
- Branch and tag menus in History. Right-click a branch or tag label on a commit to open the menu for that ref, or press Shift+Menu on the selected commit. A commit with several refs offers a short list first. The commit menu no longer opens other menus.

### Fixed

- Long commit messages scroll on their own, with the subject and author kept in view.
- Tooltips look and behave the same everywhere.

## 0.1.19

### Added

- Find in diffs and file previews. Press Ctrl+F in History or Changes to search inline and side-by-side diffs and commit file previews, step through matches, and jump to a line with `:N`. Escape closes find.
- The shortcut reference (Ctrl+/) searches by the keys you press and says which view or control owns each shortcut.

### Fixed

- Escape exits a file's history, as it does for a comparison, from the commit list or the banner.
- The command palette layout is tidier.

## 0.1.18

### Added

- Blame. See who last changed each line, step back to the version before a line's commit, find text in the file, and open the commit in History at the file and line it changed. Open it from a file's menu or the palette (Blame file...); Ctrl+3 returns to it.
- Optional markers for spaces and tabs in diffs and Blame, from Preferences, the diff toolbar or the palette.

## 0.1.17

### Added

- Hide noisy branches. Hide branches by pattern (for example `dependabot/*`) or hide remote-only branches, per repository, in the sidebar and the History graph. Set them in the new Repository tab in Preferences, which previews the matches. The checked-out branch is never hidden and History shows how many are hidden.

### Fixed

- The History commit menu keeps everyday actions flat and groups the rest under Compare, Merge / Rebase, Undo and More. Branch and tag menus use the same order.
- Merging a branch that the current branch already contains says there is nothing to merge.
- V switches the changed-files list or tree view from the diff as well as from the file lists.
- Opening Oak with flags before the folder now opens the right folder.

## 0.1.16

### Added

- Transit-map look. The Light and Dark themes are restyled as a transit map, and the commit graph draws stations as rings with filled dots for merges.

### Fixed

- The diff toolbar hides the file counter when only one file is shown.
- Long lists in the graph, History files and diff are virtualized for smoother scrolling.

## 0.1.15

### Added

- List or tree for changed files. Press V in a file list, or use the button in its header, to group changed files by folder in Changes and in a commit's files in History. Selecting a folder in Changes selects every file in it.

### Fixed

- The commit message box clears a pre-filled merge message when the merge ends without using Oak's Commit button.
- History no longer flashes a flat file list before the tree appears when stepping between commits.
