# File Watcher

Watch files and run commands on changes.

## Setup

```bash
npm install
```

## Usage

```bash
# Watch JS files and run tests
fwatch watch "src/**/*.js" -c "npm test"

# Watch and restart server
fwatch watch "*.js" -c "node server.js"

# Serve static files with reload notification
fwatch serve ./public -p 8080
```

## License

MIT
