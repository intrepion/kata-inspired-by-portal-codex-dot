# Parallax Relay authored coverage

With Node.js 24 and npm, run from repo root:

    npm --prefix tools/coverage ci --ignore-scripts --no-audit --no-fund
    npm --prefix tools/coverage run coverage

Optionally pass an absolute report path after `--`. Reports measure lines and branches across all six authored TypeScript implementation files, counting unloaded files as uncovered. The tracked campaign, gateway and simulation cases run alongside entry and renderer-state tests. Browser, Three.js rendering and audio calls are represented by fixtures here; this is not image fidelity or browser acceptance. The repository's ordinary tests and build are separate checks.
