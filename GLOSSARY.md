# TypeScript App Template

A private starting point for independent, self-hosted TypeScript web apps. This repo is the Template; each new project is an App generated from it.

## Language

**Template**:
This repository: the shared starting point that Apps are generated from.
_Avoid_: Boilerplate, starter, scaffold

**App**:
A repository generated from the Template that owns its own database and deploys on its own.
_Avoid_: Project, service, instance

**Example feature**:
The small demo inside the Template that proves the stack works end to end and that every App removes.
_Avoid_: Sample app, demo feature

**Task**:
The Example feature's one domain object: an item on a to-do list that is either open or done.
_Avoid_: Todo, item, bookmark

**Integration checkout**:
The main clone of a repository, kept on `main`, where finished work is integrated; feature work happens in worktrees instead.
_Avoid_: Main worktree, primary checkout

**Release**:
A versioned, published image of an App, with a semver tag and release notes. Publishing a Release makes a version available; it never runs it, so a Release is not a deploy.
