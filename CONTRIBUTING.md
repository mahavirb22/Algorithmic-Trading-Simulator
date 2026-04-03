# Contributing to Real-Time Trading Simulator

Thank you for your interest in contributing! Here's how to get started.

## Setup Development Environment

1. **Clone the repository:**

   ```bash
   git clone https://github.com/yourusername/trading-simulator.git
   cd trading-simulator
   ```

2. **Setup backend:**

   ```bash
   cd backend
   cp .env.example .env
   # Edit .env with your MongoDB URI
   npm install
   ```

3. **Setup frontend:**
   ```bash
   cd ../frontend
   npm install
   ```

## Development Workflow

### Branch Naming

- Feature: `feature/add-new-component`
- Bug fix: `bugfix/fix-socket-connection`
- Enhancement: `enhancement/improve-performance`

### Commit Messages

Use present tense, be descriptive:

- ✅ `add order validation to backend`
- ✅ `fix WebSocket reconnection issue`
- ❌ `fixed stuff`
- ❌ `updates`

### Running Locally

**Terminal 1 - Backend:**

```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

## Code Style

### Backend (Node.js)

- Use `const` instead of `var`
- Add error handling for async operations
- Comment complex logic (especially matching engine)

### Frontend (React)

- Use functional components & hooks
- Prop validation for critical components
- Keep component files under 300 lines

### C++ Engine

- Follow the existing style (camelCase for variables)
- Add comments for tree operations
- Test performance-critical sections

## Pull Request Process

1. Create a feature branch
2. Make your changes with clear commits
3. Test locally (backend + frontend both running)
4. Push to your fork
5. Create PR with description of changes
6. Link related issues (if any)

## Testing

Before submitting PR:

- [ ] Backend runs without errors
- [ ] Frontend loads without console errors
- [ ] WebSocket connection works
- [ ] Test with multiple stocks
- [ ] Verify MongoDB persistence

## Reporting Issues

When reporting bugs, include:

- Steps to reproduce
- Expected behavior
- Actual behavior
- Your environment (Node version, OS, etc.)

## Questions?

Open an issue or contact the maintainer.

Happy coding! 🚀
