# 每站独立域名与发布

将模板复制到该站点的独立 GitHub 仓库，在其本地检出运行开站命令。每站指定一个注册域名和独立 Worker。开站命令会拒绝公司的 `zebrabros.com`、其子域及模板 Worker `webfactory`。

在该站的 `.webfactory/site.json` 写入站点配置。`hostname` 可省略，默认使用域名根部。`records` 可选，用来预置本站需要的 DNS 记录，格式见 [域名自动化](domain-automation.md)。

```json
{
  "domain": "example.com",
  "worker": "example-store",
  "hostname": "www.example.com"
}
```

本机会话使用 `GODADDY_PAT` 读取目标域名和旧 DNS，并在切换时进行域管理。使用 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_DNS_TOKEN` 查目标账户、管理区域及 DNS，并核对 Worker 名称是否占用。应用实际步骤时，Cloudflare 凭证需要相应的区域、DNS 写入权限和 Worker 元数据读取权限。GitHub 发布凭证仍由该仓库的 `production` 环境管理。

```sh
npm run site:onboard -- plan .webfactory/site.json
npm run site:onboard -- apply .webfactory/site.json --confirm <planId>
```

每次 `apply` 重新生成计划，仅执行与批准的 `planId` 对应的一步。成功后再运行 `plan` 查看下一步。需要确认的线上操作遵循仓库的 [AGENTS.md](../AGENTS.md)。

| 计划动作 | 流程 |
| --- | --- |
| `register-domain` | 返回 GoDaddy 可用性和首年及续费参考价。选择域名、确认价格和注册条款后，在 GoDaddy 完成购买，再重新生成计划。已在账户中登记的域名直接进入准备步骤。 |
| `create-zone` | 在指定 Cloudflare 账户创建待激活区域。 |
| `stage-dns` | 把旧区中的 A、AAAA、CNAME、MX、TXT 和所需新记录预置到 Cloudflare。脚本会显示冲突或需人工复核的类型。切换前另行核对注册商转发及其他控制台设置。 |
| `delegate` | 核对目标区记录和公开委派、检查旧 DS 后，保存旧记录及名称服务器的本地备份，再请求 GoDaddy 切换名称服务器。等待注册商处理及 Cloudflare 激活。 |
| `configure-worker` | 生成本站的 Wrangler Worker 名称和 `custom_domain` 路由。若目标主机名仍有业务或停放记录，计划会显示冲突，供确认后处理。 |
| `publish` | 配置该站仓库的 `production` 后推送到 `main`。CI 部署 Worker 并绑定域名，校验 `workers.dev` 和该域名的 `/version.json`。 |

## 公司邮箱

新站统一使用公司现有的 `@zebrabros.com` 邮箱。网站联系信息和表单收件人使用公司指定的现有邮箱地址。新站域名只需配置网站所用的 DNS 记录，Zoho 邮箱和邮件 DNS 记录统一由公司域名提供。

`gelblasterparts.com` 已完成域名注册。恢复开站时，先核对现有的根域和 `www` 记录，再选定网站要绑定的主机名。网站联系方式使用公司邮箱。

[GoDaddy 域名 API](https://developer.godaddy.com/en/docs/references/rest/domains/v3) · [Cloudflare 全量 DNS 接入](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/) · [Workers 自定义域名](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
