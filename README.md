# Raid Planner

A raid availability planner. Raiders answer in their own time zone; the leader sees everything converted to theirs, with suggested raid times and a boon-coverage check.

- **Planner:** https://jonesiblitz.github.io/raid-planner/
- **Leader setup guide:** https://jonesiblitz.github.io/raid-planner/setup.html
- **Envoy progress tracker:** https://jonesiblitz.github.io/raid-planner/tracker.html

## Files

- `index.html` – the planner (leader setup, raider form, leader view).
- `setup.html` – the leader setup guide.
- `tracker.html` – Envoy armor collection tracker (saved in the leader's browser).
- `Code.gs` – the Google Apps Script each leader pastes into their own Google Sheet.

## Hosting

The site is served by GitHub Pages from the `main` branch. Push to `main` and the live site updates in about a minute.

To change the role or wing lists, edit `ROLES` and `WINGS` near the top of the script in `index.html`.
