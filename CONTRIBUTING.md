# Contributing

Bug reports, ideas and pull requests are welcome.

## Report a problem or suggest something

Open an [issue](https://github.com/cs4dev/rwd-explorer/issues). For a bug, say what you did, what you expected and what happened. For a new feature or a change in behavior, open an issue before writing code, so we can agree on it first.

## Make a change

1. Fork the repository and set it up as in [Run it](README.md#run-it). [Work on it](README.md#work-on-it) shows how to reload on save.
2. Read [`docs/dev-map.md`](docs/dev-map.md) to find where things live, and [`RULES.md`](RULES.md) for what must stay true.
3. Make the change on a branch, with a test that fails without it.
4. Run `bash harness/validate.sh`. It must pass, and CI runs the same script on your pull request.
5. Open a pull request that says what changed and why.

## Good to know

- [`SPEC.md`](SPEC.md) decides what the app does. If a change alters that, the spec gets a new version first.
- A new or changed screen starts as a mockup in [`docs/mockups`](docs/mockups), before any code.
- Interface text needs English, German and Spanish. Corrections from native speakers of German or Spanish are especially welcome.
- Use only the synthetic sample data. Never add real patient data, not even in a test or a screenshot.

Contributions are under the [Apache License 2.0](LICENSE), like the rest of the project.
