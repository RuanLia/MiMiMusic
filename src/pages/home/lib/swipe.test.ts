import { swipeDirection } from './swipe';

it('上滑下一首，下滑上一首，阈值随屏高变化', () => {
    expect(swipeDirection(-130, 0, 800)).toBe(1);
    expect(swipeDirection(130, 0, 800)).toBe(-1);
    expect(swipeDirection(130, 0, 1000)).toBe(0);
});

it('快速短滑可提交，反向收手和零位移回弹', () => {
    expect(swipeDirection(-30, -600, 800)).toBe(1);
    expect(swipeDirection(30, 600, 800)).toBe(-1);
    expect(swipeDirection(30, -600, 800)).toBe(0);
    expect(swipeDirection(0, 600, 800)).toBe(0);
});
