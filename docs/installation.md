[Pingu](../README.md) / Installation

# Install Pingu

Every build starts the operating system’s `ping` command. Check that it works in the same shell or container where you plan to run Pingu.

```sh
# macOS or Linux
ping -c 1 127.0.0.1
```

```powershell
# Windows
ping -n 1 127.0.0.1
```

## Node.js and npm

Use Node.js 18.3 or later. A maintained Node.js release is recommended. The npm package provides the `pingu` command.

```sh
# Try it once
npx --yes @usex/pingu -c 3 127.0.0.1

# Install or upgrade globally
npm install --global @usex/pingu@latest
pingu --version
```

To pin a project to a specific release, install it locally and run the local executable.

```sh
npm install --save-dev --save-exact @usex/pingu@1.1.0
npx pingu -c 3 127.0.0.1
```

## Standalone downloads

These executables include their own runtime. Download your platform’s file and [checksums.txt](https://github.com/ali-master/pingu/releases/latest/download/checksums.txt) from the **same release**. Use [the release list](https://github.com/ali-master/pingu/releases) for a pinned version.

| System | x64 | ARM64 |
| --- | --- | --- |
| macOS | [Intel](https://github.com/ali-master/pingu/releases/latest/download/pingu-macos-amd64) | [Apple silicon](https://github.com/ali-master/pingu/releases/latest/download/pingu-macos-arm64) |
| Linux | [x64](https://github.com/ali-master/pingu/releases/latest/download/pingu-linux-amd64) | [ARM64](https://github.com/ali-master/pingu/releases/latest/download/pingu-linux-arm64) |
| Windows | [x64 executable](https://github.com/ali-master/pingu/releases/latest/download/pingu-windows-amd64.exe) | No native build |

### macOS and Linux

Run `uname -m` to check your architecture. `x86_64` maps to `amd64` and `aarch64` maps to `arm64`. In the download directory, set `file` to the filename from the table. Continue only if the check reports `OK`.

```sh
file=pingu-macos-arm64
grep "  $file$" checksums.txt | shasum -a 256 -c -
```

On Linux, use `grep "  $file$" checksums.txt | sha256sum -c -` if `shasum` is unavailable.

```sh
mkdir -p "$HOME/.local/bin"
install -m 755 "$file" "$HOME/.local/bin/pingu"
export PATH="$HOME/.local/bin:$PATH"
pingu --version
```

Add the `export PATH` line to your shell profile if needed. Installing here replaces any existing binary at that path.

### Windows PowerShell

From the download directory, compare the SHA-256 hash before installing. The PATH change below lasts for the current session. Add `%USERPROFILE%\.pingu` to your user PATH to make it persistent.

```powershell
$file = 'pingu-windows-amd64.exe'
$line = Get-Content .\checksums.txt | Where-Object { $_.EndsWith("  $file") }
if (!$line -or (Get-FileHash $file -Algorithm SHA256).Hash -ne ($line -split '\s+')[0]) {
    throw 'Checksum missing or mismatched'
}
New-Item -ItemType Directory -Force "$HOME\.pingu" | Out-Null
Copy-Item $file "$HOME\.pingu\pingu.exe"
$env:Path = "$HOME\.pingu;$env:Path"
pingu --version
```

### Optional shell installer

On macOS or Linux, download and inspect the [installer](../scripts/install.sh) before running it.

```sh
curl -fsSL https://raw.githubusercontent.com/ali-master/pingu/master/scripts/install.sh -o install-pingu.sh
less install-pingu.sh
sh install-pingu.sh
```

The installer chooses the latest matching binary. It prefers `/usr/local/bin` when writable and otherwise uses `~/.local/bin`. On supported Windows shell environments such as Git Bash, the target is `~/.pingu/pingu.exe`. Only Windows x64 has a published executable.

The script prints available checksums. Use the manual download instructions above to compare against the published file. When an existing installation is detected, the installer prompts in a terminal and cancels in non-interactive mode. Run `sh install-pingu.sh --force` (or `-f`) to reinstall without prompting.

## Shell completions

Run `pingu completion` for setup help. Generate a script for your shell after installing Pingu. Regenerate it after an upgrade to pick up new options.

### Bash

```bash
mkdir -p ~/.local/share/bash-completion/completions
pingu completion bash > ~/.local/share/bash-completion/completions/pingu
source ~/.local/share/bash-completion/completions/pingu
```

If your shell does not load user completions automatically, add the `source` line to `~/.bashrc`.

### Zsh

```zsh
mkdir -p ~/.local/share/zsh/site-functions
pingu completion zsh > ~/.local/share/zsh/site-functions/_pingu
```

Place the following in `~/.zshrc`. If a framework already runs `compinit`, add just the `fpath` line before the framework starts.

```zsh
fpath=(~/.local/share/zsh/site-functions $fpath)
autoload -Uz compinit
compinit
```

### Fish

```fish
mkdir -p ~/.config/fish/completions
pingu completion fish > ~/.config/fish/completions/pingu.fish
```

Open a new shell and try Tab after `pingu --`. Suggestions vary by shell and include flags, common hosts, and values for numeric options.

## Upgrade or remove

Use the same method you installed with. For standalone upgrades, verify the new download before replacing the old executable. If the displayed version is unexpected, run `type -a pingu` in Bash or Zsh, or `Get-Command pingu -All` in PowerShell, to find duplicate installations.

- **Global npm** — run `npm uninstall --global @usex/pingu`.
- **Project npm** — run `npm uninstall @usex/pingu` from the project directory.
- **Standalone** — remove the specific executable you installed. Check for any timestamped backups left by the installer.
- **Completions** — remove the generated script and any startup lines you added. Keep shared completion directories and existing PATH entries.

Removing Pingu leaves JSON reports and redirected logs in place.

[Run a check and read the dashboard](cli.md)
