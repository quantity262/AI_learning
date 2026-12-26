"""知微 AI 配套练习。直接运行本文件，或单独复制一个单元到 Python 3。"""

# 单元 01 · 调整 threshold，观察精确率和召回率
def classify(threshold):
    scores = [90, 82, 73, 64, 56, 43, 32, 15]
    truth = [1, 1, 0, 1, 0, 1, 0, 0]
    alerts = [s >= threshold for s in scores]
    hits = sum(on and y for on, y in zip(alerts, truth))
    precision = hits / sum(alerts) if any(alerts) else None
    recall = hits / sum(truth)
    return precision, recall


print("01 精确率和召回率", classify(50), classify(75))
assert classify(75) == (1.0, 0.5)


# 单元 02 · 把学习率改成 0.45，比较损失
def descent(rate, steps):
    w = 1.0
    for _ in range(steps):
        gradient = 5 * (w - 3)
        w -= rate * gradient
    return w, 2.5 * (w - 3) ** 2


print("02 权重和损失", descent(0.1, 3))
assert descent(0.2, 1) == (3.0, 0.0)


# 单元 03 · 用一维小数据观察孤立噪声
def predict(x, k):
    # 每项分别是位置和标签
    points = [(1, 0), (2, 0), (3, 1), (4, 0), (7, 1)]
    ordered = sorted(points, key=lambda item: abs(item[0] - x))
    votes = sum(label for _, label in ordered[:k])
    return int(votes > k / 2)


print("03 近邻投票", predict(3.1, 1), predict(3.1, 3))
assert predict(3.1, 3) == 0


# 单元 04 · 改变系数 a，查看四个输出
def xor(x1, x2, a):
    s = x1 + x2
    h1, h2 = max(0, s), max(0, s - 1)
    return h1 + a * h2


values = [xor(i, j, -2) for i in (0, 1) for j in (0, 1)]
print("04 异或", values)
assert values == [0, 1, 1, 0]

# 沿用输入 11 的平方损失。先看原始输出，再用阈值分类。
a = -1
for step in (1, 2):
    a -= 0.25 * 2 * (2 + a)
    y = xor(1, 1, a)
    print("更新次数、输出、损失、预测类别", step, y, y ** 2, int(y >= 0.5))
    assert int(y >= 0.5) == (1 if step == 1 else 0)


# 单元 05 · 对数计数经过温度缩放后再归一化
def distribution(temperature):
    # exp(log(c) / T) 等于 c 的 1/T 次方
    weights = [c ** (1 / temperature) for c in [6, 3, 1]]
    return [w / sum(weights) for w in weights]


print("05 下一个词的概率", distribution(0.5))
assert distribution(1) == [0.6, 0.3, 0.1]


# 单元 06 · 单头注意力，试着开关因果掩码
import math


def attend(index, causal=True, query=None):
    keys = [(1, 0), (0, 1), (1, 2)]
    q = keys[index] if query is None else query
    weights = []
    for j, k in enumerate(keys):
        dot = q[0] * k[0] + q[1] * k[1]
        blocked = causal and j > index
        weights.append(0 if blocked else math.exp(dot / math.sqrt(2)))
    probs = [w / sum(weights) for w in weights]
    output = sum(p * v for p, v in zip(probs, [2, 4, 8]))
    return probs, output


print("06 注意力权重和输出", attend(1))
print("只改变查询向量", attend(1, query=(1, 0)))
assert attend(1)[0][2] == 0
assert round(attend(1)[1], 4) == 3.3395
assert round(attend(1, query=(1, 0))[1], 2) == 2.66
assert round(attend(1, causal=False)[1], 4) == 6.0238


# 单元 07 · 比较模型给目标词的不同概率
from math import log


def token_loss(p):
    return -log(p)


print("07 目标词损失", token_loss(0.1), token_loss(0.5))
assert token_loss(0.5) < token_loss(0.1)


# 单元 08 · 尝试把“答疑地点”改为“在哪里提问”
def grams(text):
    return {text[i:i+2] for i in range(len(text) - 1)}


def similarity(query, document):
    a, b = grams(query), grams(document)
    if not a or not b:
        return 0
    return len(a & b) / (len(a) * len(b)) ** 0.5


docs = ["答疑地点在教学楼二楼。", "课程作业每人可以提交两次。"]
print("08 双字检索", [similarity("答疑地点", d) for d in docs])
print("换个问法", [similarity("在哪里提问", d) for d in docs])
assert round(similarity("答疑地点", docs[0]), 3) == 0.548
assert similarity("在哪里提问", docs[0]) == 0
