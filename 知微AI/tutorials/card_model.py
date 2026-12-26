"""从一次更新到换色测试。Python 3 标准库，概率用逻辑函数，损失用自然对数。"""
from math import exp, log1p, isclose


def probability(weights, animal, color):
    """animal 是猫 +1 或狗 -1，color 是已经乘过倍数的贴纸特征。"""
    w, v = weights
    z = w * animal + v * color
    return 1 / (1 + exp(-z))


def loss(weights, animal, color):
    # 喵为 1，汪为 0。写成带符号的分数，避免对接近 0 的概率直接取对数。
    w, v = weights
    margin = animal * (w * animal + v * color)
    return log1p(exp(-margin))


def gradient(weights, animal, color):
    target = int(animal == 1)
    error = probability(weights, animal, color) - target
    return error * animal, error * color


def one_step(rate=0.4, scale=2):
    """实验一。从全零权重开始，用一张蓝贴纸猫卡更新，并用差分核对梯度。"""
    before = (0.0, 0.0)
    g = gradient(before, 1, scale)
    after = tuple(-rate * value for value in g)
    eps = 0.0001
    checks = []
    for dw, dv in [(eps, 0), (0, eps)]:
        high = loss((dw, dv), 1, scale)
        low = loss((-dw, -dv), 1, scale)
        checks.append((high - low) / (2 * eps))
    return g, checks, after, probability(after, 1, scale), loss(after, 1, scale)


def training_pairs(scale, swapped):
    """四对卡，每对一猫一狗。前 swapped 对把蓝橙贴纸对调。"""
    return [(x, x * scale * (-1 if i < swapped else 1))
            for i in range(4) for x in (1, -1)]


def train(rate=0.4, scale=2, swapped=0, steps=8):
    """实验二。每轮先在同一组权重上求八个梯度，再取平均并更新一次。"""
    cards = training_pairs(scale, swapped)
    weights = (0.0, 0.0)
    history = []
    for n in range(steps + 1):
        avg = sum(loss(weights, *card) for card in cards) / len(cards)
        history.append((*weights, avg))
        if n == steps:
            break
        gradients = [gradient(weights, *card) for card in cards]
        weights = tuple(w - rate * sum(g) / len(cards)
                        for w, g in zip(weights, zip(*gradients)))
    return history


def audit(rate=0.4, scale=2, swapped=0, steps=8, changed=5):
    """实验三。冻结权重，在十对卡中设定换色对数。返回两组答对数、翻转数与总答对数。"""
    w, v, _ = train(rate, scale, swapped, steps)[-1]
    def predict(x, sign):
        return probability((w, v), x, sign * x * scale) >= 0.5

    original = reverse = flips = 0
    for x in (1, -1):
        a, b = predict(x, 1), predict(x, -1)
        original += int(a == (x == 1))
        reverse += int(b == (x == 1))
        flips += int(a != b)
    correct = (10 - changed) * original + changed * reverse
    return original, reverse, flips, correct


if __name__ == "__main__":
    g, checks, weights, p, value = one_step()
    print("梯度与差分", g, checks, "新权重", weights, "喵的概率", p)
    assert all(isclose(a, b, abs_tol=1e-8) for a, b in zip(g, checks))
    assert weights == (0.2, 0.4) and isclose(p, 1 / (1 + exp(-1)))
    for r in (0, 1, 2):
        print("训练换色对数", r)
        for i, row in enumerate(train(swapped=r)):
            print(i, *(round(v, 5) for v in row))
        print("原配色、换色、翻转、答对总数", audit(swapped=r))
    assert audit() == (2, 0, 2, 10)
    assert audit(swapped=2) == (2, 2, 0, 20)
    assert audit(scale=0) == (2, 2, 0, 20)
    print("PASS card_model")
