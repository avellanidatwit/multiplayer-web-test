# Multiplayer Web Game

A web-based multiplayer game hosted on GitHub Pages using vanilla JavaScript and HTML5 Canvas.

## 🎮 Features

- HTML5 Canvas-based graphics
- Keyboard and mouse controls
- Real-time player movement
- Responsive design
- Easy deployment to GitHub Pages

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- A GitHub account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/multiplayer-web-game.git
cd multiplayer-web-game
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:8080`

## 📝 Game Controls

- **Arrow Keys** or **WASD**: Move your character
- **Mouse**: Move towards mouse cursor

## 📁 Project Structure

```
multiplayer-web-game/
├── src/
│   ├── game.js          # Main game logic and loop
│   ├── player.js        # Player class and mechanics
│   └── utils.js         # Helper functions
├── assets/              # Images, sounds, sprites (add your assets here)
├── index.html           # Game entry point
├── styles.css           # Game styling
├── package.json         # Project dependencies
└── README.md            # This file
```

## 🔧 Development

### Project Scripts

- `npm run dev` - Start local development server (port 8080)
- `npm run build` - Build for production (configure as needed)
- `npm run deploy` - Deploy to GitHub Pages

## 🌐 Deploying to GitHub Pages

### Step 1: Update package.json

Update the `homepage` field with your repository URL:
```json
"homepage": "https://yourusername.github.io/multiplayer-web-game/"
```

### Step 2: Update GitHub Pages Settings

1. Go to your repository on GitHub
2. Navigate to **Settings** → **Pages**
3. Set **Source** to `gh-pages` branch
4. Save

### Step 3: Deploy

```bash
npm run deploy
```

Your game will be live at: `https://yourusername.github.io/multiplayer-web-game/`

## 🛠️ Customization

### Adding Assets

Place images, sprites, and sounds in the `assets/` folder:
```
assets/
├── images/
├── sounds/
└── sprites/
```

### Expanding Game Features

- **Multiplayer**: Add WebSocket connections using Socket.io
- **Physics**: Implement collision detection and physics engine
- **Scoring**: Add game mechanics and scoring system
- **Animations**: Enhance visual effects and animations

## 📦 Dependencies

- `http-server` - Development server
- `gh-pages` - GitHub Pages deployment

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

Contributions are welcome! Feel free to:
1. Fork the repository
2. Create a new branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add your feature'`)
5. Push to the branch (`git push origin feature/your-feature`)
6. Open a Pull Request

## 📧 Support

For issues, questions, or suggestions, please open an issue on GitHub.

---

**Happy Gaming! 🎉**
