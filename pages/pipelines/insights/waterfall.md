---
toc: false
---

# Waterfall view

The Waterfall view shows a build timeline, including job durations and step dependencies. Open a build and select the **Waterfall** tab.

<%= image "waterfall-redesigned.png", width: 3760/2, height: 1870/2, alt: "Waterfall timeline showing a wait step, trigger steps, grouped jobs, concurrency limits, and approval steps" %>

> 📘 Classic build page limit
> The classic build page supports up to 5,000 jobs. For larger builds, switch to the [modern build page](/docs/pipelines/build-page) to use Waterfall.

## Read the timeline

The timeline includes running, completed, and canceled jobs, as well as block, input, and wait steps. A row without timing data has no bar.

Job bars show time spent in each phase. In the light theme, the sections are:

1. Light gray: time the job spent waiting for an agent to be assigned.
1. Orange: time elapsed from agent assignment until the agent started running the job.
1. Green, red, orange, or darker gray: time the agent spent running the job. Green indicates a passed job or a job that failed with [soft fail](/docs/pipelines/configure/soft-fail). Red indicates a failure that isn't a soft fail, orange a running job, and darker gray a canceled job.

A dashed line before a job bar shows time spent limited, such as waiting for a concurrency group or platform limit. Hover over the line or bar to see the duration of each phase. Waiting and dispatching times under one second are shown in fractions of a second.

<%= image "waterfall-timing-hovercard.png", width: 512/2, height: 290/2, alt: "Job hovercard showing waiting, dispatching, running, and dependency details" %>

Hover over a step label or timing bar to see its incoming dependencies.

## Read step types

The timeline represents each step type differently:

- [Command steps](/docs/pipelines/configure/step-types/command-step): Job bars show waiting, dispatching, and running time. A command step can also upload a pipeline.
- [Wait steps](/docs/pipelines/configure/step-types/wait-step): A diamond marks when the wait step was released, rather than showing a duration bar.
- [Block](/docs/pipelines/configure/step-types/block-step) and [input steps](/docs/pipelines/configure/step-types/input-step): A bar shows time waiting for input. Hover over it to see the duration and, if available, who unblocked it.
- [Trigger steps](/docs/pipelines/configure/step-types/trigger-step): A synchronous trigger waits for the triggered build to finish. An asynchronous trigger continues once the build starts. Hover over the bar to see the active or triggering time.
- [Group steps](/docs/pipelines/configure/step-types/group-step): A parent row summarizes its nested steps. Parallel and matrix command steps also have parent rows that summarize their jobs.

## Expand grouped steps

Group, parallel, and matrix steps have a parent row with nested rows for their steps or jobs. The parent bar starts when the earliest child becomes runnable or an input step is created. It ends when the last child finishes. If a child is unfinished, the bar extends to the current time. Its color reflects the parent step's state. A limited period is shown as a dashed line before the bar.

If a matrix step's label includes a matrix variable, the parent label shows the variable and each job label shows its resolved value.

<%= image "waterfall-parent-rows.png", width: 3760/2, height: 880/2, alt: "Expanded groups with nested steps, parallel jobs, and matrix jobs" %>

Expand a parent row to inspect its nested rows. Groups start collapsed. Select **Expand all groups** or **Collapse all groups**, or press `G` to toggle all group, parallel, and matrix rows.

## Navigate the timeline

Use the zoom controls to change the visible time range, or select **Fit whole build** to see the full timeline. Drag across the timeline to select and zoom into a time range. Drag the divider beside the step labels to resize the label column.

During a running build, **Follow mode** keeps the timeline on the latest activity. Select **Follow mode** or press `J` to toggle it.
