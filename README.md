# Field Shift

[Live website](https://kadioglu-kerem.github.io/field-shift/) · [Research notes](https://kadioglu-kerem.github.io/field-shift/research.html) · [Farm Planner](https://kadioglu-kerem.github.io/field-shift/planner.html)

A public project presentation by **Kerem Kadıoğlu** for Team Meimei’s NASA Space Apps Challenge 2026 work on crop rotation, weather observations and harvest records.

This repository contains the website presentation and an embedded view of the team’s live Farm Planner at [fieldshift.zeynepunal.net/farm-planner](https://fieldshift.zeynepunal.net/farm-planner). The embedded planner keeps its original hosting and `/api/plan` service; GitHub Pages serves the presentation and does not run a separate scoring backend. A direct full-screen link is provided alongside the embed. The research facts and numerical results come from the existing Team Meimei project; this presentation adds no new model fitting or validation claims. The original shared project repository is unchanged.

## Team Meimei

Zeynep Ünal, Yiğit Şevki Kaplan, Kerem Kadıoğlu, Berk Çelik and Tutku Ece Kahraman.

## Run locally

Serve this directory with any static HTTP server, for example `python3 -m http.server 8000`. Open `http://localhost:8000/`. No dependencies or build step are needed.

## Publication

GitHub Pages serves the `main` branch from the repository root. `.nojekyll` keeps the site static. All internal paths work under `/field-shift/`.

## Attribution

Research context: [the Team Meimei project journal](https://fieldshift.zeynepunal.net/) and the [NASA Space Apps challenge](https://www.spaceappschallenge.org/2026/challenges/adapting-farms-with-nasa-data/).

Context image: NASA / Ross Walter, via [NASA’s HLS vegetation indices page](https://science.nasa.gov/mission/landsat/hls-vegetation-indices/). It is geographic context imagery, not a model input.

Newsreader, DM Sans and IBM Plex Mono font licences are included under `assets/`. The embedded Farm Planner retains the original team implementation and depends on the live team service. The preview image shows the current Farm Planner interface.
