// Builds the starter data for Order Up! (categories, settings, your meals, Vikalinka wildcard pool).
const fs = require('fs');
const path = require('path');
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const cats = {
  beef:    {name: 'Beef',    kind: 'meat', color: '#c9382e', order: 1},
  fish:    {name: 'Fish',    kind: 'meat', color: '#2f86c9', order: 2},
  chicken: {name: 'Chicken', kind: 'meat', color: '#e07d1a', order: 3},
  lamb:    {name: 'Lamb',    kind: 'meat', color: '#7b4fb5', order: 4},
  veggie:  {name: 'Veggie',  kind: 'veg',  color: '#3a9e4f', order: 5},
  pork:    {name: 'Pork',    kind: 'meat', color: '#d8678f', order: 6},
};
const settings = {meatDays: 4, wildcards: 1, noLunch: [0, 6], halfLife: 10, penalty: 1, avoidAdjacent: true};

const M = (name, cat, extra = {}) => ({name, cat, weekend: false, fav: false, link: '', notes: '', styles: [], flex: null, ...extra});
const meals = [
  M('Lasagna', 'beef'), M('Chilli con carne', 'beef'), M('Sticky beef rice', 'beef'), M('Bolognese', 'beef'),
  M('Pasta & meatballs', 'beef'), M('Stir fry beef', 'beef'), M('Nasi goreng', 'beef'),
  M('Jollof rice', 'beef', {link: 'https://zenaskitchen.com/my-mums-jollof-rice/'}),
  M('Salmon', 'fish', {styles: ['Jerk', 'Miso & maple', 'Teriyaki', 'Honey mustard & dill', 'Chilli lime']}),
  M('Cod', 'fish'),
  M('Hake', 'fish', {weekend: true}),
  M('Prawn & chorizo paella', 'fish'),
  M('Fish pie', 'fish', {weekend: true, link: 'https://www.recipetineats.com/fish-pie/'}),
  M('Butter & parsley prawns', 'fish', {weekend: true}),
  M('Poke', 'fish', {flex: {meat: 'Salmon', veg: 'Tofu'}}),
  M('Fesenjan', 'chicken'), M('Fajitas', 'chicken'), M('Gochujang coconut chicken', 'chicken'),
  M('Chicken thighs', 'chicken', {styles: ['Jerk', 'Honey, garlic & soy', 'Harissa & lemon', 'Peri-peri', 'Miso & maple']}),
  M('Larb', 'chicken'),
  M('Pomegranate chicken', 'chicken', {link: 'https://www.bbcgoodfood.com/recipes/pomegranate-chicken-almond-couscous'}),
  M('Ghormeh sabzi', 'lamb'),
  M('Lamb pittas', 'lamb', {link: 'https://realfood.tesco.com/recipes/mini-moroccan-lamb-pittas.html'}),
  M('Jamaican curry', 'lamb'), M("Shepherd's pie", 'lamb'),
  M('Sweet potato kale salad', 'veggie'),
  M('Vietnamese noodle salad', 'veggie', {flex: {meat: 'Prawn', veg: 'Tofu'}}),
  M('Lentil daal', 'veggie'), M('Spring vegetable gnocchi', 'veggie'), M('Summer gnocchi', 'veggie'),
  M('Sweet potato katsu', 'veggie'), M('Beetroot & goats cheese risotto', 'veggie'),
  M('Tomato, basil & mozzarella risotto', 'veggie'), M('Aloo gobi', 'veggie'), M('Aash reshteh', 'veggie'),
  M('Ravioli', 'veggie'), M('Veggie moussaka', 'veggie'), M('Autumn vegetable pasta', 'veggie'),
];

const V = 'https://vikalinka.com/';
const W = (name, cat, s) => ({name, cat, url: V + s + '/'});
const wild = [
  W('Coq au vin', 'chicken', 'coq-au-vin-the-ultimate-one-pot-dinner'), W('Chicken marsala', 'chicken', 'best-chicken-marsala'),
  W('French chicken casserole', 'chicken', 'french-chicken-casserole'), W('Chicken with mushroom sauce', 'chicken', 'chicken-with-mushroom-sauce'),
  W('Filipino chicken adobo', 'chicken', 'filipino-chicken-adobo'), W('Moroccan chicken tagine', 'chicken', 'moroccan-chicken-tagine'),
  W('Mediterranean chicken', 'chicken', 'mediterranean-chicken'), W('Coriander lime chicken', 'chicken', 'cilantro-lime-chicken'),
  W('Peanut chilli noodles with chicken', 'chicken', 'peanut-chilli-noodles-chicken'), W('Chicken panang curry', 'chicken', 'chicken-panang-curry'),
  W('Chicken marbella', 'chicken', 'chicken-marbella'), W('Chicken yaki udon', 'chicken', 'chicken-yaki-udon'),
  W('Chicken feta meatballs & tzatziki', 'chicken', 'chicken-feta-meatballs-with-tzatziki-dip'), W('Lemon pepper chicken', 'chicken', 'lemon-pepper-chicken'),
  W('Yellow chicken curry with potatoes', 'chicken', 'yellow-chicken-curry-with-potatoes'), W('Jamaican chicken, rice & peas', 'chicken', 'one-pot-jamaican-chicken-rice-and-peas'),
  W('Spanish chicken in bravas sauce', 'chicken', 'spanish-chicken-in-bravas-sauce'), W('Greek chicken & orzo', 'chicken', 'greek-chicken-and-orzo'),
  W('Creamy mustard chicken pasta', 'chicken', 'creamy-mustard-chicken-pasta'), W('Somerset cider chicken', 'chicken', 'somerset-chicken-apple-cider'),
  W('Beef stroganoff', 'beef', 'best-beef-stroganoff'), W('Cabbage rolls (golubtsi)', 'beef', 'cabbage-rolls-golubtsi'),
  W('Rustic Italian beef ragu', 'beef', 'crock-pot-rustic-italian-beef-ragu'), W('Short rib beef bourguignon', 'beef', 'short-rib-beef-bourguignon'),
  W('Pot roast in Guinness gravy', 'beef', 'beef-pot-roast-in-guinness-gravy'), W('Smoky sloppy joes', 'beef', 'smoky-sloppy-joe'),
  W('Steak Diane', 'beef', 'steak-diane'), W('Harissa beef stuffed aubergine', 'beef', 'harissa-beef-stuffed-eggplant'),
  W('Braised beef short ribs', 'beef', 'braised-beef-short-ribs'), W('Teriyaki meatballs', 'beef', 'teriyaki-meatballs'),
  W('Beef stew with dumplings', 'beef', 'beef-stew-with-dumplings'), W('Beef goulash', 'beef', 'beef-goulash'),
  W('Pork steaks, shallot & mushroom sauce', 'pork', 'pork-loin-steaks-in-creamy-shallot-and-mushrooms-sauce'),
  W('Indian-spiced meatball curry', 'pork', 'indian-spiced-meatballs-curry-sauce'), W('Asian pulled pork buns', 'pork', 'asian-pulled-pork-buns-with-carrot-zucchini-and-radish-slaw'),
  W('Pork tenderloin, green romesco', 'pork', 'grilled-pork-tenderloin-green-romesco-sauce'), W('Sausage & lentil stuffed peppers', 'pork', 'italian-sausage-and-lentils-stuffed-peppers'),
  W('Teriyaki pork chops', 'pork', 'grilled-teriyaki-pork-chops'), W('Sweet and sour pork', 'pork', 'sweet-and-sour-pork'),
  W('Italian sausage & kale orzo', 'pork', 'italian-sausage-kale-orzo'), W('Spanish meatballs (albondigas)', 'pork', 'spanish-meatballs-albondigas'),
  W('Crispy honey soy pork belly', 'pork', 'crispy-honey-soy-pork-belly'), W('Slow cooker Cuban pork', 'pork', 'slow-cooker-cuban-pork'),
  W('Fish tostadas', 'fish', 'fish-tostadas'), W('Gambas pil pil', 'fish', 'gambas-pil-pil'), W('Prawn pad thai', 'fish', 'shrimp-pad-thai'),
  W('Butter salmon curry', 'fish', 'butter-salmon-curry'), W('Honey garlic prawns', 'fish', 'honey-garlic-shrimp'),
  W('Chilli garlic salmon & sweet potato', 'fish', 'chilli-garlic-salmon-with-sweet-potatoes-and-tenderstem-broccoli'),
  W('Teriyaki salmon donburi', 'fish', 'teriyaki-salmon-donburi-bowl'), W('Blackened fish tacos', 'fish', 'blackened-fish-tacos'),
  W('Salt and pepper prawns', 'fish', 'salt-and-pepper-shrimp'), W('Salmon teriyaki with bok choy', 'fish', 'salmon-teriyaki-with-bok-choy-one-pan-dinner'),
  W('Sweet chilli prawn stir fry', 'fish', 'sweet-chili-shrimp-stir-fry'), W('Easy crab pasta', 'fish', 'easy-crab-pasta'),
  W('Salmon orzo with kale pesto', 'fish', 'salmon-orzo-tuscan-kale-pesto'),
  W('Chickpea & butternut squash curry', 'veggie', 'chickpea-and-butternut-squash-curry'), W('Roasted butternut squash orzo', 'veggie', 'orzo-pasta-roasted-butternut-squash'),
  W('Spaghetti alla Siciliana', 'veggie', 'spaghetti-alla-siciliana'), W('Lentil bolognese', 'veggie', 'lentil-bolognese'),
  W('Butter beans puttanesca', 'veggie', 'butter-beans-puttanesca'), W('Spanish spinach & chickpeas', 'veggie', 'spanish-spinach-and-chickpeas'),
  W('Greek butter bean stew', 'veggie', 'greek-butter-bean-stew'), W('Basil pesto pasta', 'veggie', 'basil-pesto-pasta'),
  W('Spinach & ricotta cannelloni', 'veggie', 'spinach-ricotta-cannelloni'), W('Butternut squash mac & cheese', 'veggie', 'butternut-squash-mac-cheese'),
  W('Baked broccoli mac & cheese', 'veggie', 'baked-broccoli-mac-and-cheese'), W('Tomato basil spaghetti', 'veggie', 'homemade-tomato-basil-spaghetti-sauce'),
];

const now = Date.now();
const docs = [];
for (const [id, d] of Object.entries(cats)) docs.push(['cats', id, d]);
docs.push(['settings', 'main', settings]);
for (const m of meals) docs.push(['meals', slug(m.name), {...m, createdAt: now}]);
for (const w of wild) docs.push(['wild', slug(w.name), w]);
const ids = new Set(docs.map(d => d[0] + '/' + d[1]));
if (ids.size !== docs.length) throw new Error('duplicate id');

const out = path.join(__dirname);
fs.writeFileSync(path.join(out, 'seed.json'), JSON.stringify(docs, null, 1));
const local = {}; for (const [c, id, d] of docs) local[c + '/' + id] = d;
fs.writeFileSync(path.join(out, 'local-seed.json'), JSON.stringify(local));
// ArtifactData batches of up to 50 writes
const batches = [];
for (let i = 0; i < docs.length; i += 50) batches.push(docs.slice(i, i + 50).map(([collection, doc_id, data]) => ({op: 'set', collection, doc_id, data})));
batches.forEach((b, i) => fs.writeFileSync(path.join(out, `batch-${i + 1}.json`), JSON.stringify(b)));
console.log(`${meals.length} meals, ${wild.length} wildcards, ${docs.length} docs, ${batches.length} batches`);
