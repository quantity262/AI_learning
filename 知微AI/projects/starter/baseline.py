"""项目 01　按用户划分样本，比较两种回归基线。仅使用 Python 标准库。"""

from statistics import mean

# 用户、千字数、阅读分钟数。同一用户有多条记录，不能拆到两边。
ROWS = [
    ("A", 1, 4), ("B", 2, 7), ("C", 3, 10), ("D", 4, 13),
    ("A", 2, 7), ("B", 4, 13), ("C", 5, 17), ("D", 6, 18),
]


def split(rows, held_people):
    """按用户划分，返回训练列表与留出列表，保留原顺序。"""
    raise NotImplementedError("TODO 请补全此函数")


def fit(train):
    """仅用训练集拟合 y = w*x + b，返回 w、b；所有 x 相同时回退到均值预测。"""
    raise NotImplementedError("TODO 请补全此函数")


def mae(rows, w, b):
    return mean(abs(w*x + b - y) for _, x, y in rows)


def main():
    train, test = split(ROWS, {"C", "D"})
    assert [row[0] for row in train] == ["A", "B", "A", "B"]
    assert [row[0] for row in test] == ["C", "D", "C", "D"]
    left, right = split(ROWS, {"B"})
    assert len(right) == 2 and all(row[0] != "B" for row in left)
    assert fit([("U", 1, 2), ("V", 1, 4)]) == (0, 3)
    w, b = fit(train)
    assert abs(w-3) < 1e-8 and abs(b-1) < 1e-8
    assert fit([("X", 2, 5), ("Y", 4, 3)]) == (-1, 7)
    avg = mean(y for _, _, y in train)
    print("训练用户 A、B，留出用户 C、D")
    print(f"均值基线 MAE = {mae(test, 0, avg):.3f}")
    print(f"回归基线 MAE = {mae(test, w, b):.3f}")
    assert mae(test, w, b) == .5
    print("PASS baseline")


if __name__ == "__main__":
    main()
