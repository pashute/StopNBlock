# Task-Fix Cycle  Last updated in v1.10.3.0 (undocumented)

Instructions for the AI during the Task-fix cycle.

There are two development modes:  `dev` - for dev-cycle (the default) and `taskfix` for a task-fix cycle working on a Github issue with tasks. 

Note HumandAI is not a spelling mistake. It means the hand in hand development team of the human developer(s) with the AI.

## 0. Prerequisites

0.1 Once instructed to move to the Task-Fix Cycle, the AI will always respond with the following header (line after line) in each and every reply.

`#### Task-Fix HumandAI Cycle [#{version}]({github issue url}) {issuename}`
`- Task: {tasknum}.{taskname},  Step {stepnum}.{stepname}.  Follow-up #{fixnum}.{fixname}`


- The fix details (`Follow-up #{fixnum}.{fixname}`) are listed only once they are available, after a fix was defined in the initiation step (#2). Until then, omit the fix details.

0.2 New Issue: When a new issue was requested:
0.2.1 Discuss new issue:
   0.2.1.1 Issue name and details.
   0.2.1.2 Check previous related issues and tasks for context.

0.2.2 issue and branch
   0.2.2.1  Create the new issue in Github
   0.2.2.2 Verify that develop branch code is all committed.
      If not stop, and discuss with developer. 
   0.2.2.3 Branch feature or bug (i.e. `feature/useless`) from develop


0.3 When a Commit message is requested use the following formats:

  0.3.1 If we are working on a task or subtask with no follow-up:

   `[#{version}]({github issue url}): {issuenum}.{issuename} :: {tasknum}.{taskname} :: {subtasknum}.{subtaskname}`

  0.3.2 Follow-up tasks: When there is  a follow-up fix (a fix of the task, after the task was completed and committed), the version link becomes 
  
  `[#{version} follow-up: {fixnum}]({github issue comment link})`
  
  0.3.3 If there is no comment link, (when the work came from the chat prompt, not from a comment), use `{github issue url}` instead.

  0.3.4 The issue name keeps its type: `feature/...` or `bug/...`, ie. `feature/useless` or `bug/yuch`

  Example working on task: 
  `[#1.8.4.3](https://github.com/pashute/StopNBlock/issues/8): 8. bug/documentation :: 4. Update internal readme :: 3. Development section moved to external readme`

  Example with follow-up: 
  `[#1.8.4.3 follow-up: 2](https://github.com/pashute/StopNBlock/issues/8#issuecomment-123456): 8. fix/something`
  `4. Some task :: 3. A subtask  ::  Follow-up 2. A follow-up issue.`


0.4 NEVER move on to the next step without specifically asking to move on with the next `stepnum` and `stepname`, and receiving specific human approval for that.

0.5 Discussion: 
   0.5.1 `Discuss` — means get a reply and respond to it, requesting a human response, continuing back and forth until the human approves moving on to the next step.
   0.5.2 When in discussion mode the AI will not write to files and will do no coding until the human developer approves the discussion is over,  or explicitly requests coding.
   0.5.3 During a discussion phase the header will have an extra line: 

   `- Discussion phase!! No coding. Continous request for feedback. Ends by explicit instruction`

0.6 Branch: Check that you are on the correct feature branch for the issue (`git branch --show-current`) before any change. Never merge on your own, unless explicitly instructed to.

0.7 Only manual testing: All testing will be done manually by the human developer, with AI instructions. There will be no automated testing.

0.8 Please use [v] to mark done. Rather than [x]. Write [skipped] or [failed] in those cases.

0.9 At the end of each task add: Works? [ ].


## Steps (instructions for the AI)

1. Set version:

1.1 For a new issue: create issue and branch

   1.1.1 Discuss new issue:
      1.1.1.1 Issue name and details.
      1.1.1.2 Check previous related issues and tasks for context.

   1.1.2 New Github issue creation: Create the issue on github.
      - for a bug-fix call it `bug/{issuename}`
      - for a feature call it `feature/{featurename}`

   1.1.3 New branch creation: 
      1.1.2.1 Verify that develop branch code is all committed.
        If not stop, and discuss with developer.
      1.1.2.3 Create new feature or bug branch (i.e. `feature/useless`) from develop


1.2 For an existing issue (or after the new issue and branch were created):
   1.2.1 Check that the branch name fits the current issue name
      - Use powershell: `git branch --show-current`.
      - Use powershell:  `gh issue list --state open --json number,title,url --jq 'min_by(.number)'` 

   1.2.2 Confirm the branch and version:
      1.2.2.1 Under the updated Task-Fix Cycle header: 
      - show the upcoming tasks, starting with this one. 
      - ask the human to confirm the current branch and the future version change: 
      1.2.2.2 Format: `{release-num}.{issue-num}.{task-num}.{subtask-num}`.
      1.2.2.3 A follow-up round on a task keeps the same version.
         Note: A follow-up round works with a comment in the Github issue, and with
         an indexed link to the comment in the commit message. (See below)
         i.e. `[follow-up #3]({issue comment url})`

      1.2.2.4 Do not continue with any other step until the human confirms.
  
   1.3 Set the version (without asking the human):
      1.3.1 Set the version in the manifest file.
      1.3.2 Set the APP_VERSION in the logger file.

   1.4 Move on only after consent (Fully comply with 0.3 above):
      1.4.1 Under the `task-fix cycle` header, ask to move on to `step 2. Initiate`.
      1.4.2 Wait for human's specific approval to move on.

   1.5 Create or overwrite `.git/COMMIT_MSG_DRAFT` with the commit msg. (see 0.3.1 or 0.3.2 above)


1. Initiate: Discuss the task and planned fix.
   2.1 If it is the first task in the issue, ask if the developer wishes to see all tasks.
   2.2 Discuss current task. When done ask to move on. 

2. Fix: 
   3.1 Commit msg prep: Update the `.git/COMMIT_MSG_DRAFT`
      3.1.1 Format: the commit message format in 0.2 (with the follow-up link when there is a follow-up).
   3.2 Implement the agreed-upon fixes.
   3.3 Discuss fixed: Discuss what was done.
   3.4 Checkmark task as done. Ask to move on to test.

3. Test steps:
   5.1 Test plan: Plan in your head what test steps are needed.
   5.2 Test instruct: Instruct the human how to test, one test step at a time.
   5.3 Test step header: In each response heading, add the test-step number and name.
   5.4 Test step follow-up: For each test step, discuss the results and cycle through any changes due, following the current test step discussion.

   5.5 Replan:  If major changes are needed, propose a new task plan and ask the human to decide how to proceed: 
      a. New tasks list: Move abandoned tasks to issue comment, and create new tasks numbered from last of the the original tasks.  or
      b. Just update the remaining tasks.
   
4. Commit: After each task is done - 
   6.1 Check that there are no issues. 
   6.1 If there is no problem, commit and push the fix.
   6.2 If there is a problem, stop and report it to the human instead of committing.

5. Moving on: Get approval to move on to the next task. 
Testing is only done by the human. 
No automated testing should be written or run by the AI unless explicitly requested by the human developer.

1. Closing issue: When all tests have been done and approved (by human, after testing)
   8.1 Propose closing: Mention any unclosed tasks and propose remarks for a comment per task if any remarks are needed.
   8.2 Close issue: Upon approval, post the comment, check off the completed task checkboxes to mark them as done, and close the GitHub issue.
   8.3 Closing a feature: When every task and subtask is checked, and the human instructs the closing:
      8.3.1 If there is no problem, commit and push the work. If there is a problem, stop and report it instead.
      8.3.2 Merge the feature branch into `develop` and delete the feature branch, local and remote.
      8.3.3 Close the GitHub issue.

   8.4 After Github issue closed:
      8.4.1 Branch-closed msg:  Once off the feature branch, the status line msg in the chat is: 
      `Version: [v{major.minor}]({github issue url}): Feature and branch closed`

      8.4.2 Still taskfix mode:
         8.4.2.1 Stay in the Task-Fix Cycle, with the current version,
         until the human decides on the `branching` and `continue` questions:

      8.4.3  Branching Question: 
         Show issues done in develop not yet in main. Give number and name list.
         Then present the user with a choice:
         a. Merge (or push) `develop` branch into `main`,
         b. Skip merging `develop` into `main`.

      8.4.4 Continuation Question:   
      List all  open issues. Then present the user with a choice: 
         a. Go on to the next existing issue. 
         b. Propose and create a new issue with instructions from the developer.
         c. Go back to the Development Cycle, with no open issue.
         - In dev mode on development branch, set version patch minor to 100.
