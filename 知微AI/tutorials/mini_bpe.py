"""在六条独立文本中学习合并顺序。平局时取从上到下首次出现的组合。"""
from collections import Counter

CORPUS = ["小猫怎么叫", "小猫怎么睡", "小猫吃什么", "小狗怎么叫", "喵", "汪"]
SAMPLES = ["小猫怎么叫", "小狗怎么睡", "小猫小猫", "怎么叫喵"]


def merge(tokens, pair):
    out = []
    i = 0
    while i < len(tokens):
        if tuple(tokens[i:i+2]) == pair:
            out.append("".join(pair))
            i += 2
        else:
            out.append(tokens[i])
            i += 1
    return out


def trace(rounds=2, sample=0):
    rows = [list(text) for text in CORPUS]
    tokens = list(SAMPLES[sample])
    history = []
    for _ in range(rounds):
        counts = Counter(pair for row in rows for pair in zip(row, row[1:]))
        if not counts:
            break
        pair, hits = counts.most_common(1)[0]
        rows = [merge(row, pair) for row in rows]
        tokens = merge(tokens, pair)
        history.append([*pair, hits])
    return history, tokens


if __name__ == "__main__":
    for n in range(5):
        print(n, trace(n))
    assert trace(2)[1] == ["小猫", "怎么", "叫"]
    assert trace(3, 1)[1] == ["小", "狗", "怎么", "睡"]
    assert merge(list("喵喵喵"), ("喵", "喵")) == ["喵喵", "喵"]
    print("PASS mini_bpe")
