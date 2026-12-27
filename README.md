<div align="center">

![Pingu Logo](https://raw.githubusercontent.com/ali-master/pingu/master/assets/logo.svg)

# 🐧 PINGU

**A modern ping utility with beautiful CLI output, real-time network analysis, and comprehensive performance metrics**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Release](https://github.com/ali-master/pingu/actions/workflows/release.yml/badge.svg)](https://github.com/ali-master/pingu/actions/workflows/release.yml)

[Features](#features) • [Installation](#installation) • [Usage](#usage) • [Development](#development) • [Contributing](#contributing)

</div>

---

![Pingu terminal dashboard with a simulated latency trace and one lost packet](https://raw.githubusercontent.com/ali-master/pingu/master/assets/terminal.svg)

## ✨ Features

- 🎨 **Beautiful Terminal UI** - A live packet timeline, color-coded latency plot and responsive statistics
- 📊 **Real-time Monitoring** - Live ping results with animated progress indicators
- 🔍 **Comprehensive Analysis** - Detailed network quality metrics, jitter analysis, and performance scoring
- 📱 **Responsive Design** - Adapts to different terminal sizes (narrow, medium, wide layouts)
- 🌐 **Cross-platform** - Works on Windows, macOS, Linux, and OpenBSD
- 📁 **Export Support** - Save detailed analysis results to JSON files
- 🎯 **Advanced Metrics** - Packet loss, response time distribution, streak analysis, and more
- ⚡ **Fast & Lightweight** - Standalone binaries and a portable npm CLI with zero runtime package dependencies

## 🚀 Quick Start

### npm

The npm CLI runs on Node.js 18.3+ and uses the system `ping` command. Standalone downloads include their own runtime.

```bash
npm install --global @usex/pingu
pingu -c 20 --chart 1.1.1.1
```

### One-line Installation

```bash
# Install latest version for your platform (auto-detects OS/arch)
curl -fsSL https://raw.githubusercontent.com/ali-master/pingu/master/scripts/install.sh | sh

# Force reinstall/upgrade without prompts
curl -fsSL https://raw.githubusercontent.com/ali-master/pingu/master/scripts/install.sh | sh -s -- --force
```

> **Note**: The installer automatically detects your operating system and CPU architecture, downloads the appropriate binary, and installs it to your system. It will try to install to `/usr/local/bin` (with sudo if needed) or fall back to `~/.local/bin`. When run non-interactively (piped), it will automatically proceed with upgrades.

### Platform-specific Downloads

#### macOS
```bash
# Apple Silicon (M1/M2/M3/M4)
curl -L https://github.com/ali-master/pingu/releases/latest/download/pingu-macos-arm64 -o pingu
chmod +x pingu && sudo mv pingu /usr/local/bin/

# Intel (x86_64)
curl -L https://github.com/ali-master/pingu/releases/latest/download/pingu-macos-amd64 -o pingu
chmod +x pingu && sudo mv pingu /usr/local/bin/
```

#### Linux
```bash
# x86_64 (AMD64)
curl -L https://github.com/ali-master/pingu/releases/latest/download/pingu-linux-amd64 -o pingu
chmod +x pingu && sudo mv pingu /usr/local/bin/

# ARM64 (AArch64)
curl -L https://github.com/ali-master/pingu/releases/latest/download/pingu-linux-arm64 -o pingu
chmod +x pingu && sudo mv pingu /usr/local/bin/
```

#### Windows
```powershell
# x86_64 (Intel/AMD)
Invoke-WebRequest -Uri "https://github.com/ali-master/pingu/releases/latest/download/pingu-windows-amd64.exe" -OutFile "pingu.exe"

# Add to PATH (optional)
$env:PATH += ";$PWD"
```

## 🔄 Upgrading Pingu

#### Automatic Upgrade

```bash
# Run the installer again to upgrade to the latest version
curl -fsSL https://raw.githubusercontent.com/ali-master/pingu/master/scripts/install.sh | sh
```

The installer will:
- Detect your existing installation
- Prompt you to confirm the upgrade
- Backup your current binary (with timestamp)
- Install the latest version
- Verify the installation

#### Manual Upgrade

```bash
# Check your current version
pingu --version

# Download the latest version for your platform
# (Replace with your specific platform from the examples above)
curl -L https://github.com/ali-master/pingu/releases/latest/download/pingu-linux-amd64 -o pingu-new

# Replace the existing binary
chmod +x pingu-new
sudo mv pingu-new /usr/local/bin/pingu

# Verify the upgrade
pingu --version
```

#### Version Management

```bash
# Check latest release version
curl -s https://api.github.com/repos/ali-master/pingu/releases/latest | grep tag_name

# Download a specific version (replace v1.0.0 with desired version)
curl -L https://github.com/ali-master/pingu/releases/download/v1.0.0/pingu-linux-amd64 -o pingu
```

### From Source

```bash
# Requires Bun 1.5+ and the system ping command
git clone https://github.com/ali-master/pingu.git
cd pingu
bun install
bun run build

# Binary will be available at ./dist/pingu
```

## 🗑️ Uninstalling Pingu

### Automatic Uninstall

If you installed Pingu using the installation script, you can remove it with:

```bash
# Remove from system-wide location
sudo rm -f /usr/local/bin/pingu

# Or remove from user location
rm -f ~/.local/bin/pingu
rm -f ~/bin/pingu

# Windows users
# Remove from user directory
Remove-Item "$HOME\.pingu\pingu.exe" -Force
Remove-Item "$HOME\.pingu" -Force
```

### Complete Uninstall

To completely remove Pingu and all related files:

```bash
# 1. Remove the binary
sudo rm -f /usr/local/bin/pingu
rm -f ~/.local/bin/pingu
rm -f ~/bin/pingu

# 2. Remove shell completions (if installed)
# Bash
rm -f ~/.local/share/bash-completion/completions/pingu
sudo rm -f /usr/local/etc/bash_completion.d/pingu

# Zsh
rm -f ~/.local/share/zsh/site-functions/_pingu

# Fish
rm -f ~/.config/fish/completions/pingu.fish

# 3. Remove any configuration files (if any)
rm -rf ~/.config/pingu
rm -rf ~/.pingu

# 4. Clean up PATH (if manually added)
# Edit your shell config file (.bashrc, .zshrc, etc.) and remove any lines containing:
# export PATH="$PATH:/path/to/pingu"
```

### Verify Uninstallation

```bash
# Check if pingu is removed
which pingu  # Should return nothing
pingu --version  # Should return "command not found"
```

## 📖 Usage

### Basic Usage

```bash
# Ping a host continuously
pingu google.com

# Ping with specific count
pingu -c 10 8.8.8.8

# Ping with custom interval and timeout
pingu --count 5 --interval 2 --timeout 10 example.com

# Export results to JSON
pingu -e --count 20 cloudflare.com
```

### Command Line Options

```
Usage
  $ pingu <host>
  $ pingu completion <shell>

Options
  --count, -c       Number of ping packets to send (default: unlimited)
  --chart, -ch      Display chart (default: false)
  --display, -d     Number of ping packets to display (default: 8)
  --interval, -i    Seconds between packets on Unix (default: 1)
  --timeout, -t     Time to wait for a response, in seconds (default: 5)
  --size, -s        Number of data bytes to be sent (default: 56)
  --export, -e      Export results to JSON file after completion

Commands
  completion <shell>    Generate shell completion script (bash, zsh, fish)

Examples
  $ pingu google.com
  $ pingu -c 10 8.8.8.8
  $ pingu --count 5 --interval 2 example.com
  $ pingu -e -c 100 cloudflare.com
  $ pingu completion bash > ~/.local/share/bash-completion/completions/pingu
```

### Reading the dashboard

The packet feed shows the newest replies first. The history strip runs from oldest to newest, with a cross for each loss. Use `--chart` to replace that strip with a latency plot scaled to the highest visible sample. Each bar represents a packet. The quality meter runs from 0 to 100.

Packet counts and loss cover the entire session. Latency, streaks and quality use the latest 256 packets. Pingu keeps only that window or the requested `--display` history, whichever is larger. With `--export` it keeps all entries in memory and writes a full-session JSON report on completion or Ctrl+C. On systems that only report missing replies in the final summary, Pingu appends those timeouts at the end. Their exact positions are unknown.

## 🎨 Responsive Design

The dashboard adjusts to both terminal width and height. Small terminals show a compact summary. Wider terminals add a second column for timing and streaks, then the response time distribution as space permits.

Set `NO_COLOR=1` to disable color. When piped to a file or another command, Pingu prints one line per observed reply or error followed by a plain-text summary.

## 📊 Network Quality Metrics

Pingu analyzes your network connection and provides detailed metrics:

- **Network Quality Score** (0-100): Overall connection quality
- **Jitter Analysis**: Response time variability measurement
- **Consistency Score**: Network stability assessment
- **Packet Loss Tracking**: Real-time loss percentage calculation
- **Response Time Distribution**: Categorized latency analysis
- **Streak Tracking**: Success/failure pattern analysis

## 🐚 Shell Completions

Pingu includes built-in shell completion support for bash, zsh, and fish shells, providing intelligent tab completion for all commands and options.

### Quick Setup

The installer automatically sets up completions, but you can also configure them manually:

**Bash:**
```bash
# Generate and install completion
pingu completion bash > ~/.local/share/bash-completion/completions/pingu

# Add to ~/.bashrc
source ~/.local/share/bash-completion/completions/pingu
```

**Zsh:**
```bash
# Generate and install completion
pingu completion zsh > ~/.local/share/zsh/site-functions/_pingu

# Add to ~/.zshrc
fpath=(~/.local/share/zsh/site-functions $fpath)
autoload -U compinit && compinit
```

**Fish:**
```bash
# Generate and install completion (auto-loaded)
pingu completion fish > ~/.config/fish/completions/pingu.fish
```

### Completion Features

- **🎯 Smart option completion** - Tab complete all flags and options
- **🔢 Value suggestions** - Intelligent suggestions for numeric options (count, interval, timeout)
- **🌐 Hostname completion** - Common hosts like `google.com`, `8.8.8.8`, `1.1.1.1`
- **📝 Contextual help** - Descriptions for all options and commands
- **⚡ Subcommand support** - Complete the `completion` command and shell types

### Usage Examples

```bash
# Tab completion for options
pingu --c<TAB>          # → --count --chart
pingu --count <TAB>     # → 1 2 3 4 5 10 20 50 100

# Hostname completion
pingu goo<TAB>          # → google.com
pingu 8.<TAB>           # → 8.8.8.8

# Completion command
pingu completion <TAB>  # → bash zsh fish
```

## 🛠️ Development

### Prerequisites

- [Bun](https://bun.sh/) 1.5+ for installation and builds
- Node.js 24.15+ for development tools and the system `ping` command

### Development Setup

```bash
# Clone the repository
git clone https://github.com/ali-master/pingu.git
cd pingu

# Install dependencies
bun install

# Start development mode against loopback
bun run dev --chart 127.0.0.1

# Type checking
bun run typecheck

# Run tests
bun run test

# Build for production
bun run build
```

### Project Structure

- `src/cli.ts` parses and validates arguments, help and completions.
- `src/run-ping.ts` manages the child process, input lines, signals and terminal refresh.
- `src/session.ts` tracks counts, bounds the live history and prepares JSON reports.
- `src/analyzer.ts` computes statistics from parsed entries or raw ping output.
- `src/dashboard.ts` renders the terminal view and plain-text logs.

`bun run build:cli` produces `dist/pingu.js` for npm. `bun run build:binary` produces the standalone `dist/pingu` for the current platform using Bun’s experimental `--trim` flag. `bun run build` builds both.

## 🤝 Contributing

We welcome contributions! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Areas for Contribution

- 🐛 Bug fixes and performance improvements
- ✨ New features and analysis metrics
- 📱 UI/UX enhancements and responsive design
- 🌍 Internationalization and localization
- 📚 Documentation improvements
- 🧪 Test coverage expansion

## 📝 License

This project is licensed under the MIT License - see the [LICENCE](LICENCE) file for details.

## 🙏 Acknowledgments

- Inspired by traditional ping utilities but with modern UX principles
- Special thanks to the open-source community for tools and libraries

---

<div align="center">

**[⬆ Back to Top](#-pingu)**

Made with 🐧 by [Ali Torki](https://github.com/ali-master)

</div>
