const films = {
  music: ['The Little Mole and the Music', 'lcY7MY_NT_s'],
  umbrella: ['The Little Mole and the Umbrella', 'WesccyQ6V5U'],
  car: ['The Little Mole and the Car', 'sVBrRv8s2jQ'],
  christmas: ['The Little Mole and Christmas', 'cZQFpvKhbyw'],
  carpet: ['The Little Mole and the Carpet', 'Bh1AnyL6lR4'],
  rocket: ['The Little Mole and the Rocket', 'LqGqqzTO8MQ']
};
export const scenes = [
  ['through','flight','carpet','Go down',.63],
  ['into','homeward','car','Go home',.48],
  ['▶','wheels','car','Go drive',.5],
  ['deeper','snow','christmas','Go in to the snow',.51],
  ['To','rocket','rocket','Ready for departure',.52],
  ['ing···','meadow','music','How does it go?',.51],
  ['ne','bird','carpet','Go through the clouds',.55]
].map(([word,image,film,caption,focus]) => ({
  word, image:'./assets/mole/'+image+'.webp', caption, focus,
  episode:film, film:films[film][0], url:'https://www.youtube.com/watch?v='+films[film][1]
}));


for (const [word, source] of [['through', 'blanket'], ['deeper', 'snow']]) {
  const scene = scenes.find(scene => scene.word === word);
  scene.clip = './assets/mole/' + source + '-excerpt.mp4';
  scene.image = './assets/mole/' + source + '-still.jpg';
}

Object.assign(scenes.find(scene => scene.episode === 'music'), {
  image: './assets/mole/melody.jpg', clip: './assets/mole/melody.mp4'
});
scenes.find(scene => scene.word === '▶').clip = './assets/mole/car-drive.mp4';
scenes.find(scene => scene.word === 'ne').clip = './assets/mole/blanket-duck.mp4';

export const burrowScene = scenes.find(scene => scene.word === 'into');
burrowScene.clip = './assets/mole/homeward.mp4';
burrowScene.entry = './mole-into.html';

function rocketClip(file, caption) {
  return {
    caption, episode: 'rocket', film: films.rocket[0],
    url: 'https://www.youtube.com/watch?v=' + films.rocket[1],
    image: './assets/mole/' + file + '.jpg',
    clip: './assets/mole/' + file + '.mp4'
  };
}

Object.assign(scenes.find(scene => scene.word === 'To'), rocketClip('liftoff', 'Go fly'));
export const galleryScenes = [
  ...scenes,
  rocketClip('island', 'Can’t go'),
  rocketClip('shells', 'Go back'),
  rocketClip('bottle', 'Go into'),
  ...[['watercourse', 'Where does the water go?'], ['waterjet', 'Go beyond']].map(([file, caption]) => ({
    caption, episode: file, film: 'The Little Mole',
    image: './assets/mole/' + file + '.jpg', clip: './assets/mole/' + file + '.mp4'
  }))
];

galleryScenes.forEach((scene,index)=>{scene.entry ??= './mole-into.html?scene='+index});
