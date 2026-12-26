"""只用标准库，比较决策树根节点的七条分界线。"""
from math import isclose

LABELS = [0, 0, 0, 1, 0, 1, 1, 1]


def gini(group):
    p = sum(group) / len(group)
    return 2 * p * (1 - p)


def gains(min_leaf=1):
    result = []
    for i in range(1, len(LABELS)):
        left, right = LABELS[:i], LABELS[i:]
        if min(len(left), len(right)) < min_leaf:
            result.append(None)
            continue
        after = (len(left)*gini(left) + len(right)*gini(right)) / len(LABELS)
        result.append(gini(LABELS) - after)
    return result


if __name__ == "__main__":
    scores = gains()
    for i, gain in enumerate(scores):
        print(f"分界线 {i+1.5}，不纯度下降 {gain:.4f}")
    assert isclose(scores[2], 0.3) and isclose(scores[4], 0.3)
    assert gains(4) == [None, None, None, 0.125, None, None, None]
    print("PASS tree")
