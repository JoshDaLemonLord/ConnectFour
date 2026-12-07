# Connect Four

A browser-based implementation of the classic Connect Four game, built with JavaScript, CSS, and HTML.

## Overview

This project lets two players take turns dropping pieces into a seven-column board. The first player to connect four pieces horizontally, vertically, or diagonally wins.

## Features

- Interactive seven-column game board
- Two-player local gameplay
- Win detection for horizontal, vertical, and diagonal connections
- Responsive interface for desktop and mobile browsers
- Clean styling with HTML and CSS

## Technologies

- JavaScript — 55%
- CSS — 30.6%
- HTML — 14.4%

## Getting Started

### Play locally

1. Clone the repository:

```bash
git clone https://github.com/JoshDaLemonLord/ConnectFour.git
```

2. Open `index.html` in a web browser.

Alternatively, use a local development server:

```bash
cd ConnectFour
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## How to Play

1. Player One places a piece in one of the available columns.
2. Player Two takes the next turn.
3. Pieces fall to the lowest available position in the selected column.
4. The first player to align four pieces wins.
5. Restart the game to play again.

## Project Structure

```text
ConnectFour/
├── index.html
├── styles.css
└── script.js
```

> File names may vary; update this section if the repository structure differs.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch:

```bash
git checkout -b feature/new-feature
```

3. Commit your changes:

```bash
git commit -m "Add new feature"
```

4. Push the branch and open a pull request.

## License

No license has been specified for this repository. All rights may be retained by the repository owner unless a license is added.

## Author

[JoshDaLemonLord](https://github.com/JoshDaLemonLord)
