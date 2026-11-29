# Little Gunner Tracking Site

A small multi-page website for Gunner, the family chihuahua: log his naps, read up on his breed, and hunt for the secret page.

Built with plain HTML, CSS and JavaScript — no frameworks or build step.

## Pages

| Page | What it does |
|---|---|
| **Home** (`index.html`) | Typing-animation intro, About Gunner, quick facts and a clickable treat |
| **Nap Tracker** (`naptracker.html`) | Log naps by time and location, filter by spot, delete or clear them. Naps are saved in the browser (localStorage) |
| **Breed Info** (`breeds.html`) | Live Chihuahua facts (temperament, origin, lifespan, size) fetched from the Dog API |
| **Contact** (`contact.html`) | Contact form with live validation (front end only — messages aren't sent anywhere) |
| **Secret** (`secret.html`) | Reached via the paw prints in any footer. Shows a random HTTP status code dog on each refresh |

## APIs

- **[Dog API v2](https://dogapi.dog/docs/api-v2)** — breed data for the Breed Info page. The response is transformed with `.map()` and rendered as a card, with a loading message and an error message if the request fails or takes longer than 10 seconds.
- **[HTTP Status Dogs](https://http.dog/)** — status code photos for the secret page. Browsers block reading its JSON (it sends no CORS header), so the page falls back to built-in code names; the photos load normally.

## Features

- Responsive layout: single column, 16px+ text and 44px+ buttons at 768px and below
- Consistent design system in CSS variables: four text sizes, an 8px spacing scale and one color palette
- Accessible: semantic landmarks, labelled form fields, live regions, descriptive alt text, WCAG AA color contrast, and reduced-motion support
- Paw-print page transitions, hover effects and a persistent treat counter

## Run it locally

Open `index.html` in a browser — no server or install needed.

## Project structure

```
index.html  naptracker.html  breeds.html  contact.html  secret.html
css/styles.css   All styles
js/main.js       All interactivity and API calls
```

## Credits

Breed data from [Dog API](https://dogapi.dog/). Status code photos from [HTTP Status Dogs](https://http.dog/).
