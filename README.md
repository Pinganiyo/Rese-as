# McDonald's Review Analytics

An AI-powered dashboard that analyses **135,323 real Google reviews** of McDonald's restaurants in Spain and Portugal (2011 – 2026).

Every review is scored by an AI model and compared against the star rating the customer gave, then labelled as positive, neutral or negative.

![Dashboard](docs/rese-dashboard.jpg)

## Features

- **Headline stats**: total reviews, average Google rating (3.3), average AI rating (3.4) and overall satisfaction (58%).
- **Sentiment distribution**: 58% positive · 10% neutral · 32% negative.
- **Review explorer**: one card per review showing the Google stars, the AI score and the error between them.
- **Filters**: by restaurant (Gran Vía, Belém, Chiado, Écija, Beja, Sines…), by sentiment, sort order and a global search.
- **Infinite scroll** in pages of 50, so the browser stays fast with 135k reviews.
- **Translation**: show the English translation of any review.
- **Dark mode** and **report export**.
- 🕹️ **Easter egg**: double-click the logo to play a mini-game (high score saved locally).

![Reviews](docs/rese-reviews.jpg)

## How it works

1. Reviews were collected from Google Maps and processed in **Python**: each one gets an AI rating, an error value, a sentiment label and an English translation.
2. The result is exported to `data.js` as a single JavaScript array (`REVIEWS_DATA`).
3. The dashboard (`index.html`, `app.js`, `style.css`) is plain HTML/CSS/JS with no build step, and computes every statistic in the browser.

## Run it

It's a static site: serve the folder and open it in a browser.

```bash
python -m http.server 8000
# open http://localhost:8000
```

> `data.js` is about 100 MB, so the first load takes a few seconds.

## Project structure

```
index.html   dashboard layout
app.js       stats, filters, search, infinite scroll
game.js      hidden mini-game
style.css    styles and dark mode
data.js      processed reviews (generated)
```
