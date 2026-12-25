// Word data for Word Garden.
//
// SOUNDS: one entry per speech sound. `key` is a word a child knows that has
// that sound; `mark` is the part of the key word to show in bold.
//
// WORDS: `parts` splits the word into sound pieces: [letters, sound id, tricky?].
// `sentence` has the target word in [brackets]. `not` is a word that clearly
// does not fit the gap. `speak` is only needed if a device voice misreads it.

window.SOUNDS = {
  uh: { key: 'about', mark: 'a' },  ie: { key: 'ice', mark: 'i' },
  th: { key: 'this', mark: 'th' },  i:  { key: 'in', mark: 'i' },
  z:  { key: 'zoo', mark: 'z' },    m:  { key: 'mat', mark: 'm' },
  oo: { key: 'moon', mark: 'oo' },  t:  { key: 'top', mark: 't' },
  a:  { key: 'ant', mark: 'a' },    d:  { key: 'dog', mark: 'd' },
  h:  { key: 'hat', mark: 'h' },    w:  { key: 'wet', mark: 'w' },
  o:  { key: 'on', mark: 'o' },     sh: { key: 'shop', mark: 'sh' },
  ee: { key: 'see', mark: 'ee' },   b:  { key: 'bat', mark: 'b' },
  ar: { key: 'car', mark: 'ar' },   n:  { key: 'net', mark: 'n' },
  f:  { key: 'fan', mark: 'f' },    or: { key: 'horse', mark: 'or' },
  v:  { key: 'vest', mark: 'v' },    y:  { key: 'yes', mark: 'y' },
  s:  { key: 'sun', mark: 's' },    e:  { key: 'egg', mark: 'e' },
  ay: { key: 'play', mark: 'ay' },  g:  { key: 'gum', mark: 'g' },
  oa: { key: 'boat', mark: 'oa' }
};

window.WORDS = [
  { w: 'a',    parts: [['a', 'uh', 1]], speak: 'uh', sentence: 'I see [a] dog.', pic: '🐶', not: 'go' },
  { w: 'I',    parts: [['I', 'ie']], sentence: '[I] can run.', pic: '🏃', not: 'the' },
  { w: 'the',  parts: [['th', 'th'], ['e', 'uh', 1]], sentence: 'Look at [the] moon.', pic: '🌙', not: 'we' },
  { w: 'is',   parts: [['i', 'i'], ['s', 'z', 1]], sentence: 'The sun [is] hot.', pic: '☀️', not: 'my' },
  { w: 'my',   parts: [['m', 'm'], ['y', 'ie', 1]], sentence: 'This is [my] hat.', pic: '🎩', not: 'go' },
  { w: 'to',   parts: [['t', 't'], ['o', 'oo', 1]], sentence: 'We go [to] the park.', pic: '🌳', not: 'was' },
  { w: 'as',   parts: [['a', 'a'], ['s', 'z', 1]], sentence: 'He is [as] big as a bear.', pic: '🐻', not: 'my' },
  { w: 'do',   parts: [['d', 'd'], ['o', 'oo', 1]], sentence: 'What can you [do]?', pic: '🤔', not: 'the' },
  { w: 'his',  parts: [['h', 'h'], ['i', 'i'], ['s', 'z', 1]], sentence: 'He lost [his] shoe.', pic: '👟', not: 'we' },
  { w: 'was',  parts: [['w', 'w'], ['a', 'o', 1], ['s', 'z', 1]], sentence: 'It [was] a big fish.', pic: '🐟', not: 'my' },
  { w: 'has',  parts: [['h', 'h'], ['a', 'a'], ['s', 'z', 1]], sentence: 'She [has] a red apple.', pic: '🍎', not: 'you' },
  { w: 'he',   parts: [['h', 'h'], ['e', 'ee', 1]], sentence: 'Can [he] jump?', pic: '🐸', not: 'of' },
  { w: 'she',  parts: [['sh', 'sh'], ['e', 'ee', 1]], sentence: 'Look, [she] can swim!', pic: '🏊‍♀️', not: 'to' },
  { w: 'we',   parts: [['w', 'w'], ['e', 'ee', 1]], sentence: 'Can [we] play?', pic: '⚽', not: 'as' },
  { w: 'be',   parts: [['b', 'b'], ['e', 'ee', 1]], sentence: 'I will [be] six today.', pic: '🎂', not: 'the' },
  { w: 'me',   parts: [['m', 'm'], ['e', 'ee', 1]], sentence: 'Come with [me].', pic: '👋', not: 'is' },
  { w: 'are',  parts: [['are', 'ar', 1]], sentence: 'The ducks [are] wet.', pic: '🦆', not: 'me' },
  { w: 'and',  parts: [['a', 'a'], ['n', 'n'], ['d', 'd']], sentence: 'I like jam [and] toast.', pic: '🍞', not: 'he' },
  { w: 'for',  parts: [['f', 'f'], ['or', 'or']], sentence: 'This gift is [for] you.', pic: '🎁', not: 'she' },
  { w: 'of',   parts: [['o', 'o'], ['f', 'v', 1]], sentence: 'I want a cup [of] milk.', pic: '🥛', not: 'go' },
  { w: 'you',  parts: [['y', 'y'], ['ou', 'oo', 1]], sentence: 'I can see [you]!', pic: '👀', not: 'was' },
  { w: 'said', parts: [['s', 's'], ['ai', 'e', 1], ['d', 'd']], sentence: '“Come in,” [said] Mum.', pic: '🚪', not: 'are' },
  { w: 'they', parts: [['th', 'th'], ['ey', 'ay', 1]], sentence: 'Are [they] at school?', pic: '🏫', not: 'my' },
  { w: 'go',   parts: [['g', 'g'], ['o', 'oa', 1]], sentence: 'The cars [go] fast.', pic: '🚗', not: 'his' },
  { w: 'no',   parts: [['n', 'n'], ['o', 'oa', 1]], sentence: 'I have [no] socks on.', pic: '🧦', not: 'we' }
];

// Letter centre lines for tracing. Tall letters start at y=10, small letters
// at y=50, the writing line is y=100 and tails reach y=140.
window.LETTERS = (function () {
  var bowl = 'M48 58 C38 44 6 48 6 75 C6 104 40 106 48 84 ';
  return {
    a: { w: 54, s: [bowl + 'L48 50 L48 100'] },
    b: { w: 56, s: ['M8 10 L8 100 L8 75 C10 44 50 44 50 75 C50 106 12 106 8 82'] },
    c: { w: 50, s: ['M46 60 C36 44 6 48 6 75 C6 102 36 106 46 90'] },
    d: { w: 54, s: [bowl + 'L48 10 L48 100'] },
    e: { w: 54, s: ['M8 74 L48 74 C48 42 6 42 6 75 C6 106 38 106 47 90'] },
    f: { w: 38, s: ['M36 16 C24 6 16 14 16 28 L16 100', 'M4 50 L32 50'] },
    g: { w: 54, s: [bowl + 'L48 50 L48 122 C48 144 16 144 8 130'] },
    h: { w: 52, s: ['M8 10 L8 100 L8 72 C14 44 44 44 44 70 L44 100'] },
    i: { w: 16, s: ['M8 50 L8 100', 'M8 28 L8 29'] },
    j: { w: 28, s: ['M20 50 L20 122 C20 140 8 140 2 134', 'M20 28 L20 29'] },
    k: { w: 48, s: ['M8 10 L8 100', 'M40 50 L8 78 L42 100'] },
    l: { w: 16, s: ['M8 10 L8 100'] },
    m: { w: 72, s: ['M8 50 L8 100 L8 68 C12 44 36 44 36 68 L36 100 L36 68 C40 44 64 44 64 68 L64 100'] },
    n: { w: 52, s: ['M8 50 L8 100 L8 72 C14 44 44 44 44 70 L44 100'] },
    o: { w: 60, s: ['M30 49 C-2 47 -2 103 30 101 C62 103 62 47 30 49'] },
    p: { w: 56, s: ['M8 50 L8 140 L8 75 C10 44 50 44 50 75 C50 106 12 106 8 82'] },
    q: { w: 54, s: [bowl + 'L48 50 L48 140'] },
    r: { w: 38, s: ['M8 50 L8 100 L8 72 C12 52 24 46 34 52'] },
    s: { w: 46, s: ['M40 58 C32 44 8 48 10 62 C12 76 40 72 40 88 C40 104 12 104 6 92'] },
    t: { w: 38, s: ['M16 22 L16 84 C16 100 24 102 34 98', 'M4 50 L32 50'] },
    u: { w: 52, s: ['M8 50 L8 80 C8 106 40 106 44 78 L44 50 L44 100'] },
    v: { w: 48, s: ['M4 50 L24 100 L44 50'] },
    w: { w: 68, s: ['M4 50 L20 100 L34 56 L48 100 L64 50'] },
    x: { w: 46, s: ['M6 50 L40 100', 'M40 50 L6 100'] },
    y: { w: 52, s: ['M8 50 L8 78 C8 104 40 104 44 78 L44 50 L44 122 C44 144 14 144 6 130'] },
    z: { w: 46, s: ['M6 50 L40 50 L6 100 L40 100'] },
    I: { w: 40, s: ['M20 12 L20 100', 'M6 12 L34 12', 'M6 100 L34 100'] }
  };
})();
