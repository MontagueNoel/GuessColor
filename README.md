## ColorGuess - 完整运行指南

一个基于 Zama FHEVM 的链上猜颜色小游戏（Solidity + Hardhat + Next.js）。本项目演示：外部加密输入、FHE 同态计算、Oracle 解密回调与前端“用户解密”展示的完整闭环。

### 环境要求
- **Node.js**: 建议 20 LTS（最低 18）
- **npm**: 8+（或使用 pnpm/yarn，自行替换命令）
- **浏览器**: Chrome/Brave + **MetaMask**
- （可选）Foundry anvil（若使用 anvil 网络）

### 目录总览
- `contracts/ColorGuess.sol`: 核心合约（FHE 流程：startGame -> guess -> onDecrypt）
- `deploy/deploy.ts`: hardhat-deploy 部署脚本
- `scripts/generate-abi.ts`: 读取 `deployments/` 生成前端 `frontend/src/abi/*.ts`
- `deployments/`: 不同网络的部署产物（地址+ABI）
- `frontend/`: Next.js 前端，集成 FHEVM 前端 SDK 与解密流程

## 本地快速开始（推荐）

> 目标：本地 Hardhat 节点 + 合约部署 + 生成前端 ABI + 启动前端。

1) 安装依赖（根目录）

```bash
npm install
```

2) 启动本地 Hardhat 节点（保持窗口常开）

```bash
npx hardhat node
```

3) 在另一终端部署到本地节点（网络名：localhost）

```bash
npx hardhat deploy --network localhost
```

> 备注：`package.json` 中的 `npm run deploy` 使用的是 `--network hardhat`（短暂、内存网络）。该方式不适合前端长期连接，建议使用上面的 `localhost`。

4) 生成前端 ABI 和地址映射

```bash
npx ts-node scripts/generate-abi.ts
```

生成后的文件：
- `frontend/src/abi/ColorGuessABI.ts`
- `frontend/src/abi/ColorGuessAddresses.ts`

5) 启动前端（默认端口 3001）

```bash
cd frontend
npm run dev
```

6) 钱包连接与体验
- 浏览器打开 `http://localhost:3001`
- MetaMask 网络切换到 `Localhost 8545`
- 如需资金，导入 `npx hardhat node` 启动时打印的任一私钥账户（本地账户自带大量测试 ETH）
- 页面中点击“Start Game”支付参与费，提交颜色猜测，加密结果会通过 Oracle 回调结算
- 页面支持“用户解密”展示最近一次结果（win/lose）

## 常用命令

在仓库根目录：

- 编译合约

```bash
npm run compile
```

- 部署（本地 localhost）

```bash
npx hardhat deploy --network localhost
```

- 部署（anvil，可选）

```bash
# 启动 anvil 后执行
npm run deploy:anvil
```

- 部署（ephemeral，非持久，主要用于脚本验证）

```bash
npm run deploy
```

- 生成前端 ABI 与地址映射

```bash
npx ts-node scripts/generate-abi.ts
```

- 启动前端

```bash
cd frontend && npm run dev
```

## 部署到 Sepolia（可选）

本项目已集成 Zama FHEVM 的 `SepoliaConfig`。在测试网使用前，配置 Hardhat 变量并部署：

1) 设置 Hardhat 变量（不会写入明文到代码库）

```bash
npx hardhat vars set MNEMONIC "你的12/24词助记词"
npx hardhat vars set INFURA_API_KEY "你的Infura项目ID"
```

2) 部署到 Sepolia

```bash
npm run deploy:sepolia
```

3) 生成前端 ABI 与地址映射

```bash
npx ts-node scripts/generate-abi.ts
```

4) 前端连接
- 钱包切换到 Sepolia
- 重新运行/刷新前端，前端会根据 chainId 读取 `ColorGuessAddresses.ts` 中的地址

> 提示：如需更改 RPC 提供商，将 `hardhat.config.ts` 中的 `sepolia.url` 替换为你的节点服务。

## 合约参数与管理

部署后默认参数：
- `numColors = 6`
- `participationFee = 0.001 ether`
- `rewardOnWin = 0.0015 ether`
- `protocolFeeBps = 100`（1%）

使用合约拥有者账户可更新配置：

```solidity
function setConfig(
  uint8 _numColors,
  uint256 _participationFee,
  uint256 _rewardOnWin,
  uint16 _protocolFeeBps,
  address _treasury
) external onlyOwner;
```

示例（本地）：

```bash
npx hardhat console --network localhost
```

```js
const d = require('./deployments/localhost/ColorGuess.json');
const [owner] = await ethers.getSigners();
const ColorGuess = await ethers.getContractFactory('ColorGuess');
const cg = ColorGuess.attach(d.address);
await cg.connect(owner).setConfig(6, ethers.parseEther('0.001'), ethers.parseEther('0.0015'), 100, owner.address);
```

## 原理速览
- `startGame()`: 生成密文目标颜色索引并保存当前局
- `guess(encGuess, inputProof)`: 接收外部密文输入、同态比较、缓存 `ebool` 结果、触发解密请求
- `onDecrypt(requestID, cleartexts, proof)`: 验证签名、解析明文结果并结算（奖励/手续费）、更新统计

## 故障排查
- **前端连不上本地链**：确认 `npx hardhat node` 在运行，钱包网络为 `Localhost 8545`
- **前端报找不到地址/ABI**：重新执行 `npx ts-node scripts/generate-abi.ts`（确保已在目标网络部署）
- **余额不足/交易失败**：在本地导入 Hardhat 账户；测试网为账户充值测试 ETH
- **FHE 解密无响应**：本地使用 Hardhat 插件模式验证；测试网需等待 Oracle 回调，检查浏览器控制台与节点日志
- **端口占用**：前端默认端口 3001，可通过 `npm run dev -- -p 3002` 指定

## 许可
本项目使用 MIT 许可证。



## 部署到 GitHub Pages（静态站点）

本项目已内置 GitHub Actions 工作流与 Next.js 静态导出配置，可一键推送到 Pages：

- 前端 `frontend/next.config.mjs` 已开启 `output: 'export'`、`images.unoptimized: true`、`trailingSlash: true`，并支持通过环境变量 `BASE_PATH` 自动设置 `basePath/assetPrefix`。
- 工作流 `.github/workflows/github-pages.yml` 会根据仓库名自动推导 `BASE_PATH`：
  - 若仓库名为 `<用户名>.github.io`，则 `BASE_PATH` 设为空字符串（根路径部署）。
  - 否则 `BASE_PATH` 设为 `/<repo>`（子路径部署）。
  - 无需手动修改配置。

### 使用步骤

1) 将仓库推送到 GitHub，并将默认分支设为 `main` 或 `master`。
2) 在仓库 Settings → Pages 中，将 Source 选择为 “GitHub Actions”。
3) 推送代码到默认分支后，Actions 会自动构建并部署，静态产物输出目录为 `frontend/out/`。

> 说明：工作流在构建时会自动创建 `frontend/out/.nojekyll`，确保 `_next` 等目录不会被 GitHub Pages 的 Jekyll 处理。

### 本地验证（可选）

若你的仓库不是 `<用户名>.github.io`，则可以在本地模拟子路径部署：

```bash
cd frontend
BASE_PATH=/你的仓库名 npm run build
npx serve out  # 或使用任意静态服务器打开 out 目录
```

访问 `http://localhost:<port>/你的仓库名/` 验证资源路径是否正确。
