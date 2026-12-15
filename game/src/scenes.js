// Scene catalogue for The Twin Night Markets.
// Each panel is drawn in a 604x540 scene space. A difference names the
// exact spot a player must click (x, y, radius) and what changed, so the
// renderer, the hit test, hints and the found-list all agree.

export const PANEL_W = 604;
export const PANEL_H = 540;

export const SCENES = [
  {
    id: 'harbor',
    name: 'Harbor Festival',
    subtitle: 'Lantern boats on the evening tide',
    diffs: [
      { x: 512, y: 74, r: 42, label: 'The moon shrank' },
      { x: 118, y: 158, r: 34, label: 'A lantern turned teal' },
      { x: 452, y: 442, r: 38, label: 'The dock cat vanished' },
      { x: 262, y: 292, r: 42, label: 'TEA became PIE' },
      { x: 148, y: 386, r: 44, label: 'The sail lost its stripe' },
      { x: 372, y: 214, r: 32, label: 'A window went dark' },
      { x: 74, y: 66, r: 34, label: 'A gull arrived' },
      { x: 548, y: 486, r: 36, label: 'The fish crate changed colour' },
    ],
  },
  {
    id: 'market',
    name: 'Night Market Lane',
    subtitle: 'Steam, silk and paper umbrellas',
    diffs: [
      { x: 96, y: 224, r: 42, label: 'The awning stripes flipped' },
      { x: 486, y: 132, r: 36, label: 'A round lantern became a star' },
      { x: 318, y: 452, r: 38, label: 'The market cat moved in' },
      { x: 196, y: 318, r: 46, label: 'NOODLES became DUMPLINGS' },
      { x: 539, y: 352, r: 34, label: 'A spice jar turned blue' },
      { x: 540, y: 238, r: 32, label: 'A window lit up' },
      { x: 271, y: 110, r: 36, label: 'A pennant flag is missing' },
      { x: 84, y: 470, r: 38, label: 'The umbrella lost a panel' },
    ],
  },
  {
    id: 'garden',
    name: 'Moon Garden',
    subtitle: 'Fireflies over the koi pond',
    diffs: [
      { x: 96, y: 80, r: 40, label: 'The moon grew a ring' },
      { x: 470, y: 170, r: 38, label: 'The owl left its branch' },
      { x: 302, y: 250, r: 42, label: 'The gate sign changed' },
      { x: 150, y: 420, r: 40, label: 'A red flower disappeared' },
      { x: 420, y: 452, r: 42, label: 'A koi changed direction' },
      { x: 540, y: 360, r: 34, label: 'The stone lantern went out' },
      { x: 210, y: 150, r: 36, label: 'An apple fell from the tree' },
      { x: 356, y: 382, r: 36, label: 'The bench cushion changed colour' },
    ],
  },
];
