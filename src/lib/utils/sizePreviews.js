// Tile colors for the little boards in the settings menu, one for each key of
// DIFFICULTY_LEVELS, row by row. Straight from Figma.
const colors = (text) => text.trim().split(/\s+/).map((hex) => `#${hex}`);

export const SIZE_PREVIEWS = {
  easy: colors(`
    467486 10275e 808294 fb8277
    bd8583 f2ffac 058ea7 80888f
    819385 bba78e f6c092 495d72
    0b5b83 b9c998 808d8a bf6379
    438b9b 00c2cc 40a2b0 ff435d
  `),
  normal: colors(`
    387d92 00c2cc f5d098 10275e f8a184
    3d526e 3693a4 c5d49c 668fa0 cc5c73
    c89888 ca7a7e 33a9b6 ff435d 3b6880
    68868e 98a98d c7b692 087595 6a7d7d
    997689 678b97 698286 0c4e7a f2ffac
    fc7271 989c8c 988f8b 99828a 049bb0
  `),
  medium: colors(`
    997689 378699 668fa0 988a8b f5d99c 3d526e
    3b637c fa8e7d 98948b 39758a c98c84 6a7d7d
    678c99 03a3b6 98a98d f2ffac f7b48c 6a8184
    33a9b6 0684a0 3597a7 0a658a 69858b cb747b
    c6bc94 fc696d 00c2cc 0d4674 cc5c73 99808a
    c8a48c 688892 c5d49c ff435d 989e8c 10275e
  `),
  hard: colors(`
    087595 a89e8d f2ffac 808294 2c9dac 808b8d 364b6b
    578a97 58838f ff435d 56919f 10275e 0b5b83 5a7680
    d45870 326c85 058ea7 a7ab8f a7b792 aa6d82 cec597
    a8928a 5598a7 819385 00c2cc cfaf8f f8a184 03a8ba
    d2847f 597d88 808592 2e8c9f f6c092 d09a87 345b78
    2badb9 0d4170 f4e09f 819088 a98687 a97a85 808d8a
    307c92 80888f 5b6f78 fb8277 d36e77 fd626a ccdb9f
  `),
};
