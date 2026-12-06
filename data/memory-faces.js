/* Picture library for "Pair Up" (memory). Art lives in images/memory/ (256px webp, transparent background).
   To add a face: drop a square webp in images/memory/ and add one line below, then add it to the FILES list in sw.js.
   id    = short unique name (cards match on this)
   theme = 'dogs' | 'birds' | 'family' (used by the deck picker)
   alt   = what a screen reader says */
window.BS_MEMORY_THEMES = [
  { id: 'mix',    name: 'Mix it up', hint: 'A bit of everything' },
  { id: 'dogs',   name: 'Dogs',      hint: 'The family pups' },
  { id: 'birds',  name: 'Birds',     hint: 'Backyard birds' },
  { id: 'family', name: 'Family',    hint: 'Favorite things' }
];
window.BS_MEMORY_FACES = [
  // Dogs
  { id: 'walnut',      theme: 'dogs',   src: 'images/memory/walnut.webp',      alt: 'Walnut the red heeler' },
  { id: 'clark',       theme: 'dogs',   src: 'images/memory/clark.webp',       alt: 'Clark the golden retriever' },
  { id: 'eeyore',      theme: 'dogs',   src: 'images/memory/eeyore.webp',      alt: 'Eeyore the boxer-bullmastiff' },
  { id: 'raven',       theme: 'dogs',   src: 'images/memory/raven.webp',       alt: 'Raven the black lab mix' },
  { id: 'abby',        theme: 'dogs',   src: 'images/memory/abby.webp',        alt: 'Abby the Great Dane' },
  { id: 'norman',      theme: 'dogs',   src: 'images/memory/norman.webp',      alt: 'Norman the Great Pyrenees' },
  // Backyard birds
  { id: 'cardinal',    theme: 'birds',  src: 'images/memory/cardinal.webp',    alt: 'Cardinal' },
  { id: 'chickadee',   theme: 'birds',  src: 'images/memory/chickadee.webp',   alt: 'Chickadee' },
  { id: 'bluejay',     theme: 'birds',  src: 'images/memory/bluejay.webp',     alt: 'Blue jay' },
  { id: 'robin',       theme: 'birds',  src: 'images/memory/robin.webp',       alt: 'Robin' },
  { id: 'goldfinch',   theme: 'birds',  src: 'images/memory/goldfinch.webp',   alt: 'Goldfinch' },
  { id: 'bluebird',    theme: 'birds',  src: 'images/memory/bluebird.webp',    alt: 'Eastern bluebird' },
  { id: 'hummingbird', theme: 'birds',  src: 'images/memory/hummingbird.webp', alt: 'Hummingbird' },
  // Family things
  { id: 'starlife',    theme: 'family', src: 'images/memory/starlife.webp',    alt: 'EMT Star of Life' },
  { id: 'book',        theme: 'family', src: 'images/memory/book.webp',        alt: 'Open book' },
  { id: 'tree',        theme: 'family', src: 'images/memory/tree.webp',        alt: 'Leafy tree' },
  { id: 'projector',   theme: 'family', src: 'images/memory/projector.webp',   alt: 'Movie projector' },
  { id: 'sourdough',   theme: 'family', src: 'images/memory/sourdough.webp',   alt: 'Loaf of sourdough bread' },
  { id: 'chainsaw',    theme: 'family', src: 'images/memory/chainsaw.webp',    alt: 'Chainsaw' },
  { id: 'skidder',     theme: 'family', src: 'images/memory/skidder.webp',     alt: 'Log skidder' },
  { id: 'butterfly',   theme: 'family', src: 'images/memory/butterfly.webp',   alt: 'Tiger swallowtail butterfly' }
];
