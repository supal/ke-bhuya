"""Word links for Word Train. Each line: a first word, then the words that can follow it.

`+` before a word means the two are written together (বাগান +বাড়ি -> বাগানবাড়ি);
without it they are written apart (চা বাগান -> চা বাগান). Only add pairs people really say.
"""

BN = """
চা: বাগান, পাতা
বাগান: +বাড়ি
ফুল: +বাগান, +গাছ, +কপি, +হাতা
গাছ: +পাকা, +তলা, +পালা
পালা: +গান
বট: +গাছ, +তলা, +পাতা
আম: +বাগান, +গাছ, +পাতা, +তলা
কলা: +গাছ, +পাতা, +বাগান
বাঁশ: +ঝাড়, +বাগান, +পাতা, +বন
তাল: +গাছ, +পাতা, +পাখা
পাতা: +বাহার
নারকেল: +গাছ, তেল, পাতা
তেল: +চিত্র, +কল, +রং, +খনি
চিত্র: +শিল্পী, +কলা
কণ্ঠ: +শিল্পী
নৃত্য: +শিল্পী
কল: +ঘর, +তলা, +কাঠি
জল: +ছবি, +রং, +পথ, +খাবার, +বায়ু, +যান, +দস্যু
রং: +তুলি, +ধনু, +মহল, +পেনসিল, +মিস্ত্রি, চা
রাজ: +মিস্ত্রি, +পথ, +বাড়ি, +হাঁস, +মুকুট
কাঠ: +মিস্ত্রি, +গোলাপ, +বাদাম, +কয়লা, পেনসিল
অন্দর: +মহল
ছবি: +ঘর
ছায়া: +ছবি, +পথ
পথ: +নাটক, +শিশু, +চলা, +ঘাট
রেল: +পথ, +গাড়ি, +লাইন, +স্টেশন, +সেতু
আকাশ: +পথ, +পাতাল
নদী: +পথ, +ভাঙন, +তীর, +নালা, +বন্দর, +ঘাট
শিশু: +পার্ক, +মেলা, +সাহিত্য, +শিল্পী, +খাদ্য
মঞ্চ: +নাটক
নাটক: +পাড়া
জেলে: +পাড়া
ঘর: +বাড়ি, +জামাই, +সংসার, +মুখো
রান্না: +ঘর
খেলা: +ঘর, +ধুলা
ধুলা: +বালি
বালি: +হাঁস, +ঘড়ি
হাঁস: +মুরগি
ঘড়ি: +ঘর
হাত: +ঘড়ি, +পাখা, +ব্যাগ, +মোজা, +খরচ, +তালি, +কড়া
দেয়াল: +ঘড়ি
সূর্য: +ঘড়ি, +গ্রহণ
ডাক: +ঘর, +টিকিট, +পিয়ন, +বাক্স, +বাংলো, +নাম
নাম: +ফলক, +ডাক
টিকিট: +ঘর
টিফিন: +বাক্স
গোয়াল: +ঘর
কুঁড়ে: +ঘর
জামাই: +বাবু, আদর
বাড়ি: +ভাড়া, +ঘর
মামা: +বাড়ি
বিয়ে: +বাড়ি
জমিদার: +বাড়ি
বাসা: +বাড়ি, ভাড়া
বাস: +ভাড়া, +চালক, +যাত্রী, টিকিট
রিকশা: +ভাড়া, +চালক
গাড়ি: +চালক, +বহর, +ঘোড়া, +ভাড়া
ঠেলা: +গাড়ি
খেলনা: গাড়ি
মাল: +গাড়ি
স্টেশন: মাস্টার
কড়া: চা, রোদ, শাসন
রোদ: +চশমা, +বৃষ্টি
বৃষ্টি: +বাদল
ঝড়: +বৃষ্টি
শিলা: +বৃষ্টি
জামা: +কাপড়
কাপড়: কাচা
মাছ: +বাজার, +ভাজা, চাষ, +রাঙা, +ভাত
ইলিশ: মাছ
চিংড়ি: মাছ
তারা: +মাছ, +বাতি
কাঁচা: +বাজার, +মরিচ, আম, রাস্তা, +মাল, হলুদ, দুধ, মাছ
পাকা: আম, কলা, বাড়ি, রাস্তা, চুল, কথা, পেঁপে
রাস্তা: +ঘাট
চুল: কাটা
বাজার: +দর, খরচ
হাট: +বাজার
ভাত: +ঘুম
পান্তা: +ভাত
ডাল: +ভাত, +পুরি, +পালা
মসুর: ডাল
আলু: +ভর্তা, +পুরি, পরোটা
গোল: +আলু
মিষ্টি: আলু, দই, +কুমড়া, পান, হাসি, +মুখ, কথা
দই: +বড়া
পান: +সুপারি, +পাতা
সুপারি: +গাছ, +বাগান
হাসি: +মুখ, +খুশি, +কান্না, +ঠাট্টা
চাঁদ: +মামা, +রাত, +মুখ
মুখ: +পাত্র
কথা: +শিল্পী, +বার্তা, +সাহিত্য
বার্তা: +বাহক, +কক্ষ, সম্পাদক
রূপ: +কথা, +চর্চা
ছোট: +গল্প, ভাই, মাছ, +বেলা, মামা
গল্প: +গুজব
রাত: +জাগা, +দিন, +দুপুর
দিন: +রাত, +মজুর, +কাল, +লিপি
জন্ম: +দিন
কাল: +বৈশাখী
বৈশাখী: মেলা, ঝড়
শীত: +কাল, +বস্ত্র
বর্ষা: +কাল
মেলা: +মেশা, +প্রাঙ্গণ
বই: +মেলা, +খাতা, +পোকা, পড়া
বাণিজ্য: +মেলা
খাতা: +কলম
কাগজ: +কলম, +কল
পোকা: +মাকড়
জোনাকি: পোকা
পড়া: +শোনা, +লেখা
মাঠ: +ঘাট
পুকুর: +ঘাট, +পাড়, +চুরি
খেয়া: +ঘাট, +নৌকা
নৌকা: +বাইচ
তীর: +ধনুক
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
গান: +বাজনা
লোক: +গান, +কথা, +শিল্প, +সাহিত্য, +নৃত্য
টিয়া: পাখি
অতিথি: পাখি, আপ্যায়ন
খাবার: ঘর, টেবিল, পানি
টেবিল: টেনিস, ফ্যান, ঘড়ি
টেনিস: বল, কোর্ট
বল: খেলা
ফুটবল: খেলা, মাঠ, দল
ক্রিকেট: খেলা, মাঠ, দল, বল
দল: +নেতা
পুতুল: +খেলা, +নাচ
নাচ: +গান, +ঘর
পানি: +ফল
ফল: +মূল
লেবু: চা, +পাতা, +গাছ
দুধ: চা, +ভাত, +দাঁত, +কলা
আদা: চা
গরম: চা, ভাত, মসলা, কাপড়, পানি
ঠান্ডা: পানি, মাথা
মাথা: +ব্যথা, গরম
দাঁত: +ব্যথা
কান: +ফুল, +টুপি, পাতা, +মলা
নাক: +ফুল
কাটা: ঘুড়ি
ঘুড়ি: উৎসব
পিঠা: উৎসব, +পুলি
ভাপা: পিঠা
সকাল: +বেলা
সন্ধ্যা: +বেলা, +তারা
শুক: +তারা
বাতি: +ঘর
মোম: +বাতি, +রং
লাল: বাতি, গোলাপ, চা, +শাক, শাড়ি, মরিচ
গোলাপ: ফুল, +জল, বাগান
শাপলা: ফুল
শাড়ি: +চুড়ি
জামদানি: শাড়ি
কয়লা: +খনি
বাদাম: তেল, গাছ, ভাজা
চিনা: +বাদাম
সরিষা: ফুল, ইলিশ
হলুদ: গুঁড়া, শাড়ি, পাখি
মরিচ: গুঁড়া
বন: +ভোজন, +ফুল, +মোরগ
কাশ: +বন, +ফুল
ঝাউ: +বন
মোরগ: লড়াই, পোলাও
স্কুল: ব্যাগ, +বাস, +ঘর, +মাঠ, ছুটি
"""

EN = """
tennis: court, ball
court: +room, +yard
room: heater, service, key, +mate
bed: +room, +time
bath: +room, +tub
class: +room, +mate
ball: game, +room, +park
game: show
show: +room, +time
sun: +light, +flower, +rise, +set, +screen
light: +house, bulb, year
moon: +light, +walk
day: +light, +dream, +time
flash: +light
dream: house, team, +land
team: +work, +mate
work: +shop, +book, +day
home: +work, +town
house: +work, +boat, +plant
book: +shop, +case, +mark, +worm, +shelf
note: +book, +pad
key: +board, +hole, +ring
board: game, +room
skate: +board
surf: +board
black: +board, +bird, +berry
bird: +house, +cage, +song
song: +book, +bird
love: song, letter, +bird
letter: +box
box: office
lunch: +box, +time, break
tool: +box
sand: +box, +castle, +paper
paper: clip, plane, +work, bag
news: +paper
office: chair, party
post: office, +card, +box
card: +board, game
birthday: card, cake, party
party: game, hat, dress
cake: shop
cup: +cake
pan: +cake
tea: +cup, +pot, +time, +spoon, party
green: tea, +house
pot: +hole
flower: +pot, shop
coffee: pot, shop, table, cup, bean
time: +table, machine, zone
table: tennis, +cloth, +top, +spoon
dinner: table, party
washing: machine
tree: +house, +top
farm: +house, +yard
play: +ground, +time, +room
ground: floor
dance: floor, class
water: +melon, +fall, bottle, park, slide
rain: +water, +bow, +coat, +drop, +forest
forest: fire
fire: truck, +fly, +place, +work, +wood, +ball
camp: +fire, +site
summer: camp, +time
truck: driver, stop
school: bus, bag, day, +yard
bus: driver, stop, ticket
stop: +watch, sign
watch: +dog, +tower
wrist: +watch
sign: +post, language
dog: +house, food
hot: dog, chocolate, water
chocolate: cake, bar
food: court, truck
sea: +food, +horse, +shell, +side, +weed
fast: food, lane
horse: +shoe, +back
race: +horse, car, +track
shoe: +lace, +box, shop
snow: +ball, +flake, +storm, +man
pop: +corn, star, song
corn: +field, +flake
foot: +ball, +print, +step
basket: +ball
star: +fish, +light
movie: star, ticket, night
rock: star
fish: tank, pond, +bowl
gold: +fish, medal, mine
jelly: +fish, bean
bean: bag
hand: +bag, +shake, +writing, +ball
milk: +shake, tooth
tooth: +brush, +paste, +ache, fairy
paint: +brush
hair: +brush, +cut, +style
fairy: tale, light
butter: +fly, +milk
peanut: butter
apple: pie, juice, tree
pine: +apple
orange: juice
juice: +box, bar
christmas: tree, card, dinner
palm: tree
family: tree, name, dinner
name: tag
ice: cream, cube, +berg, skate
cream: cheese
cheese: +cake, +burger
honey: +moon, +bee
bee: +hive
space: +ship, +suit, station
suit: +case
train: station, ticket, track, driver
police: station, car
ship: +wreck, +yard
air: +port, +craft
door: +bell, +step, +way
back: door, +pack, +yard
front: door
yard: sale
bell: tower
bottle: cap, opener
road: map, +side, trip, sign
cross: +road, +word
word: search, game
night: light, +time
video: game, call
phone: call, number, box
mobile: phone
head: +phone, +light, +ache, +line
picnic: basket, table
window: seat, shopping
shopping: bag, cart, list
seat: belt
car: seat, park, key
park: bench
toy: shop, car, box
wheel: +chair
arm: +chair
chair: lift
egg: +shell, +plant
plant: pot
ear: +ring, +phone, +ache
ring: +tone
wind: +mill, +screen
screen: +shot, time
computer: game, screen
"""
