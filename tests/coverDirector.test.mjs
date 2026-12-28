import test from 'node:test';
import assert from 'node:assert/strict';
import { directCover, splitTitle } from '../shared/coverDirector.js';
import { WORLD_TYPES } from '../shared/sceneCore.js';
import { cleanLayerProps } from '../shared/layerInput.js';
import { analyzeSceneLayout } from '../shared/sceneAnalysis.js';

const byId = (scene, id) => scene.layers.find((l) => l.id === id);

test('the words of the concept choose scenery, action and company', () => {
  const lava = directCover({ title: 'Volcano Escape', concept: 'obby where you run from rising lava' });
  assert.equal(lava.choices.world, 'volcano');
  assert.equal(lava.choices.hero.pose, 'running');
  const horror = directCover({ title: 'Scuola Maledetta', concept: 'horror: scappi da un mostro nella scuola infestata' });
  assert.equal(horror.choices.world, 'haunted-hall');
  assert.deepEqual(horror.choices.creatures, ['monster']);
  assert.equal(directCover({ title: 'Pet World', concept: 'collect and hatch rare pets' }).choices.creatures.length, 3);
});

test('what the caller decides wins', () => {
  const { choices } = directCover({ title: 'X', concept: 'run from lava', world: 'snow', creatures: [], hero: { pose: 'wave', hat: 'crown' }, textStyle: 'cyber-ice' });
  assert.equal(choices.world, 'snow');
  assert.equal(choices.hero.pose, 'wave');
  assert.equal(choices.hero.hat, 'crown');
  assert.equal(choices.textStyle, 'cyber-ice');
  assert.deepEqual(choices.creatures, []);
});

test('asked colors reach the title and the creature', () => {
  const { scene } = directCover({ title: 'Sky Pirates', concept: 'pirates', creatures: ['dragon'], titleColor: '#38bdf8', creatureColor: '#dc2626' });
  assert.equal(byId(scene, 'title').fillMid, '#38bdf8');
  assert.equal(byId(scene, 'title').text.includes('['), false);
  assert.equal(byId(scene, 'creature-1').bodyColor, '#dc2626');
});

test('every world gives a cover without defects, on both sides and in every format', () => {
  for (const { id } of WORLD_TYPES) {
    for (const heroSide of ['right', 'left']) {
      const { scene, notes } = directCover({ title: 'BOSS RAID', concept: 'x', world: id, heroSide, badge: 'NEW' });
      const { issues } = analyzeSceneLayout(scene);
      assert.deepEqual(issues.filter((i) => i.severity === 'error'), [], `${id} ${heroSide}`);
      assert.deepEqual(notes, [], id);
      const [title, hero] = [byId(scene, 'title'), byId(scene, 'hero')];
      assert.equal(title.x < hero.x, heroSide === 'right');
      assert.equal(scene.layers[0].type, 'world3d');
      assert.equal(scene.layers.at(-1).type, 'text');
    }
  }
  const icon = directCover({ title: 'BOSS RAID', concept: 'x', format: 'icon-1-1' }).scene;
  assert.deepEqual([icon.width, icon.height], [512, 512]);
});

test('the same request gives the same cover', () => {
  const ask = () => directCover({ title: 'Pet World', concept: 'pets', seed: 3 }).scene.layers.map(({ id, x, y, width, height }) => [id, x, y, width, height]);
  assert.deepEqual(ask(), ask());
});

test('unknown names are reported with the valid ones', () => {
  const { choices, notes } = directCover({ title: 'X', concept: 'y', world: 'qwertyuiop', creatures: ['zzzzzzzz'] });
  assert.ok(WORLD_TYPES.some((w) => w.id === choices.world));
  assert.match(notes.join('\n'), /qwertyuiop[\s\S]*volcano/);
  assert.match(notes.join('\n'), /zzzzzzzz[\s\S]*dragon/);
});

test('titles break into lines of similar length', () => {
  assert.equal(splitTitle('Volcano Escape'), 'Volcano\nEscape');
  assert.equal(splitTitle('The Big Pet World'), 'The Big\nPet World');
  assert.equal(splitTitle('OBBY'), 'OBBY');
  assert.equal(splitTitle('The Strongest Battlegrounds Simulator'), 'The Strongest\nBattlegrounds\nSimulator');
  assert.equal(splitTitle('A\nB C'), 'A\nB C');
});

test('an accent on several words survives the line break', () => {
  const { scene } = directCover({ title: 'STEAL A [GOLDEN BRAINROT]' });
  for (const line of scene.layers.find((l) => l.type === 'text').text.split('\n')) {
    assert.equal((line.match(/\[/g) || []).length, (line.match(/\]/g) || []).length, line);
  }
});

test('the hero asked for wins over the default look, aliases included', () => {
  const { scene } = directCover({ title: 'Ninja Battle', hero: { prop: 'trophy', shirt: '#00ff00', accessory: 'crown' } });
  const hero = scene.layers.find((l) => l.id === 'hero');
  assert.deepEqual([hero.rightProp, hero.shirtColor, hero.hat], ['trophy', '#00ff00', 'crown']);
});

test('a pointing hero is never mirrored', () => {
  const { scene } = directCover({ title: 'Pizza Shop', heroSide: 'left', hero: { pose: 'point-right' } });
  assert.ok(!scene.layers.find((l) => l.id === 'hero').flipX);
});

test('the place decides the scenery before the kind of game', () => {
  const world = (title, concept) => directCover({ title, concept }).choices.world;
  assert.equal(world('Pizza Tycoon', 'build your pizzeria and get rich'), 'shop-street');
  assert.equal(world('Ice Climb', 'climb the snow mountain'), 'snow');
  assert.equal(world('Candy Rush', 'race in the candy land'), 'candy');
  assert.equal(world('Mega Tycoon', ''), 'factory');
});

test('every default hero wears and holds things that exist', () => {
  for (const { id } of WORLD_TYPES) {
    const hero = byId(directCover({ title: 'A B', concept: 'q', world: id }).scene, 'hero');
    const { notes } = cleanLayerProps('rig3d', hero);
    assert.deepEqual(notes, [], id);
    if (hero.pose === 'hero-slash') assert.notEqual(hero.rightProp, 'none', id);
  }
});

test('a huge title is cut, not computed', () => {
  const start = performance.now();
  const { notes } = directCover({ title: 'a '.repeat(50000) });
  assert.ok(performance.now() - start < 500);
  assert.match(notes.join(), /cut at/);
});

test('two pursuers never share the same place', () => {
  const { choices, notes } = directCover({ title: 'Ghost Town', creatures: ['ghost', 'monster', 'golem'] });
  assert.deepEqual(choices.creatures, ['ghost']);
  assert.match(notes.join(), /Only one big creature/);
});

test('the brief dresses the hero, whatever the place', () => {
  const { choices } = directCover({ title: 'Sky Pirates', concept: 'pirates jumping between clouds' });
  assert.equal(choices.world, 'sky-obby');
  assert.equal(choices.hero.hat, 'pirate-hat');
  assert.equal(directCover({ title: 'Neon Heist', concept: 'rob the bank in the neon city' }).choices.world, 'city-night');
});

test('an animal in a fight is an enemy, in a pet game it is a friend', () => {
  const enemy = byId(directCover({ title: 'Dragon Raid', concept: 'knights fighting a dragon' }).scene, 'creature-1');
  const friend = byId(directCover({ title: 'Pet World', concept: 'collect a pet dragon' }).scene, 'creature-1');
  assert.equal(enemy.expression, 'angry');
  assert.ok(enemy.height > friend.height * 1.5);
});

test('formats and places are understood by their common names', () => {
  const { scene, choices, notes } = directCover({ title: 'X', format: '1:1', world: 'tropical' });
  assert.deepEqual([scene.width, choices.world, notes], [512, 'island', []]);
});

test('no outline or glow around the subjects of a new cover', () => {
  for (const { id } of WORLD_TYPES) {
    for (const l of directCover({ title: 'A B', concept: 'pets', world: id }).scene.layers.filter((l) => /3d$/.test(l.type) && l.type !== 'world3d')) {
      assert.deepEqual([l.strokeWidth, l.rimLightSize], [0, 0], `${id} ${l.id}`);
    }
  }
});

test('a title without letters is no title, in every format', () => {
  for (const title of ['[]', '[ ]', ' ', undefined]) {
    for (const format of ['thumb-16-9', 'icon-1-1', 'vertical-9-16']) {
      const { layers } = directCover({ title, concept: 'obby', format, badge: 'NEW' }).scene;
      assert.ok(!layers.some((l) => l.id === 'title'), `${title} ${format}`);
      for (const l of layers) assert.ok([l.x, l.y, l.width, l.height].every(Number.isFinite), `${title} ${format} ${l.id}`);
    }
  }
});

test('who aims holds something to aim with', () => {
  const prop = (spec) => directCover({ title: 'A B', ...spec }).choices.hero.rightProp;
  assert.equal(prop({ concept: 'zombie apocalypse', hero: { pose: 'aim' } }), 'blaster');
  assert.equal(prop({ concept: 'x', hero: { pose: 'aim' } }), 'blaster');
  assert.equal(prop({ concept: 'x', hero: { pose: 'aim', rightProp: 'flashlight' } }), 'flashlight');
});

test('goals and scores are about football only where football is played', () => {
  const hero = (title, concept) => directCover({ title, concept }).choices.hero;
  assert.notEqual(hero('Mega Factory', 'the goal is to build the biggest factory').rightProp, 'football');
  assert.notEqual(hero('Sky Obby', 'high score obby').pose, 'power-kick');
  assert.equal(hero('Stadium Stars', 'score a goal in the stadium').rightProp, 'football');
});

test('the pursuer or the vehicle leads the picture, wherever it is in the list', () => {
  for (const format of ['thumb-16-9', 'icon-1-1', 'vertical-9-16']) {
    for (const creatures of [['cat', 'monster'], ['dog', 'car']]) {
      const { scene, choices } = directCover({ title: 'A B', concept: 'x', world: 'racetrack', format, creatures, creatureColor: '#dc2626' });
      assert.equal(choices.creatures[0], creatures[1]);
      const [lead, pet] = [byId(scene, 'creature-1'), byId(scene, 'creature-2')];
      assert.notEqual(lead.bodyColor, '#dc2626');
      if (!pet) continue;
      assert.ok(lead.height > pet.height * 1.3, `${format} ${creatures}`);
      assert.equal(pet.bodyColor, '#dc2626');
    }
  }
});

test('no shark or boss among the pets, unless asked by name', () => {
  assert.deepEqual(directCover({ title: 'Pet World', concept: 'collect pets and fight the shark' }).choices.creatures, ['cat', 'dragon', 'bunny']);
  assert.ok(!directCover({ title: 'Pet Simulator', concept: 'pet simulator with a boss raid' }).choices.creatures.includes('golem'));
  assert.equal(directCover({ title: 'Pet World', concept: 'pets', creatures: ['cat', 'shark'] }).choices.creatures[0], 'shark');
});

test('clothes go with the pose and with each other', () => {
  const hero = (title, concept, look) => directCover({ title, concept, hero: look }).choices.hero;
  const princess = hero('Princess Escape', 'a princess runs and escapes from the castle');
  assert.equal(princess.outfit, 'dress');
  assert.ok(!['running', 'victory-jump', 'flying-kick', 'power-kick'].includes(princess.pose));
  const fugitive = hero('Evasione', 'evadi e scappa dalla polizia', { outfit: 'prisoner' });
  assert.notEqual(fugitive.hat, 'police-cap');
  assert.equal(hero('Cop Life', 'be a police officer').hat, 'police-cap');
});

test('trades, chases and fights are dressed and armed as they should', () => {
  const pick = (title, concept) => directCover({ title, concept }).choices;
  assert.deepEqual(pick('Murder Mystery', 'find the killer').creatures, []);
  assert.notEqual(pick('Anime Heroes', 'anime heroes fight').hero.outfit, 'superhero');
  assert.equal(pick('Magic Princess', 'princess with magic').hero.outfit, 'dress');
  assert.deepEqual([pick('Hospital Life', 'work as a doctor').hero.outfit, pick('Hospital Life', 'work as a doctor').hero.rightProp], ['jacket', 'none']);
  assert.equal(pick('Pompieri', 'sei un pompiere').hero.hat, 'hard-hat');
  assert.equal(pick('Arena Shooter', 'shoot with weapons in the battle arena').hero.rightProp, 'blaster');
  assert.equal(pick('Nascondino', 'nasconditi nella casa').hero.pose, 'running');
  const cop = pick('Cop Chase', 'you are a police officer: chase the criminals').hero;
  assert.deepEqual([cop.hat, cop.pose, cop.expression], ['police-cap', 'running', 'angry']);
  assert.notEqual(pick('Candy Race', 'race in the candy land').hero.outfit, 'racer');
  assert.deepEqual([pick('Slap Battles', 'slap fight in the arena').hero.pose, pick('Slap Battles', 'slap fight in the arena').hero.rightProp], ['power-up', 'none']);
  const alien = pick('Alien War', 'fight aliens in space').hero;
  assert.deepEqual([alien.pose, alien.rightProp], ['aim', 'blaster']);
  assert.equal(pick('Stadium Stars', 'sports in the stadium').hero.pose, 'victory-jump');
});

test('a world that does not match the brief is used, with a word of advice', () => {
  const brief = { title: 'Zombie City', concept: 'survive the zombie apocalypse in a ruined city' };
  const { notes, choices } = directCover({ ...brief, world: 'city-night' });
  assert.equal(choices.world, 'city-night');
  assert.match(notes.join(' '), /suggest the world "wasteland"/);
  assert.doesNotMatch(directCover({ ...brief, world: 'wasteland' }).notes.join(' '), /suggest the world/);
});

test('an icon is not blamed for its title over the body, before it is drawn', () => {
  for (const concept of ['car racing', 'zombie apocalypse', 'collect pets', 'soccer game', 'wizard school']) {
    const { scene } = directCover({ title: 'TURBO RACERS', concept, format: 'icon-1-1' });
    assert.deepEqual(analyzeSceneLayout(scene).issues.filter((i) => i.code === 'TEXT_OVERLAPS_SUBJECT').map((i) => i.message), [], concept);
  }
});
