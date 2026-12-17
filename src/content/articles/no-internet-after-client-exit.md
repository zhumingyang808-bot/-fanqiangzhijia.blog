---
title: "代理客户端退出后无法正常上网"
description: "解决代理软件关闭、崩溃或电脑重启后浏览器提示ERR_PROXY_CONNECTION_FAILED或无法解析域名的残留故障，涵盖系统代理与虚拟网卡清理。"
group: "G"
groupName: "故障排查"
category: "故障排查"
publishedAt: "2026-12-11"
updatedAt: "2026-12-17"
primaryKeyword: "代理退出后无法上网"
secondaryKeywords:
  - "系统代理残留"
  - "ERR_PROXY_CONNECTION_FAILED"
  - "TUN网卡残留"
  - "DNS未恢复"
relatedBrands: []
relatedTools: []
relatedArticles:
  - "dns-resolution-and-network-issues"
  - "browser-works-apps-cannot-connect"
  - "config-read-error-after-client-update"
relatedTerms: []
targetChars: "2000-4000"
readingMinutes: 5
featured: false
faqs:
  - q: "为什么每次强制关机或软件闪退后，连百度都打不开了？"
    a: "代理客户端正常退出时会自动把系统代理开关拨回“关闭”，并还原DNS和路由表；一旦发生闪退、任务管理器强杀或直接断电，清理代码来不及执行，系统依然傻等着把所有网页流量发往已经关闭的127.0.0.1本地端口，自然就断网了。"
  - q: "在Windows设置里关闭了代理开关，为什么Chrome还是提示代理服务器连接失败？"
    a: "可能是Windows注册表或浏览器自身扩展程序（如SwitchyOmega）接管了代理设置，也可能是本地DNS缓存里还留着Fake-IP（198.18.x.x）的记录，需要同步清理浏览器扩展状态和刷新系统DNS缓存。"
  - q: "微信、QQ能正常收发消息，但所有网页都打不开，也是这个原因吗？"
    a: "是的，这是最典型的系统代理残留症状。因为微信和QQ很多基础连接不完全依赖系统HTTP代理，而浏览器严格遵循系统代理配置，一旦指向死掉的本地端口就会立刻全盘报错。"
---

很多用户都遇到过这样尴尬的局面：代理客户端一打开，国内国外都能正常上网；可一旦把软件退出、或者电脑异常重启后，**连国内网站（如百度、B站、淘宝）都打不开了**，只能重新打开代理软件才能恢复。这种故障几乎 100% 源于客户端退出时未能正常清理接管状态，按以下标准流程操作，1 分钟内即可彻底解除。

## 具体症状

- 退出代理软件后，浏览器打开任何网页均秒报 `ERR_PROXY_CONNECTION_FAILED`（代理服务器连接失败）或 `无法连接到代理服务器`。
- 微信/QQ 勉强能收发文字消息，但浏览器、软件商店和网页加载全部卡死。
- 部分页面报错 `ERR_NAME_NOT_RESOLVED` 或 `ping 域名` 返回 `198.18.0.x`、`127.0.0.1` 等异常本地地址。

## 可能原因

1. **系统代理（System Proxy）开关残留**：软件闪退、被任务管理器强杀或直接关机，导致操作系统的 HTTP/HTTPS 代理依然指向已关闭的 `127.0.0.1:7890`（或其他本地端口）。
2. **系统 DNS 指向残留**：部分客户端开启 TUN 模式或系统 DNS 修改后，退出时未能把网卡 DNS 恢复为自动获取（DHCP），导致 DNS 仍指向 `127.0.0.1` 或 `198.18.0.2`。
3. **Fake-IP 本地缓存残留**：系统或浏览器缓存了客户端运行时分配的 `198.18.0.0/16` 虚拟 IP，软件退出后这些虚拟 IP 无人响应。
4. **虚拟网卡（TUN / TAP）或系统服务残留**：客户端后台服务（Service）异常卡死，虚拟网卡和默认路由表（`0.0.0.0/0`）未被移除，拦截了全盘流量。
5. **浏览器代理插件未切回“直接连接”**：例如 Chrome/Edge 安装了 SwitchyOmega 等插件，手动锁死在了代理情景模式。

## 排查顺序

1. **检查并关闭系统级代理开关** → 解决 85% 的 `ERR_PROXY_CONNECTION_FAILED` 报错。
2. **检查浏览器扩展插件状态** → 排除浏览器独立代理锁死。
3. **检查网卡 DNS 与清理 DNS 缓存** → 解决 Fake-IP 或本地 `127.0.0.1` 解析残留。
4. **检查系统路由表与残留虚拟网卡/后台进程** → 解决 TUN 模式崩溃导致的底层断网。

## 操作方法

### 第一步：手动关闭操作系统代理设置

- **Windows 10 / 11**：
  1. 按 `Win + I` 打开“设置” → **网络和 Internet** → **代理（Proxy）**。
  2. 将“使用代理服务器”开关拨为 **关闭（Off）**；同时确认上方“自动检测设置”保持开启或按需关闭，“使用设置脚本（PAC）”保持关闭。
  3. 快捷命令行清理（在 PowerShell 中直接执行，立即生效）：
     ```powershell
     Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -Name ProxyEnable -Value 0
     Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -Name AutoConfigURL -Value '' -ErrorAction SilentlyContinue
     ```
  4. 补充排查 WinHTTP 底层代理（部分系统服务或微软商店依赖此项）：在管理员 PowerShell 中执行 `netsh winhttp show proxy`，如果显示的不是 `Direct access (no proxy server)`，执行 `netsh winhttp reset proxy` 重置。
- **macOS**：
  1. 打开“系统设置” → **网络** → 点击当前连接的 Wi-Fi 或以太网 → **详细信息** → **代理**。
  2. 取消勾选 **自动代理配置（PAC）**、**网页代理（HTTP）**、**安全网页代理（HTTPS）** 和 **SOCKS 代理**，点击好保存。
  3. 快捷终端命令清理（以 Wi-Fi 为例）：
     ```bash
     networksetup -setwebproxystate "Wi-Fi" off
     networksetup -setsecurewebproxystate "Wi-Fi" off
     networksetup -setsocksfirewallproxystate "Wi-Fi" off
     networksetup -setautoproxystate "Wi-Fi" off
     ```

### 第二步：排查浏览器代理扩展与环境变量

1. 检查 Chrome、Edge 或 Firefox 右上角是否安装并启用了 **Proxy SwitchyOmega**、**ZeroOmega** 等插件。如果插件图标处于彩色激活状态，点击切换为 **`[直接连接]`** 或 **`[系统代理]`**。
2. 检查 Chrome 是否因异常关闭导致自身代理参数缓存，可在浏览器设置中搜索“代理”，确认点击“打开您计算机的代理设置”后处于关闭状态。
3. 若此前在系统环境变量中手动写入过 `HTTP_PROXY` / `HTTPS_PROXY`，在 Windows“编辑系统环境变量”或 macOS `~/.zshrc` 中将其删除，否则命令行工具与部分 Electron 应用（如 VS Code）退出代理后仍会报错。

### 第三步：清理残留 DNS、路由表与虚拟网卡

1. **恢复网卡 DNS 为自动获取**：
   - Windows：进入“更改适配器选项” → 右键当前联网网卡 → 属性 → 双击 `IPv4`，确认选择了 **“自动获得 DNS 服务器地址”**（若看到固定填着 `127.0.0.1` 或 `198.18.0.2`，立刻改回自动获取；同时检查 `IPv6` 属性里的 DNS 是否也被固定）。
   - macOS：网络详细信息 → **DNS**，选中列表中残留的 `127.0.0.1` 或 `198.18.0.2` 点击 `-` 号删除，保留路由器分配的默认 DNS。
2. **刷新系统 DNS 缓存**（清理残留的 Fake-IP）：
   - Windows PowerShell 执行：`ipconfig /flushdns`
   - macOS Terminal 执行：`sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`
3. **清理残留进程、路由表与虚拟网卡**：
   - 打开任务管理器（Windows）或活动监视器（macOS），搜索并结束残留的 `mihomo`、`clash`、`sing-box`、`v2ray`、`xray` 核心进程。
   - 若“网络连接”面板里仍看得到名为 `Mihomo`、`Clash`、`sing-box` 或 `Meta` 的虚拟网卡，直接禁用或卸载它，然后断开 Wi-Fi 重连一次以重建干净的系统默认路由表（`0.0.0.0/0`）。
   - 极端情况下（Windows 底层 Winsock 协议栈损坏），可在管理员命令行执行 `netsh winsock reset` 并重启电脑彻底还原网络栈。

### 第四步：移动端与浏览器独立网络状态重置

1. **iOS / Android 手机端退出后断网**：如果在手机上强行划掉或卸载了代理 App，但系统状态栏依然显示 `VPN` 图标，或者浏览器打不开国内网站，可进入手机 **设置 → VPN 与设备管理（或通用 → VPN）**，确认代理 App 对应的描述文件处于“未连接”状态；必要时开关一次 **飞行模式（开启 5 秒后关闭）**，强制手机基带与系统网络栈重新向路由器或基站获取 DNS 与路由表。
2. **清理 Chrome / Edge 内部连接池与 DNS 缓存**：有时操作系统已经恢复正常，但浏览器内部仍缓存着代理端口的失败状态。在地址栏访问 `chrome://net-internals/#dns` 点击 `Clear host cache`，再进入 `chrome://net-internals/#sockets` 点击 `Flush socket pools` 清空复用套接字池即可秒恢复。

## 验证步骤

1. 在终端执行 `nslookup www.baidu.com`，确认返回的 Server 为你的路由器或运营商 DNS（如 `192.168.1.1` 或 `223.5.5.5`），且解析出的 IP 为真实公网 IP（不再是 `198.18.x.x` 或 `127.0.0.1`）。
2. 在终端执行 `curl -I https://www.baidu.com`，确认直接返回 `HTTP/1.1 200 OK` 或 `HTTP/2 200` 且不再尝试连接 `127.0.0.1`。
3. 在浏览器新建无痕窗口打开 `https://www.baidu.com` 和常用国内软件，确认秒开且无任何代理报错，同时重启浏览器主窗口验证现有标签页与系统内置应用也已全部恢复正常联网与解析。

## 恢复措施

- **最快的傻瓜式一键恢复**：如果手头还能打开代理客户端，最省力的办法往往是**重新打开该客户端 → 在软件内手动关闭“系统代理”和“TUN 模式”开关 → 再点击正常退出（Quit）**，让软件自己跑完退出清理流程。
- **预防再次发生**：平时尽量通过托盘菜单的“退出”按钮关闭软件，不要直接用任务管理器强杀或直接长按电源键关机；如果使用 TUN 模式，确保客户端以正常的服务模式安装，避免权限不足导致路由清理失败；部分客户端设置中提供“退出时自动关闭系统代理”及“开机自启”，建议检查并保持合理配置。
- **极端情况下的网络重置**：如果经过上述所有步骤依然全网不通，Windows 可使用系统自带的 **“设置 → 网络和 Internet → 高级网络设置 → 网络重置”**，一键将所有虚拟网卡与系统网络配置还原为出厂状态后重启电脑；macOS 则可在“系统设置 → 网络”中新建一个全新的“网络位置（Location）”，系统会自动生成一套干净的默认网卡配置而无需重装系统。
- **避免多客户端抢占代理开关**：不要在同一台电脑上同时运行两款代理客户端（例如同时开着 Clash Verge Rev 和 v2rayN），它们会互相覆盖系统代理端口和系统路由表，导致其中一款退出时另一款的残留配置依然锁死本地端口。如果平时确实需要备用客户端，切换前务必通过托盘菜单彻底退出前一个软件并确认系统代理已归零，再启动另一个软件，这样能从源头上杜绝退出断网的连锁反应，并保持系统网络配置、虚拟网卡路由与本地解析缓存长期处于干净稳定状态，减少日常频繁重启电脑的麻烦，保障基础网络随时可用。
