"""Word links for Word Train. Each line: a first word, then the words that can follow it.

`+` before a word means the two are written together (বাগান +বাড়ি -> বাগানবাড়ি);
without it they are written apart (চা বাগান -> চা বাগান). Only add pairs people really say.
"""

BN = """
চা: বাগান, পাতা
বাগান: +বাড়ি, +বিলাস
ফুল: +বাগান, +গাছ, +কপি, +হাতা, তোলা, ফোটা, +ঝাড়ু, চাষ
গাছ: +পাকা, +তলা, +পালা, কাটা, লাগানো
পালা: +গান, +বদল
বট: +গাছ, +তলা, +পাতা
আম: +বাগান, +গাছ, +পাতা, +তলা
কলা: +গাছ, +পাতা, +বাগান
বাঁশ: +ঝাড়, +বাগান, +পাতা, +বন
তাল: +গাছ, +পাতা, +পাখা
পাতা: +বাহার, +কপি, +ঝরা
নারকেল: +গাছ, তেল, পাতা
তেল: +চিত্র, +কল, +রং, +খনি
চিত্র: +শিল্পী, +কলা
কণ্ঠ: +শিল্পী, +স্বর
নৃত্য: +শিল্পী, +নাট্য, +কলা
কল: +ঘর, +তলা, +কাঠি
জল: +ছবি, +রং, +পথ, +খাবার, +বায়ু, +যান, +দস্যু
রং: +তুলি, +ধনু, +মহল, +পেনসিল, +মিস্ত্রি, চা
রাজ: +মিস্ত্রি, +পথ, +বাড়ি, +হাঁস, +মুকুট
কাঠ: +মিস্ত্রি, +গোলাপ, +বাদাম, +কয়লা, পেনসিল
অন্দর: +মহল
ছবি: +ঘর, আঁকা, তোলা
ছায়া: +ছবি, +পথ
পথ: +নাটক, +শিশু, +চলা, +ঘাট, +হারা, +যাত্রা
রেল: +পথ, +গাড়ি, +লাইন, +স্টেশন, +সেতু, +যাত্রা, ভ্রমণ
আকাশ: +পথ, +পাতাল
নদী: +পথ, +ভাঙন, +তীর, +নালা, +বন্দর, +ঘাট, পার
শিশু: +পার্ক, +মেলা, +সাহিত্য, +শিল্পী, +খাদ্য
মঞ্চ: +নাটক, +সজ্জা
নাটক: +পাড়া, দেখা
জেলে: +পাড়া
ঘর: +বাড়ি, +জামাই, +সংসার, +মুখো
রান্না: +ঘর, শেখা
খেলা: +ঘর, +ধুলা, দেখা, শেখা
ধুলা: +বালি, +ময়লা
বালি: +হাঁস, +ঘড়ি
হাঁস: +মুরগি, পালন
ঘড়ি: +ঘর, দেখা
হাত: +ঘড়ি, +পাখা, +ব্যাগ, +মোজা, +খরচ, +তালি, +কড়া, ধোয়া, ধরা, তোলা
দেয়াল: +ঘড়ি
সূর্য: +ঘড়ি, +গ্রহণ
ডাক: +ঘর, +টিকিট, +পিয়ন, +বাক্স, +বাংলো, +নাম
নাম: +ফলক, +ডাক
টিকিট: +ঘর, কাটা
টিফিন: +বাক্স
গোয়াল: +ঘর
কুঁড়ে: +ঘর
জামাই: +বাবু, আদর
বাড়ি: +ভাড়া, +ঘর, বানানো, ফেরা, বদল
মামা: +বাড়ি, +ভাগনে
বিয়ে: +বাড়ি
জমিদার: +বাড়ি
বাসা: +বাড়ি, ভাড়া
বাস: +ভাড়া, +চালক, +যাত্রী, টিকিট
রিকশা: +ভাড়া, +চালক
গাড়ি: +চালক, +বহর, +ঘোড়া, +ভাড়া
ঠেলা: +গাড়ি
খেলনা: গাড়ি
মাল: +গাড়ি, +পত্র, +গুদাম
স্টেশন: মাস্টার
কড়া: চা, রোদ, শাসন
রোদ: +চশমা, +বৃষ্টি
বৃষ্টি: +বাদল, +ভেজা, +পাত
ঝড়: +বৃষ্টি, +তুফান
শিলা: +বৃষ্টি
জামা: +কাপড়
কাপড়: কাচা, ধোয়া
মাছ: +বাজার, +ভাজা, চাষ, +রাঙা, +ভাত, ধরা
ইলিশ: মাছ
চিংড়ি: মাছ
তারা: +মাছ, +বাতি, গোনা
কাঁচা: +বাজার, +মরিচ, আম, রাস্তা, +মাল, হলুদ, দুধ, মাছ
পাকা: আম, কলা, বাড়ি, রাস্তা, চুল, কথা, পেঁপে
রাস্তা: +ঘাট, বন্ধ, পার
চুল: কাটা, বাঁধা
বাজার: +দর, খরচ
হাট: +বাজার
ভাত: +ঘুম, রান্না, খাওয়া
পান্তা: +ভাত
ডাল: +ভাত, +পুরি, +পালা
মসুর: ডাল
আলু: +ভর্তা, +পুরি, পরোটা, ভাজা, চাষ
গোল: +আলু, +চত্বর, +টেবিল, +পাতা, +মরিচ
মিষ্টি: আলু, দই, +কুমড়া, পান, হাসি, +মুখ, কথা
দই: +বড়া, +চিঁড়া
পান: +সুপারি, +পাতা
সুপারি: +গাছ, +বাগান
হাসি: +মুখ, +খুশি, +কান্না, +ঠাট্টা
চাঁদ: +মামা, +রাত, +মুখ, দেখা
মুখ: +পাত্র, ধোয়া, +চেনা
কথা: +শিল্পী, +বার্তা, +সাহিত্য, বলা, রাখা, শোনা
বার্তা: +বাহক, +কক্ষ, সম্পাদক
রূপ: +কথা, +চর্চা
ছোট: +গল্প, ভাই, মাছ, +বেলা, মামা, বোন
গল্প: +গুজব, বলা, লেখা, শোনা
রাত: +জাগা, +দিন, +দুপুর
দিন: +রাত, +মজুর, +কাল, +লিপি
জন্ম: +দিন, +ভূমি, +তারিখ, +স্থান
কাল: +বৈশাখী, +রাত
বৈশাখী: মেলা, ঝড়
শীত: +কাল, +বস্ত্র
বর্ষা: +কাল, উৎসব
মেলা: +মেশা, +প্রাঙ্গণ, দেখা
বই: +মেলা, +খাতা, +পোকা, পড়া, কেনা, লেখা
বাণিজ্য: +মেলা
খাতা: +কলম, +পত্র
কাগজ: +কলম, +কল, কাটা, +ফুল
পোকা: +মাকড়, ধরা
জোনাকি: পোকা
পড়া: +শোনা, +লেখা
মাঠ: +ঘাট, +কর্মী
পুকুর: +ঘাট, +পাড়, +চুরি, কাটা
খেয়া: +ঘাট, +নৌকা
নৌকা: +বাইচ, ভ্রমণ, +ডুবি, মাঝি
তীর: +ধনুক, ছোঁড়া
সমুদ্র: +তীর, +বন্দর, +সৈকত
বিমান: +বন্দর, +চালক, ভাড়া, ভ্রমণ
বন্দর: +নগরী
গ্রাম: +বাংলা
বাংলা: ভাষা, গান, বই, সাহিত্য, +ঘর, +দেশ, নববর্ষ
দেশ: +প্রেম, +ভ্রমণ, +বিদেশ
বিদেশ: ভ্রমণ, যাত্রা
ভ্রমণ: +কাহিনি, +সঙ্গী
ভাষা: +শহীদ, দিবস, আন্দোলন
শহীদ: মিনার, দিবস
বিজয়: দিবস, মিছিল
গান: +বাজনা, গাওয়া, শোনা, লেখা, শেখা
লোক: +গান, +কথা, +শিল্প, +সাহিত্য, +নৃত্য
টিয়া: পাখি, রং
অতিথি: পাখি, আপ্যায়ন
খাবার: ঘর, টেবিল, পানি
টেবিল: টেনিস, ফ্যান, ঘড়ি
টেনিস: বল, কোর্ট, খেলা
বল: খেলা, ধরা
ফুটবল: খেলা, মাঠ, দল
ক্রিকেট: খেলা, মাঠ, দল, বল
দল: +নেতা, গঠন, +বদল
পুতুল: +খেলা, +নাচ
নাচ: +গান, +ঘর
পানি: +ফল, পান, +কচু
ফল: +মূল, +গাছ, চাষ
লেবু: চা, +পাতা, +গাছ
দুধ: চা, +ভাত, +দাঁত, +কলা
আদা: চা, +রসুন, বাটা
গরম: চা, ভাত, মসলা, কাপড়, পানি, দুধ, মাথা
ঠান্ডা: পানি, মাথা
মাথা: +ব্যথা, গরম, ঠান্ডা, ঘোরা
দাঁত: +ব্যথা, মাজা, তোলা
কান: +ফুল, +টুপি, পাতা, +মলা, +ব্যথা
নাক: +ফুল, ডাকা, কান
কাটা: ঘুড়ি, গাছ, +ছেঁড়া
ঘুড়ি: উৎসব, ওড়ানো
পিঠা: উৎসব, +পুলি
ভাপা: পিঠা
সকাল: +বেলা, সন্ধ্যা
সন্ধ্যা: +বেলা, +তারা
শুক: +তারা
বাতি: +ঘর, জ্বালানো
মোম: +বাতি, +রং
লাল: বাতি, গোলাপ, চা, +শাক, শাড়ি, মরিচ, রং
গোলাপ: ফুল, +জল, বাগান
শাপলা: ফুল
শাড়ি: +চুড়ি, পরা, কেনা
জামদানি: শাড়ি
কয়লা: +খনি
বাদাম: তেল, গাছ, ভাজা
চিনা: +বাদাম, +মাটি
সরিষা: ফুল, ইলিশ
হলুদ: গুঁড়া, শাড়ি, পাখি, বাটা, রং, ফুল
মরিচ: গুঁড়া, +বাতি, ভর্তা, গাছ
বন: +ভোজন, +ফুল, +মোরগ
কাশ: +বন, +ফুল
ঝাউ: +বন
মোরগ: লড়াই, পোলাও
স্কুল: ব্যাগ, +বাস, +ঘর, +মাঠ, ছুটি
আঁকা: +বাঁকা, ছবি
দেখা: +শোনা
ময়লা: কাপড়
ভেজা: কাপড়, চুল, মাটি
বন্ধ: ঘর, দরজা, দোকান
দরজা: +জানালা, বন্ধ
জানালা: বন্ধ
বাঁধা: +কপি
ধোয়া: কাপড়, +মোছা
চেনা: মুখ, +জানা, পথ, মানুষ
শোনা: কথা
লেখা: +পড়া
ধরা: পড়া, +ছোঁয়া
ঘাট: বাঁধা
মাঝি: +মাল্লা
কেনা: +কাটা
মাটি: কাটা, খোঁড়া
পোড়া: +মাটি, রুটি
রুটি: কলা, বানানো
ভর্তা: ভাত
ভাজা: মাছ, +পোড়া, বাদাম, ভাত
ভাড়া: বাড়ি, বাসা, গাড়ি
দুপুর: +বেলা, রোদ
বেলা: +ভূমি, +শেষ
ঘুম: ভাঙা
ভাঙা: ঘর, বাড়ি, গলা, রাস্তা
গলা: +ব্যথা
চশমা: পরা
পাখি: শিকার, পালন
পোষা: পাখি, বিড়াল, কুকুর
ঘোরা: +ফেরা
সংসার: জীবন
জীবন: +সঙ্গী, যাপন, কাহিনি
সঙ্গী: +সাথি
শিল্প: +কলা, +কারখানা, মেলা
ভাই: +বোন
চোখ: +মুখ, বন্ধ
চাষ: +বাস, +আবাদ
রসুন: বাটা
পেঁয়াজ: +রসুন, কাটা, +কুচি
নীল: আকাশ, রং, শাড়ি
সবুজ: ঘাস, মাঠ, পাতা, শাড়ি
ঘাস: কাটা, +ফুল, +ফড়িং
সাদা: ভাত, কাগজ, রং, +কালো, পাতা
কালো: +জাম, চশমা, মেঘ, চুল, রং
জাম: +গাছ, রং
মেঘ: +বৃষ্টি, +মালা
মালা: গাঁথা
যাত্রা: +পথ, +পালা, বিরতি, শুরু
যাত্রী: +ছাউনি, সেবা
আলো: +ছায়া, জ্বালানো
ঈদ: +মেলা, কার্ড, +বাজার, উৎসব
ডিম: ভাজা, +ভর্তা, সেদ্ধ, পোচ
সেদ্ধ: ডিম, আলু, চাল
চাল: ধোয়া, +ডাল, +কুমড়া
কুমড়া: +ফুল, +বড়ি
"""

EN = """
tennis: court, ball
court: +room, +yard
room: heater, service, key, +mate
bed: +room, +time
bath: +room, +tub
class: +room, +mate
ball: game, +room, +park, gown
game: show, +board, plan
show: +room, +time, +case, +boat, business
sun: +light, +flower, +rise, +set, +screen
light: +house, bulb, year, switch, show, +ship
moon: +light, +walk
day: +light, +dream, +time, trip, +break
flash: +light, +back, card
dream: house, team, +land
team: +work, +mate
work: +shop, +book, +day, +bench, +load, +place
home: +work, +town
house: +work, +boat, +plant
book: +shop, +case, +mark, +worm, +shelf
note: +book, +pad
key: +board, +hole, +ring
board: game, +room
skate: +board, park
surf: +board, shop
black: +board, +bird, +berry
bird: +house, +cage, +song
song: +book, +bird
love: song, letter, +bird
letter: +box, +head
box: office, set
lunch: +box, +time, break
tool: +box, kit, +bar
sand: +box, +castle, +paper
paper: clip, plane, +work, bag
news: +paper, +flash, desk, +room, +letter
office: chair, party, block, work
post: office, +card, +box
card: +board, game, shop, trick
birthday: card, cake, party
party: game, hat, dress
cake: shop, tin, stand, +walk
cup: +cake, +board
pan: +cake
tea: +cup, +pot, +time, +spoon, party
green: tea, +house
pot: +hole, plant, +luck
flower: +pot, shop
coffee: pot, shop, table, cup, bean
time: +table, machine, zone, travel, limit, +line
table: tennis, +cloth, +top, +spoon
dinner: table, party
washing: machine, line, powder
tree: +house, +top
farm: +house, +yard
play: +ground, +time, +room
ground: floor, +work
dance: floor, class
water: +melon, +fall, bottle, park, slide
rain: +water, +bow, +coat, +drop, +forest
forest: fire, floor, walk
fire: truck, +fly, +place, +work, +wood, +ball, alarm, station, +side
camp: +fire, +site
summer: camp, +time
truck: driver, stop
school: bus, bag, day, +yard
bus: driver, stop, ticket
stop: +watch, sign
watch: +dog, +tower
wrist: +watch, +band
sign: +post, language
dog: +house, food
hot: dog, chocolate, water
chocolate: cake, bar
food: court, truck
sea: +food, +horse, +shell, +side, +weed
fast: food, lane
horse: +shoe, +back, race
race: +horse, car, +track, day
shoe: +lace, +box, shop
snow: +ball, +flake, +storm, +man, +board, day
pop: +corn, star, song
corn: +field, +flake
foot: +ball, +print, +step, +path, +bridge, +note
basket: +ball
star: +fish, +light
movie: star, ticket, night
rock: star, band, pool, garden, music
fish: tank, pond, +bowl, +cake, food, finger
gold: +fish, medal, mine
jelly: +fish, bean
bean: bag, sprout, +stalk
hand: +bag, +shake, +writing, +ball, +book, towel
milk: +shake, tooth
tooth: +brush, +paste, +ache, fairy
paint: +brush, pot, +ball, +box
hair: +brush, +cut, +style
fairy: tale, light
butter: +fly, +milk
peanut: butter
apple: pie, juice, tree
pine: +apple, tree, +cone
orange: juice, tree, peel
juice: +box, bar
christmas: tree, card, dinner
palm: tree, oil
family: tree, name, dinner
name: tag, +plate
ice: cream, cube, +berg, skate
cream: cheese, cake, tea, bun
cheese: +cake, +burger, board
honey: +moon, +bee
bee: +hive, +keeper, sting
space: +ship, +suit, station
suit: +case
train: station, ticket, track, driver
police: station, car
ship: +wreck, +yard
air: +port, +craft
door: +bell, +step, +way, +mat, handle
back: door, +pack, +yard, +ground, +hand, seat, +bone
front: door, page, seat, desk
yard: sale, +stick
bell: tower, pepper
bottle: cap, opener, +neck
road: map, +side, trip, sign, +work, +show
cross: +road, +word
word: search, game
night: light, +time
video: game, call
phone: call, number, box
mobile: phone, game, home
head: +phone, +light, +ache, +line, +band, teacher, +board, +rest
picnic: basket, table
window: seat, shopping, box, frame
shopping: bag, cart, list
seat: belt
car: seat, park, key
park: bench, +keeper
toy: shop, car, box
wheel: +chair, +barrow, +house
arm: +chair, +band, +rest
chair: lift, leg
egg: +shell, +plant, +cup
plant: pot, food, shop
ear: +ring, +phone, +ache
ring: +tone, +master, finger, road
wind: +mill, +screen
screen: +shot, time
computer: game, screen
desk: lamp, +top, job
lamp: +post, +shade
line: dance, +up
floor: plan, lamp, +board
walk: +way
music: box, video, show, room, teacher, shop
garden: party, gate, shed, hose
gate: +way, +post, +keeper
pool: party, table
swimming: pool, lesson
oil: lamp, paint
sale: price
price: tag, list
finger: +print, +nail, paint, food, +tip
nail: polish, file
bag: +pipe
band: +stand, practice
alarm: clock
clock: tower, +work, face
station: wagon
wagon: wheel
picture: frame, book
case: study
study: room, group
travel: agent, guide, bag
hat: stand, trick
dress: shop, code, +maker
cat: +fish, food, +walk, nap
wood: +work, +land, fire
land: +mark, +slide, +line
slide: show
service: station
ticket: office, machine
number: plate, line
shop: window, +keeper, +front
side: +walk, dish, +line, street, door, +show
street: light, food, lamp, dance, party, map
storm: cloud
break: +time, +fast, dance
glass: door, +house, bottle, bowl
wall: +paper, clock, +flower, art
stone: wall, age
sail: +boat
boat: +house, race, trip, +yard
bread: knife, basket, +board
garlic: bread
ginger: +bread
cook: +book
power: station, cut
super: +man, +star, +market, +power
market: +place, stall, day
bike: shop, ride, race, lane
motor: +bike, +way, +boat
"""
