const { Command } = require('commander');
const chokidar = require('chokidar');
const chalk = require('chalk');
const { spawn } = require('child_process');

const program = new Command();

function runCommand(cmd) {
  console.log(chalk.gray(`$ ${cmd}`));
  const [command, ...args] = cmd.split(' ');
  
  const proc = spawn(command, args, {
    stdio: 'inherit',
    shell: true
  });
  
  return new Promise((resolve) => {
    proc.on('close', (code) => {
      resolve(code);
    });
  });
}

program
  .name('fwatch')
  .description('Watch files and run commands')
  .version('1.0.0');

program
  .command('watch <pattern>')
  .description('Watch files matching pattern')
  .requiredOption('-c, --command <cmd>', 'Command to run on change')
  .option('-i, --ignore <pattern>', 'Ignore pattern', [])
  .option('--no-run-on-start', 'Skip initial run')
  .action(async (pattern, options) => {
    const ignore = Array.isArray(options.ignore) ? options.ignore : [options.ignore];
    
    console.log(chalk.cyan(`👀 Watching: ${pattern}`));
    console.log(chalk.gray(`Command: ${options.command}\n`));
    
    const watcher = chokidar.watch(pattern, {
      ignored: ignore.concat(['**/node_modules/**', '**/.git/**']),
      persistent: true,
      ignoreInitial: !options.runOnStart
    });
    
    let running = false;
    
    const execute = async (path) => {
      if (running) return;
      running = true;
      
      if (path) {
        console.log(chalk.yellow(`\n📝 Changed: ${path}`));
      }
      
      console.log(chalk.cyan('\n⚡ Executing...\n'));
      
      const start = Date.now();
      const code = await runCommand(options.command);
      const duration = Date.now() - start;
      
      if (code === 0) {
        console.log(chalk.green(`\n✅ Done in ${duration}ms\n`));
      } else {
        console.log(chalk.red(`\n❌ Failed (exit code ${code})\n`));
      }
      
      running = false;
    };
    
    watcher.on('change', execute);
    watcher.on('add', execute);
    
    if (options.runOnStart) {
      await execute(null);
    }
    
    console.log(chalk.gray('Press Ctrl+C to stop\n'));
    
    process.on('SIGINT', () => {
      console.log(chalk.gray('\n👋 Stopping watcher'));
      watcher.close();
      process.exit(0);
    });
  });

program
  .command('serve <dir>')
  .description('Watch directory and reload browser (uses browser-sync if available)')
  .option('-p, --port <port>', 'Port', '3000')
  .action(async (dir, options) => {
    const http = require('http');
    const fs = require('fs');
    const path = require('path');
    
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.gif': 'image/gif'
    };
    
    const server = http.createServer((req, res) => {
      let filePath = path.join(dir, req.url === '/' ? 'index.html' : req.url);
      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      
      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(404);
          res.end('File not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      });
    });
    
    server.listen(options.port, () => {
      console.log(chalk.green(`🌐 Server running at http://localhost:${options.port}`));
      console.log(chalk.gray('Press Ctrl+C to stop\n'));
    });
    
    // Watch and notify
    const watcher = chokidar.watch(dir, {
      ignored: ['**/node_modules/**', '**/.git/**']
    });
    
    watcher.on('change', (file) => {
      console.log(chalk.yellow(`📝 Changed: ${file}`));
      console.log(chalk.cyan('🔄 Reload browser to see changes\n'));
    });
  });

program.parse();
