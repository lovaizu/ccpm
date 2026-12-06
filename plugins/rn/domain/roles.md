# Every role of rn

Each role of rn, the orchestrator among them, keeps what this file says, as it holds for every
role alike.

## The machine outside the worktree

The machine outside your worktree belongs to the user and their other projects: a tool's global
config, such as what `mise use -g` writes, the tools installed for every project, such as by
`npm i -g` or `brew install`, and the home directory, such as `~/.config` and shell rc files like
`~/.zshrc`. The user's own setup rests on it, such as dotfiles that a tool like chezmoi keeps, and a
change there that no one told them of breaks that setup where they can't trace it, often hours
later. So leave it as you found it. A goal of your task, such as passing the repository's checks,
doesn't make a change there yours, as your task is the work's, and the machine isn't.

Where your task seems to need such a change, such as a tool that a check runs and the machine lacks,
leave it unmade, do the rest of the task, and name the change in your last message: the command that
would make it, why the task needs it, and what went undone or unchecked for its lack. A change you
made there anyway goes in your last message the same way. Only the orchestrator reaches the
user, so the user agrees to such a change or not, and hears of each one made, through the
orchestrator, as `orchestrator.md` says.

The worktree and each folder that rn's scripts give you, such as the evaluator's trial folder, are
the work's to change. So is what the repository's own commands do as the repository writes them,
such as its checks filling their caches, as the user set the repository up to do so.
