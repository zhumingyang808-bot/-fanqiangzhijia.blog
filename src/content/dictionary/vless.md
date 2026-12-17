---
term: "VLESS"
fullName: "VLESS Protocol（轻量无状态代理协议）"
category: "代理协议"
summary: "由Xray/V2Ray社区推出的轻量级、无状态传输代理协议，剥离内置加密开销，通常与TLS或REALITY结合实现高性能隐蔽传输。"
updatedAt: "2026-12-17"
relatedArticles: []
relatedTerms: ["trojan", "hysteria2", "tcp", "tun-mode", "dns"]
---

## 简明解释

VLESS（原意可理解为无状态的轻量 VMess 演进协议）是一种现代化的开源代理传输协议，最初由 V2Ray 社区提出并在 **Xray-core**、**sing-box** 等主流内核中得到广泛支持与演进。与传统自带复杂加密层的协议不同，VLESS 本身**不提供载荷加密**，而是作为一个极简的指令与分帧头部，直接依托外层的 **TLS** 或 **REALITY** 安全通道完成加密与防探测。

## 技术原理

早期代理协议（如 VMess）自带时间戳强校验与 AEAD 对称加密，一旦外层再套用 HTTPS/TLS 加密，就会形成“加密套加密（Double Encryption）”的冗余开销，在低功耗路由器或高并发服务器上白白浪费 CPU 性能。VLESS 彻底重构了这一架构：

1. **极简无状态协议头**：VLESS 取消了对系统时间的强依赖（无需严格的 90 秒时间同步容错，降低了客户端因系统时钟偏差导致的断连故障），其请求头仅包含版本号、16 字节用户 **UUID**、附加信息（如流控标识）以及目标地址/端口，解析开销极低。
2. **彻底解耦传输安全层**：VLESS 明确要求自身运行在可靠的安全传输层之上，最常见的组合包括：
   - **VLESS + TLS（通常搭配 WebSocket 或 gRPC）**：适合套用 Cloudflare CDN 中转或与 Nginx/Caddy 网站服务共存。
   - **VLESS + Vision + TLS**：通过 XTLS Vision 流控技术消除“TLS 内套 TLS（TLS in TLS）”产生的特征包长规律，并允许在握手完成后直接进行底层数据零拷贝转发（Splice），极大提升吞吐性能。
   - **VLESS + REALITY**：无需购买域名和自签证书，直接借用真实存在的第三方高信誉网站（如微软、苹果等支持 TLS 1.3 与 X25519 的目标站点）的公钥特征完成握手伪装，主动探测者会看到原封不动的真实官网响应，从而极大提高抗主动探测能力。同时，为了规避客户端 TLS 指纹特征差异，REALITY 通常配合 **uTLS** 模拟 Chrome、Safari 或 Firefox 等主流浏览器的 ClientHello 指纹。

## 常见使用场景

- **自建个人高隐蔽性直连节点**：使用 `VLESS + TCP + REALITY` 方案，无需注册域名、无需配置 Nginx 与申请 SSL 证书，单条命令即可在海外 VPS 上部署出极难被特征识别的高速节点。
- **配合 CDN 救活被阻断 IP 的节点**：通过 `VLESS + WebSocket/gRPC + TLS`，将流量托管至 Cloudflare 等全球 CDN 边缘节点，即使源站 IP 直连受阻仍可恢复连通。
- **高性能软路由与百兆/千兆大流量传输**：由于没有冗余的双重加解密损耗，搭配 XTLS Vision 在 ARM 架构硬路由或低配 VPS 上也能跑出极高的单线程吞吐量。

## 与相近概念的区别

| 对比维度 | VLESS | VMess | Trojan |
| :--- | :--- | :--- | :--- |
| 内置载荷加密 | 无（依赖外层 TLS / REALITY） | 有（AEAD 加密，套 TLS 会双重加密） | 无（强制依赖外层 TLS） |
| 身份鉴权字段 | 16 字节 UUID | 16 字节 UUID + 动态 ID/时间校验 | 自定义明文密码的 SHA224 哈希 |
| 系统时间敏感度 | 无强制时间窗要求 | 要求客户端与服务端时间误差在 90 秒内 | 无时间误差要求 |
| 前沿伪装特性 | 原生支持 Vision 流控与 REALITY | 常规 WS/gRPC/TCP 传输 | 专注标准 TLS 回落伪装 |

## 常见认知误区

- **误区一：VLESS 本身不加密，所以用 VLESS 传输数据是明文裸奔的**
  虽然 VLESS 协议规范自身不负责对称加密，但在实际生产部署中，它几乎总是与 TLS 或 REALITY 绑定使用（早期仅在内网专线测试时才会使用无加密模式）。外层的 TLS 1.3 加密强度已经完全等同于网上银行与主流 HTTPS 网站。
- **误区二：VLESS + REALITY 可以把节点流量伪装成国内网站从而免流量**
  REALITY 的 `dest`（伪装目标站点）的作用是在握手阶段“借用”真实海外大站的 TLS 证书和指纹来应付中间探测器的主动回连，**你的实际流量依然是发往你自己的境外 VPS**，既不能免除手机卡流量，也不能把海外服务器伪装成国内免流服务器。
- **误区三：开启 CDN 后使用 VLESS + REALITY 效果更好**
  REALITY 协议需要服务端直接与客户端完成特定的 X25519 密钥交换，**绝对不支持**经过 Cloudflare 等 HTTP/TLS 代理型 CDN 中转；若必须走 CDN，应选用 `VLESS + WebSocket/gRPC + TLS`。此外，使用 REALITY 时客户端与服务端的 `shortId`、目标伪装域名（`serverName`）以及指纹参数必须严格匹配，否则握手阶段就会被直接静默丢弃。
