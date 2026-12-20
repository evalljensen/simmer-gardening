// Working trait estimates for the garden, separate from sightings and measured quantities.
// Group by plant ID so repeated plantings don't change a trait or inflate whole-garden totals.
function index(rows) {
  const result = {};
  for (const [value, ids] of rows) {
    for (const id of ids.split(' ')) {
      if (Object.hasOwn(result, id)) throw Error('Duplicate trait for ' + id);
      result[id] = value;
    }
  }
  return result;
}

const springCrocuses =
  'crocus-blue-pearl crocus-jeanne-d-arc crocus-barr-s-purple crocus-blue-marlin crocus-tricolor crocus-prins-claus crocus-firefly crocus-mixed';
const springBulbs =
  'striped-squill muscari-plumosum ipheion-jessie ipheion-alberto-castillo narcissus-pueblo narcissus-thalia white-camassia';

// Texture is the visual scale of the leaf or spray. These broad windows describe
// typical visible foliage in a Seattle garden, not observed emergence or dormancy.
const foliage = index([
  [['Fine', 1, 12], 'rosemary juniper blue-spruce privacy-conifer moss thyme'],
  [['Leafy', 1, 12], 'sweet-box evergreen-huckleberry pieris camellia daphne-odora'],
  [['Bold', 1, 12], 'rhododendron bergenia'],
  [['Divided', 1, 12], 'sword-fern'],
  [['Fine', 4, 10], 'dappled-willow asparagus iris'],
  [['Fine', 2, 5], springCrocuses],
  [['Fine', 2, 6], springBulbs],
  [['Fine', 10, 4], 'saffron-crocus'],
  [['Fine', 3, 7], 'garlic edible-flowering-onions'],
  [['Fine', 3, 11], 'ceanothus moss-phlox'],
  [
    ['Leafy', 4, 10],
    'apple pear sweet-cherry sour-cherry plum blueberry dogwood doublefile-viburnum azalea currant hardy-fuchsias raspberry blackberry',
  ],
  [
    ['Leafy', 3, 10],
    'mint strawberry english-shrub-roses wild-rose sage english-daisy viola geranium',
  ],
  [['Leafy', 6, 9], 'basil trailing-fuchsia'],
  [['Leafy', 4, 7], 'peas'],
  [['Divided', 4, 10], 'japanese-maple peonies tree-peonies japanese-anemones'],
  [['Divided', 5, 10], 'tomatoes dahlias'],
  [['Bold', 5, 10], 'grape kiwi hostas hydrangea'],
  [['Bold', 4, 10], 'acanthus artichokes brunnera salvia'],
  [['Bold', 6, 9], 'climbing-beans cucumbers'],
]);

const scents = index([
  ['Strong blossom', 'sweet-box daphne-odora'],
  [
    'Light blossom',
    'apple ipheion-jessie ipheion-alberto-castillo narcissus-pueblo narcissus-thalia',
  ],
  ['Aromatic leaves', 'rosemary thyme sage mint basil'],
  [
    'Varies by cultivar',
    'english-shrub-roses wild-rose peonies tree-peonies azalea rhododendron camellia hostas iris',
  ],
]);

const crops = index([
  ['Orchard fruit', 'apple pear sweet-cherry sour-cherry plum'],
  [
    'Berries & vines',
    'blueberry currant raspberry blackberry strawberry grape kiwi evergreen-huckleberry',
  ],
  ['Herbs', 'rosemary mint thyme sage basil'],
  [
    'Vegetables',
    'artichokes garlic peas climbing-beans cucumbers tomatoes asparagus edible-flowering-onions',
  ],
  ['Spice', 'saffron-crocus'],
]);

// Only named forage candidates with a flowering window contribute. Avoid
// treating doubles, sterile flower heads or wind-pollinated crops as reliable forage.
const forage = index([
  ['Nectar & pollen', springCrocuses],
  [
    'Nectar & pollen',
    'apple pear sweet-cherry sour-cherry plum blueberry raspberry blackberry strawberry rosemary mint thyme sage basil sweet-box pieris evergreen-huckleberry ceanothus currant striped-squill white-camassia ipheion-jessie ipheion-alberto-castillo english-daisy edible-flowering-onions japanese-anemones cucumbers geranium bergenia brunnera salvia daphne-odora',
  ],
  ['Pollen', 'kiwi tomatoes wild-rose'],
  ['Nectar', 'hostas rhododendron azalea hardy-fuchsias trailing-fuchsia moss-phlox'],
  [
    'Depends on flower form',
    'english-shrub-roses hydrangea camellia peonies tree-peonies dahlias doublefile-viburnum',
  ],
]);

export const habitat = index([
  [
    'Woody cover',
    'rhododendron camellia sweet-box evergreen-huckleberry juniper blue-spruce privacy-conifer pieris',
  ],
  ['Ground shelter', 'moss sword-fern bergenia'],
  ['Potential nesting stems', 'raspberry blackberry wild-rose english-shrub-roses'],
]);

export function traits(p) {
  const leaf = foliage[p.id];
  return {
    texture: leaf?.[0],
    // A known evergreen has persistent texture, including outside the main growth period.
    inLeaf: (m) => {
      if (!leaf) return false;
      const [, start, end] = leaf;
      return (
        p.foliage_type === 'evergreen' ||
        (start <= end ? m >= start && m <= end : m >= start || m <= end)
      );
    },
    scent: scents[p.id],
    crop: crops[p.id],
    forage: forage[p.id],
    habitat: habitat[p.id],
  };
}
