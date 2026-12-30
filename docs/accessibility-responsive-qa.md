# Accessibility and responsive QA

This checklist complements the automated axe smoke audit in GitHub Actions. Automated checks do not replace keyboard, screen-reader, touch and visual verification.

## Automated checks

The `Accessibility` workflow builds the production app and runs axe against the public landing page and the principal workspace routes. Fix serious and critical violations before merging. Review moderate violations rather than automatically suppressing them.

## Keyboard and focus

- [ ] Use Tab and Shift+Tab through the public navigation and each workspace route.
- [ ] Confirm every interactive element has a visible focus indicator.
- [ ] Confirm the skip-to-content link appears on keyboard focus and moves focus to the main region.
- [ ] Open and close the mobile navigation drawer using keyboard controls.
- [ ] Verify focus is trapped while a modal/drawer is open and returned to its trigger after closing.
- [ ] Verify notification popover controls are reachable and the popover can be dismissed without a pointer.

## Forms and announcements

- [ ] Submit empty asset and SmartMatch forms.
- [ ] Confirm invalid fields expose `aria-invalid` and point to their inline error text.
- [ ] Confirm errors and asynchronous status messages are announced without moving focus unexpectedly.
- [ ] Confirm required fields are labelled and keyboard-operable.
- [ ] Confirm server errors remain visible until the user can respond.

## Responsive layouts

Test at these viewport widths:

| Viewport | Required checks |
|---|---|
| 320–360 px | No horizontal page overflow; controls remain reachable |
| 375–430 px | Cards, forms, filters and popovers fit the viewport |
| 768 px | Tablet navigation and two-column layouts remain usable |
| 1024 px | Workspace navigation and dense tables remain readable |
| 1280–1600 px | Content width and dashboard grids remain balanced |

## Reduced motion and zoom

- [ ] Enable reduced-motion preferences and verify route transitions and decorative motion are minimized.
- [ ] Test browser zoom at 200% and verify no essential controls or content are clipped.
- [ ] Verify text remains readable when browser font scaling is increased.

## Known limits

The axe workflow audits the rendered routes without authenticated owner/requester access keys. It does not prove the accessibility of every data-dependent state, browser combination or assistive-technology pairing. Complete the manual checks above before production release.
