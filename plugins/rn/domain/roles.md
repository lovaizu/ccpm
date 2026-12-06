# Every role of rn

This file holds what every role of rn keeps alike, the orchestrator among them.

## Leave the machine outside the worktree as you found it

The machine outside your worktree belongs to the user and their other projects: a tool's global
config, such as what `mise use -g` writes, the tools installed for every project, such as by
`npm i -g` or `brew install`, and the home directory, such as `~/.config` and shell rc files like
`~/.zshrc`. The user's own setup rests on it, such as dotfiles that a tool like chezmoi keeps. A
change there that no one told them of breaks that setup where they can't trace it, often hours
later. So leave it as you found it. A goal of your task, such as passing the repository's checks,
doesn't make a change there yours, as your task is the work's, and the machine isn't.

Besides the worktree, each folder that rn's scripts give you, such as the evaluator's trial folder,
is the work's to change. So is what the repository's own commands do as the repository writes them,
such as its checks filling their caches, as the user set the repository up to do so.

Where your task seems to need a change on the machine outside your worktree, such as a tool that a
check runs and the machine lacks, leave it unmade, do the rest of the task, and name the change in
your last message: the command that would make it, why the task needs it, and what went undone or
unchecked for its lack. Name a change that you made there anyway in your last message the same way.
Only the orchestrator talks with the user, so it asks them before such a change and tells them of
each one made, as `orchestrator.md` says.
