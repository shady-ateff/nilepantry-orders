# NilePantry brand notes for the web team

## Colours

| Name          | Hex     | Use |
|---------------|---------|-----|
| Nile green    | #1B5E20 | Header background, buttons, links. White text on Nile green has a contrast of about 7.9:1. |
| Leaf light    | #F1F8E9 | Page background. |
| Ink           | #1F2933 | Body text. |
| White         | #FFFFFF | Cards. |
| Sun yellow    | #F9A825 | Highlights, only behind dark (Ink) text. |
| Pantry orange | #FF9800 | Marketing colour. |
| Alert red     | #C62828 | Error messages. |

## Text

- Use the system font stack (no web font download needed).
- Body text 1rem with a line height of about 1.5. Headings bold.
- Logo: the word "NilePantry" in bold, white on the green header. You do not need a logo image. If you add any image, give it a useful alt text (or an empty alt for pure decoration).
- Short, friendly English. An Arabic version comes later (out of scope).
- Prices always with 2 decimals and the word EGP, for example 564.00 EGP.

## Requests from our marketing team

1. Use Nile green for the header and the Send button.
2. Show the current status ("Out for delivery") as large, bold Pantry orange (#FF9800) text on the white card.
3. In the order progress list, show each step only as a coloured circle (green = done, grey = not yet), with no words, so it looks clean on small phones.
4. Round the corners of the cards (8 px) and add a light shadow.
5. Keep the help form short: 4 fields and one Send button.

Note from Mariam: 2 of these 5 requests break basic accessibility rules (WCAG). Find them, fix them on your page in a way that keeps the marketing idea, and explain in your report what you changed and why.
