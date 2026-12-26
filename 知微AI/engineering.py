"""四个阶段的离线 Python 练习。运行 python -X utf8 engineering.py，或单独复制任一段。"""

# 阶段 03 · 批量点积和均方误差
def batch(x, weights, bias):
    if any(len(row) != len(weights) for row in x):
        raise ValueError("样本特征数与权重维度不一致")
    return [sum(a * b for a, b in zip(row, weights)) + bias for row in x]


data = [[2, 3], [1, 4], [3, 2]]
truth = [10.5, 7, 14]
pred = batch(data, [4, 0.5], 1)
mse = sum((y - t) ** 2 for y, t in zip(pred, truth)) / len(data)
print("预测与损失", pred, mse)
assert pred == truth and mse == 0

# 用列表模拟 (2, 1) 减 (2,) 的 NumPy 广播。Python 列表本身不能直接相减。
column = [[10], [7]]
labels = [9, 6]
cross = [[row[0] - t for t in labels] for row in column]
paired = [row[0] - t for row, t in zip(column, labels)]
print("广播后的四次比较", cross, "逐篇配对", paired)
assert cross == [[1, 4], [-2, 1]]
assert paired == [1, 1]
assert sum(e * e for row in cross for e in row) / 4 == 5.5
assert sum(e * e for e in paired) / 2 == 1


# 阶段 09 · 为历史消息预留完整的轮次
def plan_request(window, history, first_ms=400, gap_ms=120):
    available = window - 224 - 300 - 200
    if available < 0:
        return None
    keep = min(history, available // 160)
    return keep, [first_ms + i * gap_ms for i in range(6)]


print("可保留轮数与到达时刻", plan_request(1024, 4))
assert plan_request(1024, 4) == (1, [400, 520, 640, 760, 880, 1000])
assert plan_request(640, 0) is None


# 阶段 11 · 只读工具模拟。None 表示超时，0 表示有效查询结果
def lookup(course, replies, budget):
    if course not in ("A", "B"):
        return "参数错误", 0
    count = 0
    for response in replies[:budget]:
        count += 1
        if response is not None:
            return response, count
    return "未知", count


print("余位和调用次数", lookup("A", [None, 2], 2))
print("重试后已满", lookup("A", [None, 0], 2))
print("两次超时", lookup("A", [None, None], 2))
assert lookup("A", [None, None], 2) == ("未知", 2)
assert lookup("A", [None, 0], 2) == (0, 2)
assert lookup("A", [None, 2], 1) == ("未知", 1)
assert lookup("X", [3], 1) == ("参数错误", 0)


# 阶段 12 · 等待时间与尾部延迟
from math import ceil


def queue(slots, interval, cache=False):
    free = [0] * slots
    latency = []
    for i in range(6):
        arrival = i * interval
        # 第 2、5 条命中缓存，只花 20 毫秒，不占工作槽。
        if cache and i in (1, 4):
            latency.append(20)
            continue
        slot = free.index(min(free))
        free[slot] = max(arrival, free[slot]) + 200
        latency.append(free[slot] - arrival)
    p95 = sorted(latency)[ceil(0.95 * len(latency)) - 1]
    return latency, p95


print("两槽延迟与 P95", queue(2, 50))
assert queue(1, 0)[1] == 1200
assert queue(2, 0)[1] == 600
assert queue(2, 50)[1] == 400
print("两槽开启缓存", queue(2, 50, cache=True))
assert queue(2, 50, cache=True) == ([200, 20, 200, 250, 20, 250], 250)
