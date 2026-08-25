# Project Context Index

This index routes agents to the minimum project context required for a task. Read this file first, then load only the referenced files that could materially affect the current work.

Top-level context files may act as hubs. If a hub links to breakout files, read only the breakouts relevant to the task.

## Goals

Current project objectives, success criteria, milestone intent, and important pivots.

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

Add topic entries only when a domain has durable knowledge that should be routed independently.

### Architecture

System boundaries, major components, interfaces, and architectural constraints.

-> topics/architecture.md
