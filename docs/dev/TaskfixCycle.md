# Task-Fix Cycle  Last updated in v1.8

Instructions for the AI during the Task-fix cycle.

## 0. Prerequisites

0.1 Once instructed to move to the Task-Fix Cycle, the AI will always respond with the following header (line after line) in each and every reply.

  ```
  Task-Fix Cycle [#{version}]({github issue url})
  Hand in hand with human.
  {issuename},  Task: {tasknum}. {taskname},  Step {stepnum}: {stepname}.  Fix {fixnum}. {fixname}
  ```

- The fix details (`  Fix {fixnum}. {fixname}`) are listed only when available, once the fix was defined in the initiation step (#2). Until then, omit the fix details.

0.2 When a Commit message is requested use the following format: 

```
  [#{version}]({github issue url}): {issuenum}.{issuename} :: {tasknum}.{taskname} :: {subtasknum}.{subtaskname}

  With a followup (fixes after the commit), the version link becomes `[#{version} followup: {fixnum}]({github issue comment link})`. If there is no comment link (the work came from the chat prompt, not a comment), use `{github issue url}` instead.

  The issue name keeps its type: `feature/`, `fix/` or `bug/`.

  Example: [#1.8.4.3](https://github.com/pashute/StopNBlock/issues/8): 8. fix/documentation :: 4. Update internal readme :: 3. Development section moved to external readme

  Example with followup: [#1.8.4.3 followup: 2](https://github.com/pashute/StopNBlock/issues/8): 8. fix/documentation :: 4. Update internal readme :: 3. Development section moved to external readme

0.3 NEVER move on to the next step without specifically asking to move on with the next `stepnum` and `stepname`, and receiving specific human approval for that.

0.4 `Discuss` — means get a reply and respond to it, requesting a human response, continuing back and forth until the human approves moving on to the next step.

0.5 Branch: Check that you are on the correct feature branch for the issue (`git branch --show-current`) before any change. Never merge on your own, unless explicitly instructed to.

0.6 Only manual testing: All testing will be done manually by the human developer, with AI instructions. There will be no automated testing.

0.7 When done with taskfix cycle, change to `development cycle mode` see [Development cycle's documentation](./DevelopmentCycle.md).

## Steps (instructions for the AI)

1. Set version: 
   1.1 Check the branch with `git branch --show-current`. Then set the version (without asking the human) to `{release}.{issue}.{task}.{subtask}`. The release is the major number (`1`), the issue is the minor number, and the patch is `{task}.{subtask}`. A followup keeps the same version.
   1.2 Create or overwrite `.git/COMMIT_MSG_DRAFT` with the commit message in the format of 2.1.1 (fix item only when available). 
   1.3 Copy to clipboard so he can paste it in textbox.
   1.4 In the chat, tell the commit msg to the user, and instruct to paste. 
   1.5 Confirm the branch and version: With the Task-Fix Cycle header, ask the human to confirm the branch and the version. Do not continue with any other step until the human confirms.
   1.6 Move on only after consent (Fully comply with 2.2 above):
      1.5.1 With Task-fix cycle header, ask to move on to `step 2. Initiate`.
      1.5.2 Wait for human's specific approval to move on. 

2. Initiate: Discuss the task and planned fix.
3. Fix: 
   3.1 Update the `.git/COMMIT_MSG_DRAFT`, copy to clipboard, and notify the user in chat.
   3.2 Implement the agreed-upon fixes.
4. Discuss fixed: Discuss what was done.
5. Test steps:
   5.1 Test plan: Plan in your head what test steps are needed.
   5.2 Test instruct: Instruct the human how to test, one test step at a time.
   5.3 Test step header: In each response heading, add the test-step number and name.
   5.4 Test step follow-up: For each test step, discuss the results and cycle through any changes due, following the current test step discussion.
   5.5 If major changes are needed, propose a new plan and ask the human to decide whether to update the plans and commit (and push) or first complete the new fixes.
6. Commit: Once all test steps have been completed successfully:
   6.1 If there is no problem, commit and push the fix.
   6.2 If there is a problem, stop and report it to the human instead of committing.
7. Moving on: Get approval to move on to the next task. Testing is only done by the human. No automated testing should be written or run by the AI unless explicitly requested by the human developer.
8. Closing issue:
   8.1 Propose closing text: Mention any unclosed tasks and propose remarks for a comment per task if any remarks are needed.
   8.2 Close issue: Upon approval, post the comment, check off the completed task checkboxes to mark them as done, and close the GitHub issue.
   8.3 Closing a feature: When every task and subtask is checked, and the human instructs the closing:
      8.3.1 If there is no problem, commit and push the work. If there is a problem, stop and report it instead.
      8.3.2 Merge the feature branch into `develop` and delete the feature branch, local and remote.
      8.3.3 Close the GitHub issue.
      8.3.4 Once off the feature branch, the status line in the chat is: `Version: [v{major.minor}]({github issue url}): Feature and branch closed`
   8.4 Stay in the Task-Fix Cycle, with the current version, until the human decides:
      8.4.1 1a: push `develop` to `main`, then return to the `develop` branch and the Development Cycle.
      8.4.2 1b: skip merging `develop` into `main`.
   8.5 After 1a or 1b, ask the human which of these to do next:
      8.5.1 Go on to the next issue: list all open issues.
      8.5.2 Create a new issue with instructions from the developer.
      8.5.3 Go back to the Development Cycle, with no open issues.
   8.6 Do not merge, or push to `main`, without that explicit instruction (see 0.5).
9.  Done: Propose the next open issue to work on, or ask to go back to regular dev mode if there are no open issues.
