"""用一对坐标复算旋转后的点积。角度输入采用度，计算前转成弧度。"""
from math import cos, sin, radians, isclose

KEYS = [(1, 0), (0, 1), (2, 0)]


def rotate(vector, degrees):
    x, y = vector
    a = radians(degrees)
    return x*cos(a) - y*sin(a), x*sin(a) + y*cos(a)


def score(m, n, step=30, key=0):
    q = rotate((1, 0), m * step)
    k = rotate(KEYS[key], n * step)
    return sum(a*b for a, b in zip(q, k))


if __name__ == "__main__":
    for m, n in [(3, 1), (4, 2), (4, 1)]:
        print(m, n, round(score(m, n), 6))
    assert isclose(score(3, 1), 0.5)
    assert isclose(score(4, 2), score(3, 1))
    assert isclose(score(4, 1), 0, abs_tol=1e-12)
    assert isclose(score(3, 1, key=2), 1)
    print("PASS rope")
