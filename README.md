# js-re-tools

JavaScript reverse engineering toolkit. A collection of CLI tools for deobfuscating and analyzing obfuscated JavaScript code.

## Tools

### js-deobfuscator

Deobfuscation tool for JavaScript code obfuscated by [obfuscator.io](https://obfuscator.io/).

**Features:**
- String array extraction and decoding
- Control flow restoration
- Dead code elimination
- IIFE unwrapping
- Constant folding
- Variable renaming

```bash
cd js-deobfuscator
npm install
node bin/cli.js input.js -o output.js -v
```

See [js-deobfuscator/README.md](./js-deobfuscator/README.md) for details.

---

### webpack-patcher

Webpack module extraction tool for reverse engineering webpack bundles.

**Features:**
- Auto-detects webpack4, webpack5, and static object formats
- Extracts target modules with full transitive dependency chain
- Generates standalone executable JS with minimal runtime
- Lists all modules and visualizes dependency trees

```bash
cd webpack-patcher
npm install
node bin/cli.js input.js --list-modules
node bin/cli.js input.js -m moduleId -o output.js
```

See [webpack-patcher/README.md](./webpack-patcher/README.md) for details.

---

## Quick Start

```bash
# Clone
git clone https://github.com/<username>/js-re-tools.git
cd js-re-tools

# Install dependencies for both tools
cd js-deobfuscator && npm install && cd ..
cd webpack-patcher && npm install && cd ..

# Use
node js-deobfuscator/bin/cli.js --help
node webpack-patcher/bin/cli.js --help
```

## Requirements

- Node.js >= 18

## License

MIT
