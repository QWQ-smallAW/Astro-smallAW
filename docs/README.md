# 文档索引

本目录是 `term.log` 的项目文档。所有长期有效的信息都放在受版本控制的文件里；
`.workbuddy/memory/` 只是本机历史，不随仓库分发。

## 新 agent 阅读顺序

1. [`../AGENTS.md`](../AGENTS.md)：约束、命令、工作流、必须保持的不变量。
2. [`ARCHITECTURE.md`](ARCHITECTURE.md)：路由、内容集合、布局、组件、数据流。
3. 按任务：
   - 写文章/便签 → [`CONTENT.md`](CONTENT.md)
   - 构建/部署/排障 → [`OPERATIONS.md`](OPERATIONS.md)
   - 面向站长的操作 → [`USAGE.md`](USAGE.md)
4. [`PROJECT-MEMORY.md`](PROJECT-MEMORY.md)：长期决策、历史坑、当前状态、待办。

## 文档表

| 文档 | 面向 | 内容 |
|---|---|---|
| [`../AGENTS.md`](../AGENTS.md) | 编码 agent | 唯一入口：硬约束、工作流、不变量、完成定义 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | 开发者 / agent | 技术架构、路由表、内容模型、组件职责、扩展方式 |
| [`CONTENT.md`](CONTENT.md) | 写作者 / agent | 文章与月便签格式、frontmatter、图片、标签、草稿、常见错误 |
| [`OPERATIONS.md`](OPERATIONS.md) | 开发者 / 运维 | 构建、环境变量、部署、安全头、排障 |
| [`USAGE.md`](USAGE.md) | 站长 / 使用者 | 配置作者信息、写作、评论、搜索、外观、上线检查 |
| [`PROJECT-MEMORY.md`](PROJECT-MEMORY.md) | 所有人 | 项目快照、决策记录、历史教训、待办 |

## 维护规则

- 代码行为、路由、schema、构建/部署方式变化时，同步更新对应文档；不要只留代码。
- `AGENTS.md` 是 agent 入口，保持短而硬；细节放到 `docs/`。
- `PROJECT-MEMORY.md` 只记录长期有效的事实和决策，不写日常流水；
  日常流水可以留在本机 `.workbuddy/memory/`。
- 新增文档时更新本索引，并检查相对链接。
- 文档中的“当前状态”带日期；看到过期日期时先核对仓库，再更新。
