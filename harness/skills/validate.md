# validate
- `bash harness/validate.sh` full gate: static checks, tests, the Docker stack, browser tests, rules. QA, or the developer on a solo task.
- `bash harness/validate.sh --no-boot` without the Docker stack and browser tests. Developer.
- `bash harness/validate.sh --static` static checks and rules only. Reviewer.

It stops containers it started and leaves alone a stack that was already up. Fix what a failure names, prove it with that single command, then run the gate again.
