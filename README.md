# Connect Four

[![Play the game](https://img.shields.io/badge/Play-Live%20Demo-2563eb?style=for-the-badge)](https://joshdalemonlord.github.io/ConnectFour/)
[![JavaScript](https://img.shields.io/badge/JavaScript-54.5%25-f7df1e?style=for-the-badge&logo=javascript&logoColor=000)](game.js)
[![CSS](https://img.shields.io/badge/CSS-31.1%25-1572b6?style=for-the-badge&logo=css3&logoColor=fff)](style.css)
[![HTML](https://img.shields.io/badge/HTML-14.4%25-e34f26?style=for-the-badge&logo=html5&logoColor=fff)](index.html)

A polished, browser-based implementation of **Connect Four**, built with vanilla JavaScript, HTML, and CSS. Challenge a friend locally or enable the built-in AI opponent for a quick solo game.

## Live Demo

Play directly in your browser:

**https://joshdalemonlord.github.io/ConnectFour/**

No installation or account is required.

## Highlights

- Classic **7 × 6** Connect Four board
- Local two-player gameplay
- Optional random-move AI opponent
- Horizontal, vertical, and diagonal win detection
- Draw detection and winner highlighting
- Persistent board state, settings, and scores
- Animated falling pieces
- Optional sound effects
- Keyboard, mouse, and touch-friendly controls
- Responsive interface for desktop and mobile devices

## How to Play

1. Red moves first unless a saved game determines the current turn.
2. Choose a column to drop a piece into its lowest available space.
3. Players alternate turns until a player connects four pieces or the board fills.
4. Select **New Round** to start another game.
5. The starting player alternates between rounds.

### Controls

| Control | Action |
| --- | --- |
| Column button | Drop a piece into a column |
| Board click or tap | Select a column |
| Keys `1`–`7` | Drop a piece in the matching column |
| `AI: On / Off` | Toggle the Yellow AI opponent |
| `Sound: On / Off` | Toggle game and interface sounds |
| `New Round` | Start a new round |
| `Reset Scores` | Clear the stored scoreboard |

The AI is intentionally designed as a lightweight opponent: it randomly chooses from the available columns.

## Run Locally

### Requirements

- A modern web browser
- A local HTTP server (recommended) or direct access to `index.html`

No package manager, build tool, or runtime installation is required.

### Option 1: Open directly

```bash
git clone https://github.com/JoshDaLemonLord/ConnectFour.git
cd ConnectFour
```

Open `index.html` in your browser.

### Option 2: Use a local server

```bash
cd ConnectFour
python3 -m http.server 8000
```

Then visit:

**http://localhost:8000**

Using a local server is recommended because it provides a browser environment similar to GitHub Pages.

## Data Persistence

The game uses the browser's `localStorage` API to save:

- The current board
- The active player
- The starting player
- Completed game state
- Red, Yellow, and draw scores
- AI and sound preferences

Saved state is local to the browser and origin. Clearing browser site data or switching devices will reset or prevent access to the saved game.

## Project Structure

```text
ConnectFour/
├── .vscode/
│   └── launch.json
├── Images/
│   ├── Connect4Red.jpg
│   └── Connect4Blue.jpeg
├── game.js          # Game logic, AI, scoring, audio, and persistence
├── index.html       # Application markup and controls
├── style.css        # Responsive visual design and animations
└── README.md
```

## Technology Stack

| Technology | Share | Purpose |
| --- | ---: | --- |
| JavaScript | 54.5% | Game logic and browser interactions |
| CSS | 31.1% | Layout, styling, and transitions |
| HTML | 14.4% | Structure and accessible controls |

The project uses only browser-native APIs and has no third-party dependencies.

## Development Notes

- Board dimensions are centralized in `game.js`.
- Wins are detected in four directions: horizontal, vertical, and both diagonals.
- The game remains playable in reduced-width and touch-oriented layouts.
- State validation prevents malformed saved data from breaking the game.
- Audio is generated with the Web Audio API and does not require audio files.

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a focused feature branch:

   ```bash
   git checkout -b feature/your-feature-name
   ```

3. Make and test your changes.
4. Commit with a descriptive message:

   ```bash
   git commit -m "Add your feature description"
   ```

5. Push your branch and open a pull request.

Please keep changes scoped, preserve the existing vanilla-JavaScript approach, and test the game at both desktop and mobile widths.

## License

No license has been added to this repository. All rights are retained by the repository owner unless an open-source license is explicitly selected.

## Author

Created and maintained by [JoshDaLemonLord](https://github.com/JoshDaLemonLord).
