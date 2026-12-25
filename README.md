# Dapur Nenek

A cozy 3D cooking game set in a Bruneian kitchen by Kampong Ayer. Cook with nenek, and try not to get scolded.

**Play it: https://ambuyat.amirsabrin8.workers.dev**

It runs in the browser, is made for phones, and can be installed like an app. After the first visit it also works offline. The text is in English and Malay, and nenek always speaks Malay.

<p>
  <img src="docs/start.jpg" width="190" alt="Start screen with nenek behind a table of three dishes">
  <img src="docs/ambuyat.jpg" width="190" alt="Stirring ambuyat in a wooden bowl">
  <img src="docs/wajid.jpg" width="190" alt="Stirring the caramel for wajid Temburong">
  <img src="docs/grill.jpg" width="190" alt="Grilling pulut panggang over charcoal">
  <img src="docs/scold.jpg" width="190" alt="A one-star result with nenek scolding the player">
</p>

## The dishes

| Dish | What you do |
|---|---|
| Ambuyat | Make the cacah, pour hot water and stir until clear and stretchy, twirl a bite onto the candas, then dip it |
| Wajid Temburong | Stir the caramel, fold in the rice, then wrap it in a leaf |
| Pulut panggang | Soften the banana leaf, roll it with shrimp or beef, then grill it over charcoal |
| Penyaram | Pour the batter cups to the line, pour a round one into hot oil, then splash oil until it puffs and lift it at dark golden |

Each dish earns up to five stars and 1,000 points: 700 for how well you cook and 300 for speed. Get one star and nenek will tell you exactly what is wrong. Nenek always has an order for you, and finished orders win new plates: flowered glass, orange glass, speckled enamel and a rooster plate. There are eight badges to earn, and any result can be shared as a picture. The online leaderboard needs only a nickname: it has a weekly board, which restarts on Monday, and an all-time one.

## Run it yourself

You need a recent version of [Node.js](https://nodejs.org).

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Checks the cooking and scoring rules |
| `npm run build` | Builds the game into `dist` |
| `npm run visits` | Shows how many people opened the game each day (needs access to the account) |
| `npm run deploy` | Builds it and puts it live on Cloudflare (needs access to the account) |

## Where things are

- `src/dishes/` has one folder per dish, with its rules in `sim.ts`
- `src/text.ts` has all the wording, in English and Malay
- `src/models.ts` builds the 3D models in code
- `src/audio.ts` plays the sounds and nenek's voice
- `src/music.ts` holds the notes of the 8-bit "Dang Mengalai", a traditional Brunei song, and turns them into sound
- `src/config.ts` has the game's name and web address

## Made with

[Three.js](https://threejs.org), TypeScript and Vite, hosted on Cloudflare. The voice and recorded sounds were generated with ElevenLabs, and the pictures of nenek and Kampong Ayer with Gemini.
