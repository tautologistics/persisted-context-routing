# Project Context Index

This index routes agents to the minimum project context required for a task. Read this file first, then load only the referenced files that could materially affect the current work.

Top-level context files may act as hubs. If a hub links to breakout files, read only the breakouts relevant to the task.

## Standing Handoff Rule

Meaning of "launch next", "start next", and equivalent short requests after completing a task, including the per-runtime step-6 launch mechanism (Codex task/worktree vs Claude Code task chip).

-> launch-next.md

## Goals

Current project objectives, success criteria, compatibility requirements, and non-goals.

-> goals.md

## Current State

What currently works, active work, blockers, recent material changes, and immediate next steps.

-> current.md

Load only the linked `current/` subfiles that are relevant to the task.

## Decisions

Authoritative architectural and implementation decisions, including superseded decisions that explain current constraints.

-> decisions.md

## Tasks

Important open, blocked, deferred, completed, cancelled, rejected, or superseded context-level tasks.

-> tasks.md

Load only the linked `tasks/` disposition files that are relevant to the task.

## Subject Context

### Plugin Marketplace

Repository layout, marketplace manifests, validation commands, and compatibility constraints for Codex and Claude Code plugins.

-> topics/plugin-marketplace.md

### Adaptive Orchestration Skill

Planned sibling skill for model, reasoning, delegation, context-budget, escalation, and verification policy.

-> topics/adaptive-orchestration.md
