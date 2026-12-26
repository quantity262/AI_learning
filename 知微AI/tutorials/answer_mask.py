"""对已经错位对齐的四个目标做筛选。没有有效目标时返回 None。"""
from math import log2

TARGETS = ["怎么", "叫", "喵", "结束"]


def supervise(answer_only=1, length=5, include_end=1, denominator=8, others=(2, 4, 2)):
    # length 含开头的“小猫”。补齐的空位不参与损失。
    keep = []
    losses = []
    for pos, d in enumerate((others[0], others[1], denominator, others[2]), start=1):
        if pos >= length or (answer_only and pos < 3):
            continue
        if pos == 4 and not include_end:
            continue
        keep.append(TARGETS[pos-1])
        losses.append(log2(d))
    return keep, sum(losses)/len(losses) if losses else None


if __name__ == "__main__":
    print(supervise(), supervise(answer_only=0))
    assert supervise() == (["喵", "结束"], 2)
    assert supervise(answer_only=0)[1] == 1.75
    assert supervise(length=4)[1] == 3
    assert supervise(length=3) == ([], None)
    print("PASS answer_mask")
