# AI_learning
Record my journey of AI_learning

## 知微 AI · 离线互动学习实验室

从判断一条帖子是否需要帮助，到手算一次注意力分配，跟着小数据、互动图解和 Python 练习学习 AI。

### 开始学习

1. 点击 GitHub 页面上方的 **Code → Download ZIP**，下载并解压仓库。
2. 用浏览器打开根目录的 **开始学习.html**。也可以直接[下载单文件版](https://raw.githubusercontent.com/quantity262/AI_learning/main/开始学习.html)并保存为 HTML 后打开。
3. 从「人工智能入门」开始，或在「课程库」选择「从向量到生成」精讲。

网页无需安装依赖、登录或提供模型密钥。进度保存在当前浏览器，移动文件或更换设备前可在「学习档案」导出备份。

### 课程内容

| 模块 | 内容 |
| --- | --- |
| 8 个入门单元 | 24 节课、8 个实验、40 道测验题和 10 个结课案例 |
| 从向量到生成 | 8 节精讲、8 个互动推导和 16 道计算题 |
| Python 练习 | 16 段示例，只使用标准库 |

注意力实验使用小型手设矩阵，提示词对照采用预写样例。平台离线运行，不调用在线大模型。

### 源码与验证

源码入口是 [知微AI/index.html](知微AI/index.html)。在仓库根目录运行以下命令即可重新构建网页、检查核心计算并运行练习。

```sh
node 知微AI/build.cjs
node 知微AI/verify.cjs
python -X utf8 知微AI/practice.py
python -X utf8 知微AI/deep_practice.py
```

[使用说明](知微AI/README.md) · [优化目标与实施计划](知微AI/优化目标与实施计划.md)
