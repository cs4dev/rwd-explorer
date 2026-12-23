# T-001 spec — "New version available" banner

Full behaviour: `SPEC.md` v1.1, §4 item 7 and its last acceptance criterion. Numbering here is local to the task.

- AC-1 When the shell or an opened app has a newer version, a banner names it. Several at once, or the shell, are named "RWD Explorer". [screen: cohorts-update, query-update]
- AC-2 Reload brings the new version and keeps the sign-in, filter and SQL. [screen: cohorts-update, query-update]
- AC-3 Later hides the banner until the next release and changes nothing else. [screen: cohorts-update, query-update]
- AC-4 An outage is not a new version. Nothing is asked while the tab is hidden, nor under `npm run dev`. [non-visual]
- AC-5 Every other screen is unchanged. [screen: sign-in, sign-in-error, cohorts, cohorts-filtered, cohort-detail, cohorts-empty, cohorts-error, query, ask-draft, ask-unavailable, query-running, query-result, query-error, query-blocked, query-offline, panel-unavailable]

Out of scope: a banner in an app opened at its own address, forced reloads, showing version numbers.
