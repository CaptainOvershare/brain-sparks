/* Picture library for the "Picture Slide" puzzle.
   To add a picture: put a square image in images/puzzles/ and add one line below.
   file  = the file name inside images/puzzles/ (jpg, png or webp)
   title = the name shown to the player
   The order here does not matter; the game picks one she hasn't done recently. */
window.BS_PUZZLES = [
  // Family pups (titles are just the names: edit freely)
  { file: 'walnut.webp',           title: 'Walnut' },
  { file: 'clark.webp',            title: 'Clark' },
  { file: 'eeyore.webp',           title: 'Eeyore' },
  { file: 'raven.webp',            title: 'Raven' },
  { file: 'abby.webp',             title: 'Abby' },
  { file: 'norman.webp',           title: 'Norman' },
  // Placeholder pictures drawn with code (tools/make_placeholder_puzzles.py)
  { file: 'sunset-sea.webp',       title: 'Sunset Sail' },
  { file: 'hot-air-balloons.webp', title: 'Hot Air Balloons' },
  { file: 'tulip-field.webp',      title: 'Tulip Field' },
  { file: 'mountain-lake.webp',    title: 'Mountain Lake' },
  { file: 'cmyk-shapes.webp',      title: 'Color Shapes' },
  { file: 'nubble-light.webp',     title: 'Nubble Lighthouse' },
  { file: 'swallowtail.webp',      title: 'Swallowtail' },
  { file: 'patchwork-quilt.webp',  title: 'Patchwork Quilt' },
  { file: 'night-village.webp',    title: 'Night Village' }
];
