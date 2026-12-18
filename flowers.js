export const lawnPalette = {
  'ipheion-jessie': ['Blue', '#527bc0'],
  'narcissus-pueblo': ['White / cream', '#eee9d8'],
  'crocus-blue-pearl': ['Pale blue', '#a8b9e0'],
  'crocus-jeanne-d-arc': ['White', '#fffdf5'],
  'crocus-barr-s-purple': ['Purple', '#9270b5'],
  'crocus-blue-marlin': ['Blue / violet', '#7796c9'],
  'crocus-tricolor': ['Violet / white / yellow', '#9b83bb'],
  'crocus-prins-claus': ['White / purple', '#d9cce8'],
  'crocus-firefly': ['Lilac / yellow', '#b8a3ce'],
  'striped-squill': ['White / blue', '#b4c6e5'],
  'muscari-plumosum': ['Purple', '#9874ac'],
  'english-daisy': ['White / pink', '#e8cbd2'],
};
export function lawnFlowerIcon(e) {
  const id = e.plant_id,
    c = lawnPalette[id]?.[1] || '#aaa';
  const shape = id.startsWith('narcissus')
    ? '<g fill="' +
      c +
      '" stroke="#a8a39a" stroke-width=".6">' +
      [0, 60, 120, 180, 240, 300]
        .map((a) => '<ellipse cx="12" cy="6" rx="3" ry="5" transform="rotate(' + a + ' 12 12)"/>')
        .join('') +
      '<circle cx="12" cy="12" r="3" fill="#e6c66b"/></g>'
    : id.startsWith('crocus')
      ? '<path d="M12 20C2 15 2 6 5 3Q10 3 12 10Q14 3 19 3C22 6 22 15 12 20Z" fill="' +
        c +
        '" stroke="#999" stroke-width=".6"/><path d="M12 20V9" stroke="#e3b650"/>'
      : id.includes('muscari')
        ? '<g fill="' +
          c +
          '">' +
          [5, 9, 13, 17]
            .map((y, i) => '<ellipse cx="12" cy="' + y + '" rx="' + (3 + i) + '" ry="3"/>')
            .join('') +
          '</g>'
        : '<g fill="' +
          c +
          '" stroke="#aaa" stroke-width=".5">' +
          [0, 60, 120, 180, 240, 300]
            .map((a) => '<ellipse cx="12" cy="6" rx="2.5" ry="5" transform="rotate(' + a + ' 12 12)"/>')
            .join('') +
          '<circle cx="12" cy="12" r="2" fill="#e4c56b"/></g>';
  return '<svg class="lawn-flower-icon" viewBox="0 0 24 24" aria-hidden="true">' + shape + '</svg>';
}
export const bulbHeights = {
  'ipheion-jessie': [10, 20],
  'narcissus-pueblo': [20, 35],
  'crocus-blue-pearl': [8, 12],
  'crocus-jeanne-d-arc': [10, 15],
  'crocus-barr-s-purple': [8, 12],
  'crocus-blue-marlin': [8, 12],
  'crocus-tricolor': [8, 12],
  'crocus-prins-claus': [8, 12],
  'crocus-firefly': [8, 12],
  'striped-squill': [10, 20],
  'muscari-plumosum': [25, 45],
  'english-daisy': [5, 15],
};
