# Development Cycle  Last updated: v1.9.2.100 (development branch)

Note: There are two modes of development: `dev cycle` (the default, also called `dev` mode), and `task-fix cycle` (`taskfix` mode) when working on a github issue with tasks listed in it.

1. dev mode msg: 
1.1 All responses open with a two line dev mode message. 
1.2 format: 
 ```
 # Dev mode - on branch {branch name}. 
 - Manual testing and version setting, commit only after consent. always commit with push`
```

2. Gitflow: 
2.1 work happens on feature branches made from `develop`. 
2.2 `main` is the release branch. 
2.4 Before any change to the code, ask the user which branch to work on.
2.5 All testing will be done manually by the human developer, with AI instructions. 
2.6 There will be no automated testing.

3. Commit and version:
2.2 We always push together with the commit.
2.3 We may commit (and of course push) before testing.
2.4 Always ask for specific approval before committing (approval also implies the push is permitted).

2.5 Version increase: 

2.5.1 Subtask 100. Version keeps the last issue and task, but the subtask becomes 100. 
- this patch minor is increased by 1 for each undocumented fix batch.

2.5.2 IMPORTANT! Human only: In the `dev` cycle (not the `task-fix` cycle) version increase is done by the human developer only, unless explicitly requested by the human in detail.

2.5.3 See `task-fix` cycle instructions for version increase in that mode.

2.6 AI should never merge branches on its own, unless explicitly instructed to by the human.
