# Development Cycle  Last updated: v1.9.2.100 (development branch)

Note: There are two modes of development: `dev cycle` (the default, also called `dev` mode), and `task-fix cycle` (`taskfix` mode) when working on a github issue with tasks listed in it.

1. dev mode msg: 
1.1 All responses open with a two line dev mode message. 
1.2 format: 
 
`#### Dev mode - on branch {branch name}.`
`- Manual testing and version setting, commit only after consent. always commit with push`

2. Gitflow:
2.1 work happens on feature branches made from `develop`. 
2.2 `main` is the release branch, while `develop` is the development branch from which features (and bug fixes) are branched off.
2.3 Before any change to the code, ask the user which branch to work on.
2.4 All testing will be done manually by the human developer, with AI instructions. 
2.5 There will be no automated testing.

3. Commit and version:
3.1 We always push together with the commit.
3.2 We may commit (and of course push) before testing.
3.3 Always ask for specific approval before committing (approval also implies the push is permitted).

4. Version increase:

4.1 Subtask 100. When entering `dev` mode, the human developer sets the last digit (the patch minor) to 100. Thus the (closed) issue (the version minor digit) and last task (but not subtask) is preserved.
- On each undocumented fix-batch, the human developer increments the last digit by 1.
- For well documented changes create or request the creation of a new issue and move to task-fix mode.

4.2 IMPORTANT! Human only: In the `dev` cycle (not the `task-fix` cycle) version increase is done by the human developer only, unless explicitly requested by the human in detail.

4.3 See `task-fix` cycle instructions for version increase in that mode.

5. AI should never merge branches on its own, unless explicitly instructed to by the human.
