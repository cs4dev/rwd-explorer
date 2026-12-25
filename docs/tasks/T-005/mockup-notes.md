# T-005 mockup notes (version 1.2)

The phone layout shows in `mockup-phone-visitor.html`. The desktop screens look the same as in 1.1, except that `cohorts-update` now highlights the condition its counts are about. Only the Menu button is tagged as changed, because the rest of the phone layout is styling.

- **Navigation:** the sidebar becomes a top bar with Cohorts and Query. The Menu button opens the dataset facts, account, language, theme and sign-out.
- **Sign-in:** one column. The dataset panel shrinks to a strip above the form.
- **Cohorts:** the condition filter sits above the table and its list scrolls. After a choice the list folds to the chosen condition, so the counts are in view. Typing opens it again.
- **Cohort detail:** the two tables sit one above the other.
- **Query:** the question button sits under the question. A wide result scrolls sideways inside its own box. The keyboard shortcut hint is hidden.
- Field and SQL text is 16 px, because an iPhone zooms in on anything smaller. Buttons are at least 44 px high.

## Behavior the still screens cannot show, for the spec
- After Draft SQL, the page scrolls to the draft. After Run SQL, it scrolls to the Run row, so the result is on screen.
- Choosing a condition clears the search text, so the list folds.
- In the app the layout follows the window width, proposed as below 900 px. That also covers small tablets and a phone held sideways.
