// 设计稿：位移超过屏高 16%，或松手速度超过 0.55 px/ms。反向收手不误切。
function swipeDirection(distance: number, velocity: number, height: number) {
    'worklet';
    if (height <= 0 || distance === 0) return 0;
    if (
        Math.abs(distance) < height * 0.16 &&
        Math.sign(distance) * velocity < 550
    )
        return 0;
    return distance < 0 ? 1 : -1;
}

export { swipeDirection };
