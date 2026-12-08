# Connect Four

A browser-based Connect Four game built with vanilla JavaScript, HTML, and CSS. Play locally against another person or turn on the optional AI opponent.

## Features

- Classic 7-column, 6-row Connect Four board
- Local two-player mode and an optional AI opponent that chooses a random legal move
- Win detection for horizontal, vertical, and diagonal connections, plus draw detection
- Scoreboard for red wins, yellow wins, and draws
- Sound effects with an on/off toggle
- Persistent game state and scores using browser `localStorage`
- Responsive layout, animated pieces, and multiple input options

## Play

Open [ConnectFour on GitHub Pages](https://joshdalemonlord.github.io/ConnectFour/) in a modern browser. You can also run the game locally as described below.

## Run locally

No build step or external dependencies are required.

1. Clone the repository:

   ```bash
   git clone https://github.com/JoshDaLemonLord/ConnectFour.git
   cd ConnectFour
   ```

2. Open `index.html` in a browser. Alternatively, start a local web server:

   ```bash
   python3 -m http.server 8000
   ```

3. Visit <http://localhost:8000>.

## How to play

- Red and Yellow take turns dropping a piece into a column. Pieces settle in the lowest open space.
- Connect four pieces horizontally, vertically, or diagonally to win.
- Choose a column with its arrow button, click or tap the board, or press a number key from **1** to **7**.
- Select **New Round** to start another game. The starting player alternates between rounds.
- Turn on **AI** to have the computer play as Yellow. The AI selects a random available column.
- Use **Sound** to toggle sound effects and **Reset Scores** to clear the scoreboard.

The current board, settings, and scores are saved in the browser. Clearing site data or using a different browser/device will remove or not share that saved state.

## Project structure

```text
ConnectFour/
├── Images/
│   ├── Connect4Red.jpg
│   └── Connect4Blue.jpeg
├── game.js
├── index.html
├── README.md
└── style.css
```

## Technologies

- JavaScript — 54.5%
- CSS — 31.1%
- HTML — 14.4%

## Contributing

Contributions are welcome. Fork the repository, create a feature branch, make your changes, and open a pull request.

## License

No license is currently specified. Please contact the repository owner before reusing or distributing this project's code.

## Author

[JoshDaLemonLord](https://github.com/JoshDaLemonLord)
