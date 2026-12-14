# 一键同步脚本（PowerShell）
#
# 用途：把本地改动提交并推送到 GitHub，随后由 GitHub Actions 自动部署。
#
# 用法：
#   .\scripts\sync.ps1                  # 提交所有改动并推送到当前分支的上游
#   .\scripts\sync.ps1 -Message "..."   # 自定义提交信息
#   .\scripts\sync.ps1 -DryRun          # 只预览会做什么，不实际提交
#   .\scripts\sync.ps1 -Force           # 跳过 main 分支保护提示
#   .\scripts\sync.ps1 -NoStats         # 跳过统计刷新
#
# 退出码：0 成功；1 失败；2 无改动。

[CmdletBinding()]
param(
    [string]$Message,
    [string]$Remote = 'origin',
    [switch]$DryRun,
    [switch]$Force,
    [switch]$NoStats
)

$ErrorActionPreference = 'Stop'

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
} catch {
    # 个别终端不支持，忽略
}

$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

# --------------------------------------------------------------------------- #
# 从 docs/config/site.config.js 读取站点信息，避免在脚本里重复硬编码仓库地址
# --------------------------------------------------------------------------- #
$SiteConfigPath = Join-Path $RepoRoot 'docs/config/site.config.js'
$SiteOwner = ''
$SiteRepo = ''
$SiteUrl = ''

if (Test-Path $SiteConfigPath) {
    try {
        $configText = Get-Content -Path $SiteConfigPath -Raw -Encoding UTF8

        # 只在 repository: { ... } 段里取 owner / name，
        # 否则会误命中上面 site.name（站点名和仓库名常常不同）
        $repoBlock = ''
        if ($configText -match "(?s)repository\s*:\s*\{(.*?)\}") {
            $repoBlock = $Matches[1]
        }
        if ($repoBlock -match "owner\s*:\s*'([^']*)'") { $SiteOwner = $Matches[1] }
        if ($repoBlock -match "name\s*:\s*'([^']*)'") { $SiteRepo = $Matches[1] }

        # baseUrl 在 deploy 段里，全文匹配即可（该键只出现一次）
        if ($configText -match "(?s)deploy\s*:\s*\{(.*?)\}") {
            $deployBlock = $Matches[1]
            if ($deployBlock -match "baseUrl\s*:\s*'([^']*)'") { $SiteUrl = $Matches[1] }
        }
    } catch {
        # 配置读取失败不阻塞同步，后面会回退到默认提示
    }
}

# 没有显式配置站点地址时，按 GitHub Pages 项目站的规则推出来
if (-not $SiteUrl -and $SiteOwner -and $SiteRepo) {
    $SiteUrl = "https://$($SiteOwner.ToLower()).github.io/$SiteRepo/"
}

function Write-Step {
    param([string]$Text)
    Write-Host "==> $Text" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Text)
    Write-Host "  [OK] $Text" -ForegroundColor Green
}

function Write-Note {
    param([string]$Text)
    Write-Host "  [..] $Text" -ForegroundColor Yellow
}

function Write-Fail {
    param([string]$Text)
    Write-Host "  [!!] $Text" -ForegroundColor Red
}

# 执行 git 命令；失败时抛出带输出的异常
#
# 注意：git 会把进度、提示写到 stderr（例如 "From github.com:..."），而
# PowerShell 在 $ErrorActionPreference='Stop' 下会把 2>&1 重定向来的 stderr
# 记录当成终止错误。这里临时改成 Continue，只靠退出码判定成败。
function Invoke-Git {
    param([string[]]$GitArgs)

    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = & git @GitArgs 2>&1
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previous
    }

    if ($code -ne 0) {
        $joined = ($output | ForEach-Object { $_.ToString() } | Out-String).Trim()
        throw ("git " + ($GitArgs -join ' ') + " 失败（退出码 $code）：`n" + $joined)
    }
    return $output
}

function Exit-With {
    param([int]$Code, [string]$Text)

    if ($Text) {
        if ($Code -eq 0) { Write-Ok $Text } else { Write-Fail $Text }
    }
    Write-Host ''
    if ($Code -eq 0) {
        Write-Host '完成。GitHub Actions 约 1-2 分钟后完成部署：' -ForegroundColor Green
        if ($SiteUrl) {
            Write-Host "  $SiteUrl" -ForegroundColor Green
        } else {
            Write-Host '  （在 docs/config/site.config.js 里填好 owner / name 后，这里会显示站点地址）' -ForegroundColor DarkGray
        }
    } else {
        Write-Host '未完成，请根据上面的提示处理后重试。' -ForegroundColor Yellow
    }
    Write-Host ''
    if ($env:DSH_NONINTERACTIVE -ne '1') {
        Read-Host '按回车键关闭窗口' | Out-Null
    }
    exit $Code
}

# --------------------------------------------------------------------------- #
# 0. 环境检查
# --------------------------------------------------------------------------- #
Write-Host ''
Write-Host '  Document 一键同步  ' -ForegroundColor White -BackgroundColor DarkGreen
Write-Host ''

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Exit-With 1 '未找到 git，请先安装 Git for Windows：https://git-scm.com/download/win'
}

try {
    Invoke-Git @('rev-parse', '--is-inside-work-tree') | Out-Null
} catch {
    Exit-With 1 "当前目录不是 git 仓库：$RepoRoot"
}

$branch = (Invoke-Git @('rev-parse', '--abbrev-ref', 'HEAD') | Select-Object -First 1).Trim()
if ($branch -eq 'HEAD' -or -not $branch) {
    Exit-With 1 '当前处于游离 HEAD 状态，请先切换到一个分支（git switch main）。'
}

Write-Step "仓库：$RepoRoot"
Write-Ok "当前分支：$branch"

$remotes = @(Invoke-Git @('remote'))
if ($remotes -notcontains $Remote) {
    Exit-With 1 "未找到远程 '$Remote'，请先执行：git remote add $Remote git@github.com:$SiteOwner/$SiteRepo.git"
}

$upstream = ''
try {
    $upstream = (Invoke-Git @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}') | Select-Object -First 1).Trim()
} catch {
    $upstream = ''
}

if (-not $upstream) {
    Write-Note "分支 $branch 尚未设置上游，尝试关联 $Remote/$branch"
    try {
        Invoke-Git @('fetch', $Remote, $branch) | Out-Null
        Invoke-Git @('branch', "--set-upstream-to=$Remote/$branch", $branch) | Out-Null
        Write-Ok "已设置上游：$Remote/$branch"
    } catch {
        Write-Note "远程分支 $Remote/$branch 尚不存在，首次推送时自动创建"
    }
}

# --------------------------------------------------------------------------- #
# 1. 分支保护提示
# --------------------------------------------------------------------------- #
if ($branch -eq 'main' -and -not $Force -and -not $DryRun) {
    Write-Note '当前在 main 分支。按项目规范，功能改动建议走 feat/* 分支再合并。'
    Write-Host '       继续将直接把改动提交到 main，并立即触发线上部署。' -ForegroundColor DarkGray
    if ($env:DSH_NONINTERACTIVE -eq '1') {
        Write-Note '非交互模式，自动继续。'
    } else {
        $answer = Read-Host '       确认继续？(y/N)'
        if ($answer -notmatch '^(y|yes|Y|YES)$') {
            Exit-With 1 '已取消。建议执行：git switch -c feat/你的改动名'
        }
    }
}

# --------------------------------------------------------------------------- #
# 2. 刷新统计（可选）
# --------------------------------------------------------------------------- #
if (-not $NoStats) {
    if (Get-Command python -ErrorAction SilentlyContinue) {
        Write-Step '刷新统计页'
        try {
            & python 'code/analyze_docs.py' --quiet 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Write-Ok 'docs/stats/README.md 已更新'
            } else {
                Write-Note '统计脚本执行失败，已跳过（不影响同步）'
            }
        } catch {
            Write-Note "统计脚本异常，已跳过：$($_.Exception.Message)"
        }
    } else {
        Write-Note '未检测到 python，跳过统计（Actions 会每天自动更新）'
    }
}

# --------------------------------------------------------------------------- #
# 3. 检查改动
# --------------------------------------------------------------------------- #
Write-Step '检查本地改动'
$status = @(Invoke-Git @('status', '--porcelain'))
if ($status.Count -eq 0) {
    Write-Ok '工作区干净，没有需要提交的改动'
    if (-not $DryRun) {
        Write-Step "尝试拉取 $Remote/$branch"
        try {
            Invoke-Git @('pull', '--rebase', '--autostash', $Remote, $branch) | Out-Null
            Write-Ok '已与远程同步'
        } catch {
            Write-Note "拉取失败：$($_.Exception.Message)"
        }
    }
    Exit-With 2 '没有新内容需要推送'
}

$status | Select-Object -First 15 | ForEach-Object { Write-Host "        $_" -ForegroundColor DarkGray }
if ($status.Count -gt 15) {
    Write-Host "        ... 还有 $($status.Count - 15) 项" -ForegroundColor DarkGray
}
Write-Ok "共 $($status.Count) 项改动"

if ($DryRun) {
    Exit-With 0 '预览完成（未提交、未推送）'
}

# --------------------------------------------------------------------------- #
# 4. 提交
# --------------------------------------------------------------------------- #
Write-Step '暂存并提交'
Invoke-Git @('add', '-A') | Out-Null

if (-not $Message) {
    $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm'
    $Message = "docs: 同步站点更新 ($stamp)"
}
if ($Message -notmatch '^[a-z]+(\(.+\))?!?:') {
    $Message = "docs: $Message"
}

try {
    Invoke-Git @('commit', '-m', $Message) | Out-Null
    Write-Ok "已提交：$Message"
} catch {
    Exit-With 1 "提交失败：$($_.Exception.Message)"
}

# --------------------------------------------------------------------------- #
# 5. 拉取并推送
# --------------------------------------------------------------------------- #
Write-Step "拉取 $Remote/$branch 的最新提交"
try {
    Invoke-Git @('pull', '--rebase', '--autostash', $Remote, $branch) | Out-Null
    Write-Ok '已合并远程更新'
} catch {
    Write-Fail "拉取失败，可能存在冲突：$($_.Exception.Message)"
    Write-Host '       处理方式：' -ForegroundColor Yellow
    Write-Host '         1) git status                查看冲突文件' -ForegroundColor Yellow
    Write-Host '         2) 手动解决冲突后 git add <文件>' -ForegroundColor Yellow
    Write-Host '         3) git rebase --continue     继续变基' -ForegroundColor Yellow
    Write-Host '         4) 再次双击 sync.bat         重试同步' -ForegroundColor Yellow
    Exit-With 1 '同步中止'
}

Write-Step "推送到 $Remote/$branch"
try {
    Invoke-Git @('push', $Remote, $branch) | Out-Null
    Write-Ok '推送成功'
} catch {
    Exit-With 1 "推送失败：$($_.Exception.Message)"
}

Exit-With 0 "同步完成：$Message"
