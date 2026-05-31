# js-deobfuscator

JavaScript Obfuscator.io 解混淆工具，用于还原被 [javascript-obfuscator](https://github.com/nickkelly1/javascript-obfuscator) 混淆的代码。

## 功能特性

- 字符串数组识别与还原
- 解码函数自动执行
- 控制流平坦化还原（while-switch 结构）
- 死代码消除
- IIFE 解包
- 常量折叠
- 变量名语义还原

## 安装

```bash
git clone https://github.com/your-username/js-deobfuscator.git
cd js-deobfuscator
npm install

# 可选：全局安装
npm link
```

## 使用方法

### 基本用法

```bash
# 输出到终端
node bin/cli.js input.js

# 输出到文件
node bin/cli.js input.js -o output.js
```

### 选项

```
Usage: js-deob [options] [input]

JavaScript Obfuscator.io deobfuscation tool

Arguments:
  input                Input JS file path

Options:
  -o, --output <file>  Output file path
  -p, --passes <passes> Comma-separated list of passes to run
  -v, --verbose        Verbose output
  --stdin              Read from stdin
  --list-passes        List available passes
  -V, --version        output the version number
  -h, --help           display help for information
```

### 可用 Pass

| Pass | 说明 |
|------|------|
| `string-array` | 识别并提取字符串数组 |
| `string-decode` | 执行解码函数，替换为明文 |
| `control-flow` | 还原 while-switch 控制流 |
| `dead-code` | 删除不可达代码 |
| `iife-unwrap` | 解包立即执行函数 |
| `constant-fold` | 计算常量表达式 |
| `rename` | 还原变量名为可读形式 |

### 示例

```bash
# 完整解混淆
node bin/cli.js obfuscated.js -o clean.js --verbose

# 只执行字符串解码
node bin/cli.js obfuscated.js --passes string-array,string-decode

# 从管道读取
cat obfuscated.js | node bin/cli.js --stdin
```

## 工作原理

工具按以下顺序执行解混淆：

1. 提取字符串数组
2. 执行解码函数替换调用
3. 还原控制流平坦化
4. 消除死代码
5. 解包 IIFE
6. 折叠常量
7. 重命名变量

## 局限性

- 仅支持 Obfuscator.io 生成的混淆代码
- 部分高级混淆选项可能无法完全还原
- 变量名还原为启发式，不一定完全准确

## License

MIT
