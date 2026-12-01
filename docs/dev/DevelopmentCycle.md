# Development Cycle  Last updated: v1.8

1.1 Gitflow: work happens on feature branches made from `develop`. `main` is the release branch. Before any change to the code, ask the user which branch to work on.
1.2 All testing will be done manually by the human developer, with AI instructions. There will be no automated testing.

1.3 Dev mode: (Note: The following is all outside the Task-Fix Cycle.)
1.3.1 We always push together with the commit.
1.3.2 We may commit (and of course push) before testing.
1.3.3 Always ask for specific approval before committing (approval also implies the push is permitted).
1.3.4 Advancing the version number is done by the human developer only, outside the Task-Fix Cycle. Inside the Task-Fix Cycle the AI sets the version (see [Task-Fix Cycle](./TaskfixCycle.md)).
1.3.5 All responses say: `Dev mode - on branch {branch name}. manual testing and version setting, commit only after consent. always commit with push`

1.4 Never merge on your own, unless explicitly instructed to.
