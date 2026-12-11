// Brackets mark the phrase that opens each close reading.
const episodes = {
  watercourse: 'Water spills from a red hose into a shallow channel. Along the bank, the mole follows its course past the flowers.',
  waterjet: 'The red hose swells. A column of water lifts the mole into the sky.',
  carpet: 'A patterned scrap of carpet becomes a flying carpet. As it lifts off, the meadow gives way to open sky, where the mole meets another traveller.',
  car: 'The mole sees cars built for people and wants a car his own size. A pair of loose wheels is a long way from a working car. Eventually he gets behind the wheel and joins the traffic.',
  christmas: 'At Christmas the mole steps out into deep snow. He visits the hollow of a tree and brings a little fir and its decorations into the white clearing.',
  rocket: 'A small rocket carries the mole over the trees and the city to an island. From the air the sea looks wide open. On foot, the water marks the end of every path.',
  music: 'Music reaches the meadow through an unfamiliar object. The mole and his companion gather by the burrow to listen.'
};

const details = {
  'Go down': ['The carpet [curls upward] beneath the mole.', 'Watch the front edge. It rises first, leaving the mole hanging on as the rest of the cloth follows.', '60% 54%'],
  'Where does the water go?': ['Water [takes the shape of its path].', 'Trace the red hose to its mouth. The hose ends there, but the motion continues. The two banks now give the water its direction.', '50% 60%'],
  'Go beyond': ['The mole [rises above the hose].', 'Follow his hands as they leave the water. The jet sets his body in motion. For an instant he keeps rising on his own.', '50% 48%'],
  'Go home': ['The car’s journey [ends at the burrow].', 'Above ground, the road carries the mole across the picture. Underground, the stillness of the room brings that movement to a close.', '50% 60%'],
  'Go drive': ['Before he can drive, the mole must [get the wheels moving].', 'In the stamp, each wheel is still a separate object he can hold. In the film, those same round shapes carry his whole body along the road.', '40% 70%'],
  'Go in to the snow': ['With every step he [sinks into the snow].', 'Follow the striped hat. It stays visible when the white foreground hides his feet, so its rise and fall tells us how hard the walking is.', '52% 49%'],
  'Go fly': ['The rocket [climbs past the clouds].', 'Look at the pointed nose and the trail behind the tail. Even in a single frame, those two marks tell us where the rocket has been and where it is heading.', '54% 52%'],
  'How does it go?': ['A tune [travels through the forest].', 'Listen across the cuts. The player changes, and the next phrase gives your ear a way to follow.', '50% 50%'],
  'Go through the clouds': ['A duck [crosses the mole’s path].', 'Watch a wing go from folded to fully extended. The bird can change its own direction mid-flight. The passenger on the carpet has to hold on.', '50% 55%'],
  'Can’t go': ['The mole [circles the island].', 'Trace the edge of the sand. He can keep running for as long as he likes, but the shoreline keeps returning him to his starting point.', '50% 52%'],
  'Go back': ['Among the shells, the mole [turns back].', 'The striped shells give the eye fixed points on the sand. Look for one again after the mole turns and the change of direction becomes visible.', '55% 60%'],
  'Go into': ['The mole [slips through the neck of a bottle].', 'Follow the glass outline. His body crosses from air into an enclosed space, and the waterline passes above him while he stays inside.', '50% 60%']
};

export function showNotes(scene) {
  const section = document.querySelector('#episode-notes');
  const [phrase, annotation, position] = details[scene.caption];
  section.querySelector('h3').textContent = scene.film;
  section.querySelector('.episode-copy').textContent = episodes[scene.episode];
  const [lead, key, end] = phrase.split(/[\[\]]/);
  const mark = document.createElement('mark');
  mark.textContent = key;
  section.querySelector('summary').append(lead, mark, end);
  const image = section.querySelector('img');
  image.src = scene.image;
  image.alt = scene.caption;
  image.style.objectPosition = position;
  image.style.transformOrigin = position;
  section.querySelector('figcaption').textContent = annotation;
}
