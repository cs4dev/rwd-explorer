/** On a phone the answer to a tap can land below the screen, so bring it up (SPEC AC-19). 900 matches the style sheets. */
export function bringUp(element: Element | null) {
  if (innerWidth < 900) element?.scrollIntoView({ block: 'start' })
}
