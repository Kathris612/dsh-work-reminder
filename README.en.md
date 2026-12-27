# DSH Work Reminder

<img src="assets/icon-180.png" width="96" height="96" alt="DSH Work Reminder icon">

An unobtrusive end-of-turn reminder for DeepSeek Harness: an in-app text notice, a gentle chime, and a silent desktop notification when the app is in the background.

English | [简体中文](README.md) · [MIT License](LICENSE)

## Features

When an assistant turn ends, a reminder appears at the top center of the window. A normal completion shows a green “Task complete” notice and plays a short rising two-note chime.

- **App in the foreground:** an in-app notice and a chime, with no extra system notification.
- **App in the background:** a silent desktop notification when notifications are allowed, plus the chime. Clicking the notification returns to the matching conversation.
- **Out of the way:** the notice floats at the top center instead of covering the composer, send/stop controls, or primary sidebar actions. Hovering it or moving keyboard focus into it pauses its countdown until the pointer or focus leaves.
- **Distinct outcomes:** only a `turn/end` record whose reason is `completed` gets the green “Task complete” notice and rising chime. Errors are red; the length limit and blocked turns are yellow. When the result cannot be read, a neutral “Turn ended” notice avoids assuming success.
- **Bursts are grouped:** several top-level sessions finishing at once, or within about 0.3 seconds, produce one notice, one chime, and one desktop notification — for example, “3 tasks ended · 2 completed · 1 failed”.
- **Manual stop:** no completion notice or chime.
- Marking a session unread by hand, subagent sessions, and side chats do not raise reminders. Old history is not replayed after a restart.
- Notices stay for about 12 seconds, warnings for 18 seconds, and errors for 30 seconds. Click the main notice to open its session, or × to dismiss it. Copy follows the active DSH language (Chinese or English).

A reminder means one DSH session turn has stopped running. It is not a judgement about code, project quality, or build success. The plugin does not call a model, change a session, make network requests, store credentials, or write user files.

## Installation

The repository root is an installable DSH bundle: `dsh.bundle` in `package.json` points to `cordis.patch.yml`. There is no build step.

### DSH Desktop

Open **Plugins → Add plugin** and enter the repository URL:

```text
https://github.com/Kathris612/dsh-work-reminder
```

Restart DSH after installing or updating. If the old `dsh-completion-alert` plugin is installed, turn it off first so the same turn cannot trigger two reminders.

### DSH CLI

Replace `<profile>` with the profile that serves the Web UI:

```sh
dsh plugin --profile <profile> add github:Kathris612/dsh-work-reminder
```

Reopen DSH after installation.

## Sound and notification permissions

The chime is synthesized with the Web Audio API in real time. It needs no audio assets or network. If the host blocks autoplay, click once inside the DSH window before letting the assistant start work.

Background desktop notifications depend on the DSH host's notification permission. If system notifications are denied, in-app notices and the chime still work.

## Compatibility

Verified on DSH Desktop `0.4.0-rc.1` (Windows), while retaining compatibility with `0.3.0-rc.5`. The plugin uses DSH client slots, session status, and session event APIs; compatibility with other DSH versions depends on those interfaces.

## Development

Requires Node.js 22.13 or newer. There are no runtime dependencies.

```sh
npm test              # run reminder-logic tests with Node's built-in runner
npm run pack:check    # preview the package contents
```

Repository layout:

- `client.js` — client plugin: watches session status, resolves each turn's outcome, renders notices, and synthesizes the chime.
- `index.js` — host-side mount entry.
- `cordis.patch.yml` — bundle patch that mounts the `work-reminder` row in a profile.
- `locale/` — English and Chinese metadata for the Plugins page.
- `test/` — tests for finished-session selection, outcome classification, notice composition, and notification content.

## License

[MIT](LICENSE) © 2026 Kathris612
