# Shared ChatGPT desktop integration

An agent surface embedded in ChatGPT on macOS can reuse the window that
Prism Hub manages for Codex. Hub coordinates access to the native window.
Each agent remains a separate PluginBridge plugin with its own ID, lease,
session identity, and remote authorization.

## Declare a shared window

For Hub 0.1.24 and later, declare the versioned host protocol in the installed
plugin manifest. Hub discovers participants on install and reload. The app ID
defaults to the plugin ID and must match it. Each participant owns its native
navigation and conversation identity.

```yaml
id: example-agent
display_name: Example Agent
version: 1.0.0
schema_version: 1
plugin_protocol_version: "4"
min_hub_version: 0.1.24
integration_mode: desktop-automation
transport: process
command: ["./example-agent"]
capabilities:
  can_forward_sync: true
  can_list_sessions: true
  can_attach_session: true
  can_read_history: true
  can_wait_run: true
  can_control_session: true
  can_start_session_with_message: false
  can_open_draft: false
runtime_modes: [desktop]
default_runtime_mode: desktop
managed_launch: true
managed_launch_specs:
  - kind: desktop-app
    app: example-agent
    ready: probe
    shared_window: chatgpt-single-window-v2
```

## Bind the native surface

During managed launch Hub verifies the native ChatGPT process and workspace
renderer, acquires the host lock, then calls the installed adapter over stdio
v4 using `adapter.controlSession`. The local lifecycle action is
`desktop.bind`. The session contains the plugin ID and empty native IDs.
Remote session-control requests cannot invoke this action.

The wire `target` contains `shared_window: true`, `cdp_origin` (a loopback HTTP
origin), `target_id`, `host_pid`, `host_start`, and an optional previous
`binding`. Use only the specified native window. If necessary, navigate to the
plugin's own surface, respecting any in-progress native action. Verify the
native identity and compatibility with the previous binding. Return
`{"ok":true,"action":"desktop.bind","thread_id":"<opaque binding>"}`.
Choose a stable token for the resource the plugin actually binds. For a
multi-thread workspace this can identify the workspace. For an agent tied to
one room it must distinguish the room and account. Report failure when
identity is unavailable or ambiguous.

For a host-provided companion, bind an existing workspace with a selected native thread.
Hub holds the lock for this call, rechecks the renderer after the reply and
atomically saves the token as `binding` in
`~/.prism/runtime/desktop-host/<plugin-id>-window.json`. Failed or conflicting
proof leaves the previous lease intact. Plugins migrate their own old identity
fields. Pass `{"action":"bind"}` to the local Hub desktop lifecycle endpoint to
verify an installed participant explicitly, including the Codex host companion.

## Coordinate desktop access

- For ordinary navigation or mutations, hold a SQLite `BEGIN IMMEDIATE`
  transaction on `~/.prism/runtime/desktop-host/chatgpt.sqlite`. Release it on
  every exit. The local bind callback already runs under Hub's lock.
- Check the current lease and native conversation before each mutation.
  Background directory, history and status probes preserve the current
  foreground and may skip a poll if the lock is busy.
- A participating Codex companion advertises the same version in its manifest
  and in the running adapter's `session_hints.desktop_host_coordination`.
  Current host support is for the macOS ChatGPT workspace.

## Expose the conversation contract

- Implement `RemoteContinuationAdapter` for an agent that can browse and
  continue existing conversations. Implement attach, list, history streaming,
  send, and run waiting, and advertise `can_attach_session`,
  `can_list_sessions`, `can_read_history`, `can_forward_sync`, and
  `can_wait_run` in the manifest and runtime probe. An agent with no native
  new-conversation or draft support declares
  `can_start_session_with_message: false` and `can_open_draft: false`.
- Keep conversation IDs stable within the plugin. A session without a native
  working directory can set `metadata.group_label` on its session hint to
  label its group in the Panel. A native `cwd` takes precedence and Hub
  keeps the group label out of the native session binding.
- If selecting a conversation may require activating the native foreground,
  advertise `can_control_session` and implement the `conversation.select`
  action in `adapter.controlSession`. Activate and verify the requested
  conversation under the shared lock. Background watchers and history reads
  remain passive. Report `desktop_foreground: true` only for verified
  foreground detail, and mark stale detail with `detail_stale: true`.
  When another participant takes the window, mark the previous detail stale
  once and publish fresh detail when the session regains focus. Reserve
  `watcher.foreground.unavailable` for a watcher failure because it clears
  the conversation detail in the Panel.

## Verify the integration

Validate the manifest with the SDK and run adapter tests for stale leases,
lock contention, and session isolation. With a compatible Hub and companion
installed, bind the agent in Hub and open its conversation in Prism Panel.
Send a test message, verify the native reply and history, switch to Codex
and back, and confirm both agents used the same managed window. A launch
probe alone confirms readiness and does not exercise remote messaging.
