"""项目 02　手写逻辑回归。特征是两个二值线索，标签表示是否需要提醒。"""

from math import exp, log1p

DATA = [((0, 0), 0), ((1, 0), 1), ((0, 1), 1), ((1, 1), 1)]


def probability(z):
    """分两种情况计算 sigmoid，避免对很大的正数求指数。"""
    return 1/(1+exp(-z)) if z >= 0 else exp(z)/(1+exp(z))


def score(x, w):
    return x[0]*w[0] + x[1]*w[1] + w[2]


def loss(w, rows):
    total = 0.0
    for x, target in rows:
        z = score(x, w)
        total += max(z, 0) - target*z + log1p(exp(-abs(z)))
    return total / len(rows)


def gradient(w, rows):
    """返回两个特征权重和偏置的平均梯度。每条样本对分数的梯度是 p-y。"""
    # BEGIN TODO
    out = [0.0, 0.0, 0.0]
    for x, y in rows:
        delta = probability(score(x, w)) - y
        for i, feature in enumerate((*x, 1)):
            out[i] += delta * feature
    return [v / len(rows) for v in out]
    # END TODO


def update(w, grad, rate):
    """返回更新后的新列表，不修改输入 w。"""
    # BEGIN TODO
    return [value-rate*g for value, g in zip(w, grad)]
    # END TODO


def check_derivatives():
    w = [.4, -.7, .1]
    g = gradient(w, DATA)
    h = 1e-5
    for j in range(3):
        plus, minus = w[:], w[:]
        plus[j] += h
        minus[j] -= h
        estimate = (loss(plus, DATA) - loss(minus, DATA))/(2*h)
        assert abs(g[j]-estimate) < 1e-6, f"第 {j} 个梯度需要检查"


def main():
    check_derivatives()
    w = [0.0, 0.0, 0.0]
    assert gradient(w, DATA) == [-.25, -.25, -.25]
    assert update(w, [1, 2, -1], .5) == [-.5, -1, .5] and w == [0, 0, 0]
    for epoch in range(201):
        if epoch in (0, 10, 50, 100, 200):
            print(f"第 {epoch} 轮，平均损失 {loss(w, DATA):.5f}")
        if epoch < 200:
            w = update(w, gradient(w, DATA), .5)
    assert all((score(x, w) >= 0) == bool(y) for x, y in DATA)
    print("PASS classifier")


if __name__ == "__main__":
    main()
