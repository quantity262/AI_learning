"""单通道滑动窗口。按神经网络的常见写法，不翻转卷积核。"""


def feature_map(horizontal=False, reverse=False, stride=1, pad=0):
    side = 5 + 2 * pad
    image = [[0] * side for _ in range(side)]
    for y in range(5):
        for x in range(5):
            bright = (y if horizontal else x) >= 2
            image[y + pad][x + pad] = int(not bright if reverse else bright)

    kernel = [[-1, 0, 1]] * 3
    output = []
    for top in range(0, side - 2, stride):
        row = []
        for left in range(0, side - 2, stride):
            value = sum(image[top+i][left+j] * kernel[i][j]
                        for i in range(3) for j in range(3))
            row.append(value)
        output.append(row)
    return output


if __name__ == "__main__":
    for row in feature_map():
        print(row)
    assert feature_map() == [[3, 3, 0]] * 3
    assert feature_map(horizontal=True) == [[0, 0, 0]] * 3
    assert feature_map(reverse=True, stride=2) == [[-3, 0]] * 2
    assert feature_map(pad=1)[0][-1] == -2
    print("PASS convolution")
