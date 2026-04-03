# Real-Time Algorithmic Trading Simulator

Full-stack simulator with:

- High-performance C++ matching engine using a custom Red-Black Tree (no STL map)
- Node.js + Express + Socket.io bridge for real-time broadcasting
- MongoDB + Mongoose persistence for historical analysis
- React + Tailwind frontend with order book, trade feed, RB tree visualization, and performance dashboard

## Project Structure

```text
project/
  backend/
    config/
      db.js
    models/
      Trade.js
      Order.js
      Metrics.js
    server.js
    package.json
  cpp/
    engine.cpp
    rb_tree.cpp
    rb_tree.h
  frontend/
    src/
      components/
      App.jsx
    package.json
  server.js
```

## Features

- Two RB trees per stock symbol:
  - BUY tree sorted by descending price
  - SELL tree sorted by ascending price
- Price-level nodes with FIFO order lists
- Matching logic:
  - BUY matches lowest SELL
  - SELL matches highest BUY
  - Partial fills supported
- O(log n) tree operations for insertion and level access
- Per-order latency metrics (match + insert + total)
- Naive array scan benchmark for comparison
- WebSocket real-time streaming events:
  - `placeOrder`
  - `orderBookUpdate`
  - `tradeExecuted`
  - `treeUpdate`
  - `performanceUpdate`
  - `candlesUpdate`
- MongoDB persistence (async, non-blocking to matching path):
  - trade history
  - order lifecycle logs
  - performance metrics
- REST analytics endpoints:
  - `GET /trades`
  - `GET /orders`
  - `GET /metrics`
  - `GET /candles`
- Automated bot traders generating random orders every 300-1000 ms
- Multi-stock simulation (`AAPL`, `TSLA`, `MSFT`)
- Pause/resume bot and latency simulation controls

## Prerequisites

- Node.js 18+
- npm
- g++ (supports C++17)
- MongoDB Atlas (or local MongoDB)

## MongoDB Connection

Backend uses `mongoose` and connects through:

- `MONGODB_URI` env variable (recommended)
- fallback to URI in [backend/config/db.js](backend/config/db.js)

To override:

```bash
set MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
```

## Setup & Run

### 1. Environment Configuration

Copy [.env.example](.env.example) to `.env` and update with your MongoDB connection:

```bash
copy .env.example .env  # Windows
cp .env.example .env   # Mac/Linux
```

Edit `.env` with your MongoDB Atlas credentials.

### 2. Run Backend (Terminal 1)

```bash
cd backend
npm install
npm start
```

Backend runs on `http://localhost:4000`.

### 3. Run Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

### 4. Open Browser

Navigate to **`http://localhost:5173`**

Wait 2-3 seconds for WebSocket connection.

---

## 📖 Detailed Execution Guide

For complete step-by-step instructions with:

- All component explanations with diagrams
- Complete trading workflow example
- Interactive test scenarios
- Backend console output reference
- Troubleshooting & FAQs

**→ See [EXECUTION_GUIDE.txt](EXECUTION_GUIDE.txt)**

## C++ Engine Command Protocol (stdin)

- `PLACE <id> <BUY|SELL> <price> <quantity> <timestamp> <symbol>`
- `DELETE <id> <symbol>`
- `SNAPSHOT <symbol>`

Each command returns one JSON line containing:

- order book snapshot (bids + asks)
- trades executed for that command
- buy/sell tree structures
- performance metrics

## Architecture Overview

REST endpoints for fetching historical data:

- `GET /trades` - Fetch all executed trades (paginated)
- `GET /orders` - Fetch all placed orders with status
- `GET /metrics` - Engine performance metrics
- `GET /candles?symbol=AAPL&interval=1m` - OHLCV candlestick data

## Development

### Local Development Setup

```bash
# Clone repo
git clone https://github.com/yourusername/trading-simulator.git
cd trading-simulator

# Setup backend
cd backend
npm install
cp .env.example .env
# Edit .env with MongoDB URI

# Setup frontend (new terminal)
cd frontend
npm install

# Run both
# Terminal 1:
cd backend && npm start

# Terminal 2:
cd frontend && npm run dev
```

### Project Structure

```
trading-simulator/
├── backend/
│   ├── config/db.js           # MongoDB connection
│   ├── models/                # Mongoose schemas
│   ├── server.js              # Express + Socket.io
│   └── package.json
├── cpp/
│   ├── engine.cpp             # Main matching engine
│   ├── rb_tree.cpp            # Red-Black Tree implementation
│   └── rb_tree.h              # Tree header
├── frontend/
│   ├── src/components/        # React components
│   ├── src/App.jsx
│   ├── vite.config.js
│   └── tailwind.config.js
├── .env.example               # Environment template
├── .gitignore
├── README.md
├── LICENSE                    # MIT License
└── CONTRIBUTING.md            # Contribution guidelines
```

## Performance Benchmarks

The C++ engine is benchmarked against a naive O(n) array scan:

- **Tree Insertion:** O(log n)
- **Tree Deletion:** O(log n)
- **Best Price Lookup:** O(1)
- **Level Scan (k orders):** O(k)

Typical latency on modern hardware: **< 1ms per order**

## Known Limitations

- Single-threaded C++ engine (sequential order processing)
- No order modification (cancel + resubmit required)
- No short selling restrictions
- Simplified fill rules (best price only, no smart routing)

## Future Enhancements

- [ ] Multi-threaded engine for higher throughput
- [ ] Order modification support
- [ ] Market hours simulation
- [ ] Order types (limit, market, stop-loss)
- [ ] Position tracking per trader
- [ ] Analytics dashboard improvements
- [ ] Unit tests for C++ engine
- [ ] API authentication

## Troubleshooting

**Backend won't start:**

```bash
# Check Node version
node --version  # Should be 18+

# Check MongoDB URI in .env
cat .env

# Check if port 4000 is available
netstat -ano | findstr :4000
```

**Frontend won't connect:**

- Verify backend is running on http://localhost:4000
- Check browser console for WebSocket errors
- Try hard refresh (Ctrl+Shift+R)

**C++ compilation error:**

```bash
# Verify g++ is installed
g++ --version

# Try rebuilding manually
cd backend
npm run build:engine
```

## License

MIT License - See [LICENSE](LICENSE) file for details.

## Author

**Mahavir Bhandari**

- GitHub: [@yourusername](https://github.com/yourusername)
- VIT Student - Data Structures II Project

## Acknowledgments

- Red-Black Tree algorithm reference
- Socket.io documentation
- React + Tailwind best practices

```
┌─────────────────────────────────────────────────────────────┐
│                   React Frontend                             │
│          (Order Book, Trade Feed, Tree Viz)                 │
└────────────────────────┬────────────────────────────────────┘
                         │ WebSocket (Socket.io)
                         ↓
┌─────────────────────────────────────────────────────────────┐
│              Node.js Express Backend                         │
│          (REST API, WebSocket Bridge)                        │
└────────────────────────┬────────────────────────────────────┘
         ┌──────────────┼──────────────┐
         ↓              ↓              ↓
    C++ Engine    MongoDB        Bot Traders
    (Matching)    (Persistence)   (Simulation)
```

**Data Flow:**

1. **Client** sends order via UI → **Backend WebSocket**
2. **Backend** forwards to **C++ Engine** (stdin)
3. **Engine** executes matching algorithm on Red-Black Trees
4. **Engine** returns JSON with trades + order book snapshot
5. **Backend** broadcasts to all clients via Socket.io
6. **Backend** saves trades/orders to MongoDB asynchronously
7. **Frontend** updates UI in real-time

## Technologies Used

- **Backend:** Node.js, Express, Socket.io, Mongoose, dotenv
- **Frontend:** React 18, Vite, Tailwind CSS, React-D3-Tree
- **Database:** MongoDB (cloud or local)
- **Engine:** C++ (C++17 standard), custom Red-Black Tree implementation
- **Build:** npm scripts, g++ compiler

## Analytics API

- `GET /trades?symbol=AAPL&limit=120`
- `GET /orders?symbol=AAPL&limit=150`
- `GET /metrics?symbol=AAPL&operation=MATCH&limit=300`
- `GET /candles?symbol=AAPL&intervalMs=5000&limit=120`

## Why RB Tree Is Efficient Here

Tree-based order book operations maintain balanced structure, giving near-constant behavior growth in practice with O(log n) inserts/searches/deletes across large books. A naive array-based approach degrades to O(n) scans for best bid/ask and updates, which is shown in the dashboard (`naiveScanNs` vs engine timings).
