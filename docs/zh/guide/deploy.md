# 第四节 部署与 Actions

站点用 **GitHub Pages + GitHub Actions** 部署：推送到 `main` 就自动发布，不需要本地构建。

线上地址：<https://novasheep.github.io/Document/>

## 部署链路

```text
本地编辑 → 双击 sync.bat → git push origin main
        → Actions 触发 deploy.yml
        → 上传 docs/ 目录为 Pages artifact
        → 发布到 https://novasheep.github.io/Document/
```

## 仓库一次性设置

打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**（不是 `Deploy from a branch`）。这是当前工作流生效的前提。

如果你更习惯传统方式，也可以把 Source 设为 `Deploy from a branch`，分支选 `main`、目录选 `/docs`——两种方式二选一，不要同时开。

## 工作流清单

| 文件 | 触发时机 | 作用 |
| :--- | :--- | :--- |
| `.github/workflows/deploy.yml` | push 到 `main` / 手动 | 部署 `docs/` 到 Pages |
| `.github/workflows/ci.yml` | push / PR 到 `main`、`dev` | 校验 Python 脚本与文档链接 |
| `.github/workflows/stats.yml` | 每天定时 / 手动 | 重新生成统计页并提交回仓库 |

### deploy.yml 的关键点

```yaml
permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v4
      - uses: actions/upload-pages-artifact@v3
        with:
          path: './docs'
      - uses: actions/deploy-pages@v4
```

- `path: './docs'` 是发布源，只上传站点目录，不会把 `code/`、`.git/` 一起发布；
- `permissions` 里的 `pages: write` 和 `id-token: write` 是 Pages 部署必需，缺一个就会报 `Resource not accessible by integration`。

### ci.yml 做什么

```yaml
- name: 语法检查
  run: python -m py_compile code/analyze_docs.py
- name: 统计脚本自检
  run: python code/analyze_docs.py --check
- name: 检查 Markdown 链接
  run: python code/check_links.py
```

CI 不生成产物、不提交，只做「会不会把站点搞坏」的拦截。

### stats.yml 做什么

每天 02:00（UTC+8）跑一次，也可以在 Actions 页面手动触发：

```yaml
- run: python code/analyze_docs.py
- uses: stefanzweifel/git-auto-commit-action@v5
  with:
    commit_message: "chore(stats): 自动更新统计"
```

用 `GITHUB_TOKEN` 提交不会再触发新的 workflow run，所以不会出现自己触发自己的死循环。

## 在 Actions 里跑 Python

工作流里直接 `uses: actions/setup-python@v5` 即可：

```yaml
- uses: actions/setup-python@v5
  with:
    python-version: '3.11'

- name: 安装依赖（可选）
  run: |
    python -m pip install --upgrade pip
    pip install -r requirements.txt   # 没有依赖时可以省略

- name: 运行脚本
  run: python code/analyze_docs.py
```

`analyze_docs.py` 只用了标准库，所以不装依赖也能跑。以后要加第三方库（比如 pandas 做数据分析），把包名写进 `requirements.txt` 就行。

## 本地预览

双击 `preview.bat`，会在 <http://localhost:3000> 起一个静态服务器指向 `docs/`。改完文件刷新浏览器即可，不用推送到远端。

等价命令：

```bash
python -m http.server 3000 --directory docs
```

> 直接用浏览器打开 `docs/index.html`（`file://` 协议）会因为跨域限制导致侧边栏、搜索加载失败，必须走 HTTP 服务。

## 常见问题

**Actions 报 `Pages site not found`**
Settings → Pages 里的 Source 还没设成 GitHub Actions，或者第一次部署尚未完成。

**部署成功但页面是旧的**
Pages 有 CDN 缓存，等 1–2 分钟；也可以打开无痕窗口验证。docsify 本身对 Markdown 文件会带缓存，必要时 Ctrl+F5。

**统计页没有更新**
`stats.yml` 是定时任务，也可以到 Actions 页面点 `Run workflow` 手动触发。

**推送被拒绝 `non-fast-forward`**
`sync.bat` 已经内置 `git pull --rebase`；如果仍有冲突，手动解决后 `git rebase --continue`，再双击同步。
