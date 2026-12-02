# Field Shift

[Live website](https://kadioglu-kerem.github.io/field-shift/) · [Research notes](https://kadioglu-kerem.github.io/field-shift/research.html) · [Farm Planner](https://kadioglu-kerem.github.io/field-shift/planner.html)

A public project presentation by **Kerem Kadıoğlu** for the collaborative NASA Space Apps Challenge 2026 work on crop rotation, weather observations and harvest records.

This repository contains the website presentation and a bilingual copy of the existing Field Shift Farm Planner. The planner uses the original embedded dataset and scoring functions locally; it does not require a separate backend. A full-screen link is provided alongside the embed. The research facts and numerical results come from the existing Field Shift project; this presentation adds no new model fitting or validation claims. The original shared project repository is unchanged.

## Project team

Zeynep Ünal, Yiğit Şevki Kaplan, Kerem Kadıoğlu, Berk Çelik and Tutku Ece Kahraman.

## Run locally

Serve this directory with any static HTTP server, for example `python3 -m http.server 8000`. Open `http://localhost:8000/`. No dependencies or build step are needed.

## Publication

GitHub Pages serves the `main` branch from the repository root. `.nojekyll` keeps the site static. All internal paths work under `/field-shift/`.

## Attribution

Research context: [the Field Shift project journal](https://fieldshift.zeynepunal.net/) and the [NASA Space Apps challenge](https://www.spaceappschallenge.org/2026/challenges/adapting-farms-with-nasa-data/).

Context image: NASA / Ross Walter, via [NASA’s HLS vegetation indices page](https://science.nasa.gov/mission/landsat/hls-vegetation-indices/). It is geographic context imagery, not a model input.

Newsreader, DM Sans and IBM Plex Mono font licences are included under `assets/`. The Farm Planner retains the original team’s dataset and scoring implementation. The preview image shows the current Farm Planner interface.

## Languages

The project, research notes and planner support English and Turkish. The top-right language selector stores the preference in this browser; the first visit follows the browser language. `?lang=en` and `?lang=tr` open a specific language. No translation service or API key is required.
