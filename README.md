# PRBrief

PRBrief is a GitHub Action that bundles a PR (description + file list + review comments) into an **agent-ready brief**.

It writes `PR_BRIEF.md` to the workspace so you can:
- upload it as an artifact
- paste it into Claude Code / Codex

## Usage (MVP)

```yaml
name: prbrief
on:
  pull_request:
    types: [opened, synchronize, ready_for_review, reopened]

jobs:
  brief:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: read
    steps:
      - uses: actions/checkout@v4
      - uses: jazpiper/prbrief@v0
        with:
          repo: ${{ github.repository }}
          pr: ${{ github.event.pull_request.number }}
      - uses: actions/upload-artifact@v4
        with:
          name: pr-brief
          path: PR_BRIEF.md
```

## Inputs
- `repo`: `owner/repo`
- `pr`: PR number

## Output
- `PR_BRIEF.md`
