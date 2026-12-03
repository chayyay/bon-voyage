import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type Terrain = "tropical" | "coast" | "alpine" | "desert" | "rainforest" | "savanna" | "arctic" | "urban" | "river" | "steppe" | "highlands" | "island" | "forest" | "lake";
type LandmarkKind =
  | "eiffel" | "tower" | "temple" | "pagoda" | "mountain" | "volcano" | "pyramid" | "dome"
  | "castle" | "fortress" | "bridge" | "beach" | "waterfall" | "mosque" | "opera" | "statue"
  | "windmill" | "cliff" | "ruins" | "forest" | "dam" | "lake" | "harbor" | "church" | "village"
  | "arch" | "monument" | "saltflat" | "canyon" | "crater" | "reef" | "hills" | "fjord"
  | "parliament" | "cathedral" | "island" | "wetland" | "rock" | "bay" | "safari" | "canal"
  | "mangrove" | "glacier" | "baobab" | "cave" | "ziggurat" | "kasbah" | "saltlake"
  | "palace" | "garden" | "yurt" | "oldtown" | "wall" | "colosseum" | "river" | "bamboo" | "terraces";

type SceneSpec = { kind: LandmarkKind; terrain: Terrain; names: string[] };
export type DestinationLandmark = { name: string; region: string; description: string };
export type DestinationSceneDefinition = { terrain: Terrain; landmarks: DestinationLandmark[] };
type Props = { country: string; onSelect: (index: number) => void };

const S = (kind: LandmarkKind, terrain: Terrain, a: string, b: string, c: string, d?: string): SceneSpec => ({
  kind, terrain, names: d ? [a, b, c, d] : [a, b, c],
});

// The country list follows the 177 country/territory features in public/data/countries.geojson.
// Each entry has its own signature landmark and a matching landscape palette.
const countryScenes: Record<string, SceneSpec> = {
  "Fiji": S("beach", "tropical", "Mamanuca Islands", "Coral Lagoon", "Palm-fringed Coast"),
  "United Republic of Tanzania": S("mountain", "savanna", "Mount Kilimanjaro", "Serengeti Plains", "Zanzibar Coast"),
  "Western Sahara": S("canyon", "desert", "Sahara Dunes", "Atlantic Coast", "Desert Oasis"),
  "Canada": S("mountain", "alpine", "Moraine Lake", "Canadian Rockies", "Lake Louise"),
  "United States of America": S("canyon", "desert", "Grand Canyon", "Statue of Liberty", "Golden Gate Bridge"),
  "Kazakhstan": S("canyon", "steppe", "Charyn Canyon", "Kazakh Steppe", "Almaty Mountains"),
  "Uzbekistan": S("dome", "desert", "Registan Square", "Samarkand Domes", "Silk Road"),
  "Papua New Guinea": S("mountain", "rainforest", "Kokoda Highlands", "Tropical Fjords", "Coral Coast"),
  "Indonesia": S("cliff", "tropical", "Nusa Penida", "Bali Beach", "Borobudur"),
  "Argentina": S("glacier", "alpine", "Perito Moreno Glacier", "Patagonia Peaks", "Iguazú Falls"),
  "Chile": S("mountain", "alpine", "Torres del Paine", "Atacama Desert", "Easter Island Moai"),
  "Democratic Republic of the Congo": S("volcano", "rainforest", "Virunga Volcanoes", "Congo Rainforest", "Nyiragongo Crater"),
  "Somalia": S("cliff", "desert", "Laas Geel", "Indian Ocean Coast", "Cal Madow"),
  "Kenya": S("safari", "savanna", "Maasai Mara", "Mount Kenya", "Great Rift Valley"),
  "Sudan": S("pyramid", "desert", "Meroë Pyramids", "Nile River", "Bayuda Desert"),
  "Chad": S("rock", "desert", "Ennedi Plateau", "Sahara Dunes", "Lake Chad"),
  "Haiti": S("fortress", "tropical", "Citadelle Laferrière", "Jacmel Coast", "Kokoye Beach"),
  "Dominican Republic": S("beach", "tropical", "Punta Cana", "Los Haitises", "Colonial Santo Domingo"),
  "Russia": S("cathedral", "alpine", "Saint Basil's Cathedral", "Lake Baikal", "Red Square"),
  "The Bahamas": S("beach", "island", "Exuma Cays", "Pink Sand Beach", "Blue Lagoon"),
  "Falkland Islands": S("harbor", "coast", "Volunteer Point", "Penguin Coast", "Rocky Shore"),
  "Norway": S("fjord", "alpine", "Geirangerfjord", "Lofoten Peaks", "Northern Lights"),
  "Greenland": S("glacier", "arctic", "Ilulissat Icefjord", "Arctic Mountains", "Glacier Coast"),
  "French Southern and Antarctic Lands": S("glacier", "arctic", "Glacier Coast", "Volcanic Islands", "Southern Ocean"),
  "East Timor": S("beach", "tropical", "Atauro Island", "Cristo Rei", "Coral Coast"),
  "South Africa": S("mountain", "savanna", "Table Mountain", "Cape Point", "Boulders Beach"),
  "Lesotho": S("waterfall", "highlands", "Maletsunyane Falls", "Drakensberg", "Mountain Villages"),
  "Mexico": S("temple", "tropical", "Chichén Itzá", "Copper Canyon", "Riviera Maya"),
  "Uruguay": S("village", "coast", "Punta del Este", "Colonia del Sacramento", "Atlantic Coast"),
  "Brazil": S("statue", "tropical", "Christ the Redeemer", "Iguazu Falls", "Copacabana"),
  "Bolivia": S("saltflat", "alpine", "Salar de Uyuni", "Laguna Colorada", "Andes Peaks"),
  "Peru": S("ruins", "alpine", "Machu Picchu", "Sacred Valley", "Rainbow Mountain"),
  "Colombia": S("village", "tropical", "Cartagena Old Town", "Cocora Valley", "Tayrona Coast"),
  "Panama": S("canal", "tropical", "Panama Canal", "San Blas Islands", "Casco Viejo"),
  "Costa Rica": S("volcano", "rainforest", "Arenal Volcano", "Monteverde Cloud Forest", "Manuel Antonio"),
  "Nicaragua": S("volcano", "tropical", "Ometepe Island", "Granada", "Lake Nicaragua"),
  "Honduras": S("ruins", "tropical", "Copán Ruins", "Roatán Reef", "Pico Bonito"),
  "El Salvador": S("volcano", "tropical", "Santa Ana Volcano", "Ruta de las Flores", "Pacific Coast"),
  "Guatemala": S("temple", "rainforest", "Tikal Temples", "Lake Atitlán", "Antigua"),
  "Belize": S("reef", "tropical", "Great Blue Hole", "Barrier Reef", "Mayan Ruins"),
  "Venezuela": S("waterfall", "rainforest", "Angel Falls", "Mount Roraima", "Los Roques"),
  "Guyana": S("waterfall", "rainforest", "Kaieteur Falls", "Iwokrama Rainforest", "Rupununi Savannah"),
  "Suriname": S("forest", "rainforest", "Central Suriname Rainforest", "Paramaribo", "Brownsberg"),
  "France": S("eiffel", "urban", "Eiffel Tower", "Seine Riverside", "Louvre Museum"),
  "Ecuador": S("volcano", "alpine", "Galápagos Islands", "Cotopaxi Volcano", "Quito Old Town"),
  "Puerto Rico": S("fortress", "tropical", "El Morro Fort", "Old San Juan", "El Yunque"),
  "Jamaica": S("waterfall", "tropical", "Dunn's River Falls", "Blue Mountains", "Negril Beach"),
  "Cuba": S("village", "coast", "Havana Malecón", "Viñales Valley", "Trinidad"),
  "Zimbabwe": S("waterfall", "savanna", "Victoria Falls", "Great Zimbabwe", "Matobo Hills"),
  "Botswana": S("wetland", "savanna", "Okavango Delta", "Chobe River", "Makgadikgadi Pans"),
  "Namibia": S("canyon", "desert", "Sossusvlei Dunes", "Deadvlei", "Skeleton Coast"),
  "Senegal": S("monument", "coast", "African Renaissance Monument", "Pink Lake", "Gorée Island"),
  "Mali": S("mosque", "desert", "Great Mosque of Djenné", "Timbuktu", "Niger River"),
  "Mauritania": S("canyon", "desert", "Richat Structure", "Sahara Dunes", "Chinguetti"),
  "Benin": S("village", "tropical", "Ganvié Stilt Village", "Royal Palaces of Abomey", "Pendjari"),
  "Niger": S("mosque", "desert", "Agadez Mosque", "Aïr Mountains", "Sahara Caravan"),
  "Nigeria": S("rock", "tropical", "Zuma Rock", "Olumo Rock", "Lagos Lagoon"),
  "Cameroon": S("mountain", "rainforest", "Mount Cameroon", "Waza Savannah", "Limbe Coast"),
  "Togo": S("village", "tropical", "Koutammakou", "Lake Togo", "Kpalimé Hills"),
  "Ghana": S("castle", "coast", "Cape Coast Castle", "Kakum Canopy", "Kente Village"),
  "Ivory Coast": S("dome", "tropical", "Basilica of Our Lady of Peace", "Grand-Bassam", "Taï Forest"),
  "Guinea": S("mountain", "highlands", "Fouta Djallon Highlands", "Mount Nimba", "Atlantic Coast"),
  "Guinea-Bissau": S("island", "island", "Bijagós Archipelago", "Orango Islands", "Bolama"),
  "Liberia": S("harbor", "coast", "Providence Island", "Sapo Rainforest", "Robertsport Coast"),
  "Sierra Leone": S("beach", "coast", "Tokeh Beach", "Tacugama Forest", "Bunce Island"),
  "Burkina Faso": S("rock", "savanna", "Sindou Peaks", "Loropéni Ruins", "Sahel"),
  "Central African Republic": S("forest", "rainforest", "Dzanga-Sangha Forest", "Chinko Reserve", "Ubangi River"),
  "Republic of the Congo": S("forest", "rainforest", "Odzala Forest", "Brazzaville Basilica", "Atlantic Coast"),
  "Gabon": S("forest", "rainforest", "Loango National Park", "Lopé Forest", "Pongara Coast"),
  "Equatorial Guinea": S("mountain", "tropical", "Pico Basile", "Bioko Coast", "Malabo"),
  "Zambia": S("waterfall", "savanna", "Victoria Falls", "South Luangwa", "Lower Zambezi"),
  "Malawi": S("lake", "tropical", "Lake Malawi", "Mount Mulanje", "Cape Maclear"),
  "Mozambique": S("beach", "coast", "Bazaruto Archipelago", "Ilha de Moçambique", "Tofo Beach"),
  "eSwatini": S("mountain", "savanna", "Sibebe Rock", "Ezulwini Valley", "Mlilwane"),
  "Angola": S("waterfall", "highlands", "Kalandula Falls", "Tundavala Gap", "Namibe Desert"),
  "Burundi": S("lake", "highlands", "Lake Tanganyika", "Kibira Forest", "Gitega Hills"),
  "Israel": S("oldtown", "desert", "Jerusalem Old City", "Dead Sea", "Masada"),
  "Lebanon": S("temple", "coast", "Baalbek Temples", "Jeita Grotto", "Byblos Coast"),
  "Madagascar": S("baobab", "tropical", "Avenue of the Baobabs", "Tsingy Stone Forest", "Nosy Be"),
  "Palestine": S("dome", "desert", "Dome of the Rock", "Bethlehem Old Town", "Jericho Oasis"),
  "Gambia": S("river", "river", "Kunta Kinteh Island", "River Gambia", "Kachikally"),
  "Tunisia": S("arch", "desert", "El Jem Amphitheatre", "Sidi Bou Said", "Sahara Dunes"),
  "Algeria": S("canyon", "desert", "Tassili n'Ajjer", "Sahara Dunes", "Casbah of Algiers"),
  "Jordan": S("rock", "desert", "Petra Treasury", "Wadi Rum", "Dead Sea"),
  "United Arab Emirates": S("tower", "desert", "Burj Khalifa", "Palm Jumeirah", "Desert Dunes"),
  "Qatar": S("dome", "desert", "Museum of Islamic Art", "Doha Skyline", "Desert Coast"),
  "Kuwait": S("tower", "coast", "Kuwait Towers", "Grand Mosque", "Persian Gulf"),
  "Iraq": S("ziggurat", "desert", "Ziggurat of Ur", "Babylon Ruins", "Tigris River"),
  "Oman": S("mosque", "desert", "Sultan Qaboos Mosque", "Wahiba Sands", "Musandam Fjords"),
  "Vanuatu": S("volcano", "island", "Mount Yasur", "Blue Lagoon", "Tanna Coast"),
  "Cambodia": S("temple", "tropical", "Angkor Wat", "Tonlé Sap", "Bayon Temples"),
  "Thailand": S("temple", "tropical", "Wat Arun", "Phi Phi Islands", "Chiang Mai Temples"),
  "Laos": S("waterfall", "rainforest", "Kuang Si Falls", "Luang Prabang", "Mekong River"),
  "Myanmar": S("pagoda", "tropical", "Bagan Pagodas", "Inle Lake", "Shwedagon Pagoda"),
  "Vietnam": S("bay", "coast", "Ha Long Bay", "Hoi An Lantern Town", "Terraced Rice Fields"),
  "North Korea": S("tower", "alpine", "Juche Tower", "Mount Paektu", "Pyongyang"),
  "South Korea": S("palace", "urban", "Gyeongbokgung Palace", "Jeju Island", "Seoul Skyline"),
  "Mongolia": S("yurt", "steppe", "Gobi Desert", "Orkhon Valley", "Ger Camp"),
  "India": S("dome", "tropical", "Taj Mahal", "Jaipur Hawa Mahal", "Kerala Backwaters"),
  "Bangladesh": S("mangrove", "river", "Sundarbans Mangroves", "Cox's Bazar", "Dhaka Mosque"),
  "Bhutan": S("temple", "alpine", "Tiger's Nest Monastery", "Himalayan Peaks", "Punakha Dzong"),
  "Nepal": S("mountain", "alpine", "Mount Everest", "Boudhanath Stupa", "Pokhara Lake"),
  "Pakistan": S("mosque", "alpine", "Faisal Mosque", "Hunza Valley", "K2"),
  "Afghanistan": S("mountain", "alpine", "Bamiyan Valley", "Blue Mosque", "Hindu Kush"),
  "Tajikistan": S("mountain", "alpine", "Pamir Mountains", "Iskanderkul Lake", "Wakhan Valley"),
  "Kyrgyzstan": S("lake", "alpine", "Issyk-Kul Lake", "Ala Archa", "Yurt Meadows"),
  "Turkmenistan": S("crater", "desert", "Darvaza Gas Crater", "Ashgabat", "Karakum Dunes"),
  "Iran": S("arch", "desert", "Naqsh-e Jahan Square", "Persepolis", "Yazd Windcatchers"),
  "Syria": S("ruins", "desert", "Palmyra Ruins", "Umayyad Mosque", "Aleppo Citadel"),
  "Armenia": S("temple", "highlands", "Geghard Monastery", "Mount Ararat", "Lake Sevan"),
  "Sweden": S("village", "alpine", "Gamla Stan", "Stockholm Archipelago", "Northern Lights"),
  "Belarus": S("castle", "forest", "Mir Castle", "Minsk Old Town", "Belovezhskaya Forest"),
  "Ukraine": S("cathedral", "river", "Saint Sophia Cathedral", "Carpathian Mountains", "Odesa Coast"),
  "Poland": S("castle", "alpine", "Wawel Castle", "Kraków Old Town", "Tatra Mountains"),
  "Austria": S("village", "alpine", "Hallstatt Village", "Schönbrunn Palace", "Alpine Lakes"),
  "Hungary": S("parliament", "river", "Budapest Parliament", "Chain Bridge", "Danube River"),
  "Moldova": S("cave", "forest", "Orheiul Vechi", "Mileștii Mici Cellars", "Codru Forest"),
  "Romania": S("castle", "forest", "Bran Castle", "Transfăgărășan Road", "Danube Delta"),
  "Lithuania": S("castle", "lake", "Trakai Island Castle", "Vilnius Old Town", "Curonian Spit"),
  "Latvia": S("village", "forest", "Riga Old Town", "Gauja Valley", "Jūrmala Beach"),
  "Estonia": S("village", "coast", "Tallinn Old Town", "Lahemaa Coast", "Saaremaa Windmills"),
  "Germany": S("castle", "forest", "Neuschwanstein Castle", "Brandenburg Gate", "Black Forest"),
  "Bulgaria": S("temple", "alpine", "Rila Monastery", "Seven Rila Lakes", "Plovdiv Old Town"),
  "Greece": S("temple", "coast", "Acropolis", "Santorini", "Meteora"),
  "Turkey": S("dome", "coast", "Hagia Sophia", "Cappadocia Balloons", "Pamukkale Terraces"),
  "Albania": S("village", "coast", "Berat Old Town", "Albanian Riviera", "Gjirokastër Castle"),
  "Croatia": S("fortress", "coast", "Dubrovnik Walls", "Plitvice Lakes", "Dalmatian Coast"),
  "Switzerland": S("mountain", "alpine", "Matterhorn", "Lauterbrunnen Valley", "Chapel Bridge"),
  "Luxembourg": S("fortress", "forest", "Bock Casemates", "Old Quarter", "Moselle Valley"),
  "Belgium": S("village", "urban", "Grand Place", "Bruges Canals", "Atomium"),
  "Netherlands": S("windmill", "coast", "Kinderdijk Windmills", "Amsterdam Canals", "Tulip Fields"),
  "Portugal": S("tower", "coast", "Belém Tower", "Algarve Coast", "Sintra Palaces"),
  "Spain": S("cathedral", "coast", "Sagrada Família", "Alhambra", "Costa Brava"),
  "Ireland": S("cliff", "coast", "Cliffs of Moher", "Giant's Causeway", "Dublin Castle"),
  "New Caledonia": S("island", "island", "Isle of Pines", "Lagoon", "Coral Reef"),
  "Solomon Islands": S("island", "island", "Marovo Lagoon", "World War II Wrecks", "Tropical Rainforest"),
  "New Zealand": S("fjord", "alpine", "Milford Sound", "Aoraki / Mount Cook", "Hobbiton"),
  "Australia": S("opera", "coast", "Sydney Opera House", "Uluru", "Great Barrier Reef"),
  "Sri Lanka": S("rock", "tropical", "Sigiriya Rock Fortress", "Nine Arch Bridge", "Tea Country"),
  "China": S("wall", "highlands", "Great Wall of China", "Forbidden City", "Zhangjiajie Peaks"),
  "Taiwan": S("tower", "tropical", "Taipei 101", "Taroko Gorge", "Sun Moon Lake"),
  "Italy": S("colosseum", "coast", "Colosseum", "Venice Canals", "Amalfi Coast"),
  "Denmark": S("village", "coast", "Nyhavn", "Rosenborg Castle", "Little Mermaid"),
  "United Kingdom": S("bridge", "urban", "Tower Bridge", "Big Ben", "Scottish Highlands"),
  "Iceland": S("waterfall", "arctic", "Skógafoss", "Reynisfjara", "Kirkjufell"),
  "Azerbaijan": S("tower", "desert", "Flame Towers", "Gobustan Mud Volcanoes", "Baku Old City"),
  "Georgia": S("church", "alpine", "Gergeti Trinity Church", "Caucasus Mountains", "Tbilisi Old Town"),
  "Philippines": S("hills", "tropical", "Chocolate Hills", "Banaue Rice Terraces", "Palawan Lagoons"),
  "Malaysia": S("tower", "tropical", "Petronas Towers", "Batu Caves", "Langkawi Coast"),
  "Brunei": S("mosque", "tropical", "Omar Ali Saifuddien Mosque", "Kampong Ayer", "Ulu Temburong"),
  "Slovenia": S("lake", "alpine", "Lake Bled", "Ljubljana Castle", "Julian Alps"),
  "Finland": S("cathedral", "arctic", "Helsinki Cathedral", "Lapland Forest", "Saimaa Lakes"),
  "Slovakia": S("castle", "alpine", "Bratislava Castle", "High Tatras", "Spiš Castle"),
  "Czechia": S("castle", "urban", "Prague Castle", "Charles Bridge", "Old Town Square"),
  "Eritrea": S("village", "coast", "Asmara Art Deco", "Dahlak Archipelago", "Red Sea Coast"),
  "Japan": S("mountain", "alpine", "Mount Fuji", "Kyoto Pagoda", "Arashiyama Bamboo Grove"),
  "Paraguay": S("dam", "river", "Itaipú Dam", "Jesuit Missions", "Ybycuí Forest"),
  "Yemen": S("village", "desert", "Old Sana'a", "Socotra Dragon Trees", "Shibam"),
  "Saudi Arabia": S("rock", "desert", "AlUla Elephant Rock", "Hegra Tombs", "Red Sea Coast"),
  "Antarctica": S("glacier", "arctic", "Iceberg Coast", "Penguin Colony", "Glacier Mountains"),
  "Northern Cyprus": S("harbor", "coast", "Kyrenia Harbour", "Bellapais Abbey", "Golden Beach"),
  "Cyprus": S("beach", "coast", "Petra tou Romiou", "Paphos Mosaics", "Troodos Mountains"),
  "Morocco": S("kasbah", "desert", "Aït Benhaddou", "Chefchaouen", "Sahara Dunes"),
  "Egypt": S("pyramid", "desert", "Pyramids of Giza", "Nile River", "Abu Simbel"),
  "Libya": S("ruins", "desert", "Leptis Magna", "Sahara Oasis", "Tripoli Old City"),
  "Ethiopia": S("church", "highlands", "Lalibela Rock Churches", "Simien Mountains", "Danakil Depression"),
  "Djibouti": S("saltlake", "desert", "Lake Assal", "Lac Abbé", "Gulf of Tadjoura"),
  "Somaliland": S("cliff", "desert", "Laas Geel", "Berbera Coast", "Cal Madow"),
  "Uganda": S("forest", "rainforest", "Bwindi Forest", "Murchison Falls", "Rwenzori Mountains"),
  "Rwanda": S("volcano", "rainforest", "Volcanoes National Park", "Lake Kivu", "Nyungwe Forest"),
  "Bosnia and Herzegovina": S("bridge", "alpine", "Stari Most", "Sarajevo Old Town", "Kravica Falls"),
  "North Macedonia": S("lake", "alpine", "Lake Ohrid", "Matka Canyon", "Skopje Stone Bridge"),
  "Republic of Serbia": S("fortress", "river", "Belgrade Fortress", "Tara National Park", "Novi Sad"),
  "Montenegro": S("bay", "coast", "Bay of Kotor", "Durmitor Peaks", "Sveti Stefan"),
  "Kosovo": S("village", "alpine", "Prizren Old Town", "Rugova Canyon", "Visoki Dečani"),
  "Trinidad and Tobago": S("beach", "tropical", "Maracas Bay", "Pitch Lake", "Tobago Reef"),
  "South Sudan": S("wetland", "savanna", "Sudd Wetlands", "Boma National Park", "White Nile"),
};

const palettes: Record<Terrain, { sky: string; ground: string; base: string; water: string; hill: string; rock: string; foliage: string; accent: string }> = {
  tropical: { sky: "#dceef0", ground: "#e6d5ad", base: "#b9a582", water: "#73c6ca", hill: "#a8c49a", rock: "#a98c70", foliage: "#4f9876", accent: "#e8a17e" },
  coast: { sky: "#deedf0", ground: "#e7d8bc", base: "#b8a68e", water: "#79c6d0", hill: "#a7bd9c", rock: "#9b9e91", foliage: "#6e967c", accent: "#e4a18c" },
  alpine: { sky: "#e0edf3", ground: "#d9d9cd", base: "#a9ada5", water: "#82c6d4", hill: "#a9c0b0", rock: "#8d9b9c", foliage: "#668c78", accent: "#f1eee4" },
  desert: { sky: "#f1e7d4", ground: "#e7cda2", base: "#b58d63", water: "#9cc9c5", hill: "#d6b27c", rock: "#a77d58", foliage: "#829b68", accent: "#c77e60" },
  rainforest: { sky: "#dcece7", ground: "#b7c69d", base: "#887c61", water: "#70bdb5", hill: "#8eaf85", rock: "#7e8b71", foliage: "#4d886a", accent: "#e3b27b" },
  savanna: { sky: "#f0e8d4", ground: "#dfc995", base: "#aa8b61", water: "#8cc4c4", hill: "#b4bd83", rock: "#a78b6c", foliage: "#82975e", accent: "#d58c68" },
  arctic: { sky: "#e4f0f5", ground: "#e5e8e4", base: "#9caeb7", water: "#8fcbd8", hill: "#d2e0e1", rock: "#9aaeb5", foliage: "#7b9b91", accent: "#f6f6ef" },
  urban: { sky: "#e2edf1", ground: "#e6dcc8", base: "#b7a78e", water: "#8bc6cf", hill: "#b5c5a9", rock: "#a99d8d", foliage: "#789777", accent: "#c88b7b" },
  river: { sky: "#e0edf0", ground: "#d8d5bd", base: "#9f977f", water: "#75c2cf", hill: "#a9c19b", rock: "#a29378", foliage: "#719373", accent: "#d99a78" },
  steppe: { sky: "#e9ebdf", ground: "#d9c99e", base: "#aa9877", water: "#8fc4c9", hill: "#b8bf93", rock: "#a88e6b", foliage: "#87986c", accent: "#d4a16f" },
  highlands: { sky: "#e1edf0", ground: "#d7d8c7", base: "#a69c82", water: "#83c5ce", hill: "#a9bd9e", rock: "#8e9989", foliage: "#708f72", accent: "#dca17d" },
  island: { sky: "#dceef1", ground: "#e8d6aa", base: "#bca27d", water: "#72c5ce", hill: "#a8c59a", rock: "#a98a69", foliage: "#4e9775", accent: "#e8a17e" },
  forest: { sky: "#e0ece4", ground: "#b8c99f", base: "#8d876e", water: "#83c6c5", hill: "#9fb990", rock: "#8b8d78", foliage: "#557f62", accent: "#d5a27b" },
  lake: { sky: "#e0edf2", ground: "#d7d9c8", base: "#a6a894", water: "#78c5d2", hill: "#a8c19f", rock: "#929f99", foliage: "#718e78", accent: "#e3b18c" },
};

function mat(color: string, roughness = 0.88, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function addBox(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string, roughness = 0.88) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness));
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function addCylinder(parent: THREE.Group, x: number, y: number, z: number, top: number, bottom: number, h: number, color: string, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, segments), mat(color));
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function addCone(parent: THREE.Group, x: number, y: number, z: number, radius: number, height: number, color: string, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, height, segments), mat(color));
  mesh.position.set(x, y + height / 2, z);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function addSphere(parent: THREE.Group, x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, roughness = 0.9) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mat(color, roughness));
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function addBeam(parent: THREE.Group, start: THREE.Vector3, end: THREE.Vector3, radius: number, color: string) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 7), mat(color, 0.72, 0.12));
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true; parent.add(mesh); return mesh;
}
function addPine(parent: THREE.Group, x: number, z: number, scale: number, color: string) {
  addCylinder(parent, x, 0, z, 0.045 * scale, 0.065 * scale, 0.34 * scale, "#92775c", 7);
  addCone(parent, x, 0.18 * scale, z, 0.24 * scale, 0.48 * scale, color, 7);
  addCone(parent, x, 0.43 * scale, z, 0.18 * scale, 0.42 * scale, color, 7);
}
function addPalm(parent: THREE.Group, x: number, z: number, scale: number, foliage: string) {
  const root = new THREE.Vector3(x, 0.05, z);
  const crown = new THREE.Vector3(x + 0.12 * scale, 1.12 * scale, z);
  addBeam(parent, root, crown, 0.075 * scale, "#987653");
  addSphere(parent, crown.x, crown.y, crown.z, 0.13 * scale, 0.12 * scale, 0.13 * scale, "#8caa72");
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    const tip = new THREE.Vector3(crown.x + Math.cos(angle) * 0.72 * scale, crown.y - (i % 2) * 0.16 * scale, crown.z + Math.sin(angle) * 0.58 * scale);
    addBeam(parent, crown, tip, 0.035 * scale, foliage);
    addCone(parent, tip.x, tip.y - 0.12 * scale, tip.z, 0.10 * scale, 0.23 * scale, foliage, 5);
  }
}
function addHouse(parent: THREE.Group, x: number, z: number, scale: number, wall: string, roof: string) {
  addBox(parent, x, 0, z, 0.62 * scale, 0.58 * scale, 0.55 * scale, wall);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.48 * scale, 0.34 * scale, 4), mat(roof));
  top.position.set(x, 0.74 * scale, z); top.rotation.y = Math.PI / 4; top.castShadow = true; parent.add(top);
  addBox(parent, x, 0.16 * scale, z + 0.282 * scale, 0.13 * scale, 0.25 * scale, 0.018 * scale, "#7a7467");
}
function addCloud(parent: THREE.Group, x: number, y: number, z: number, scale: number) {
  addSphere(parent, x, y, z, 0.5 * scale, 0.16 * scale, 0.24 * scale, "#fffdf5");
  addSphere(parent, x + 0.32 * scale, y + 0.08 * scale, z, 0.34 * scale, 0.18 * scale, 0.22 * scale, "#fffdf5");
  addSphere(parent, x - 0.3 * scale, y + 0.02 * scale, z, 0.28 * scale, 0.14 * scale, 0.2 * scale, "#fffdf5");
}

function buildEiffel(parent: THREE.Group, color: string) {
  const top = new THREE.Vector3(0, 2.5, 0);
  const feet = [[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]];
  feet.forEach(([x, z]) => addBeam(parent, new THREE.Vector3(x, 0.08, z), top, 0.055, color));
  [0.48, 1.08, 1.62, 2.08].forEach((y, index) => {
    const width = 0.72 - index * 0.14;
    addBeam(parent, new THREE.Vector3(-width, y, -0.52 + index * 0.1), new THREE.Vector3(width, y, -0.52 + index * 0.1), 0.045, color);
    addBeam(parent, new THREE.Vector3(-width, y, 0.52 - index * 0.1), new THREE.Vector3(width, y, 0.52 - index * 0.1), 0.045, color);
    addBeam(parent, new THREE.Vector3(-width, y, -0.52 + index * 0.1), new THREE.Vector3(-width, y, 0.52 - index * 0.1), 0.04, color);
    addBeam(parent, new THREE.Vector3(width, y, -0.52 + index * 0.1), new THREE.Vector3(width, y, 0.52 - index * 0.1), 0.04, color);
  });
  for (let side = -1; side <= 1; side += 2) {
    addBeam(parent, new THREE.Vector3(side * 0.55, 0.55, -0.5), new THREE.Vector3(-side * 0.25, 1.12, -0.4), 0.028, color);
    addBeam(parent, new THREE.Vector3(-side * 0.55, 0.55, 0.5), new THREE.Vector3(side * 0.25, 1.12, 0.4), 0.028, color);
    addBeam(parent, new THREE.Vector3(side * 0.38, 1.2, -0.38), new THREE.Vector3(-side * 0.12, 1.72, -0.28), 0.025, color);
  }
  addBox(parent, 0, 0.02, 0, 1.9, 0.09, 1.45, "#d7c3a0");
  addCone(parent, 0, 2.42, 0, 0.07, 0.25, color, 5);
}
function buildTower(parent: THREE.Group, palette: typeof palettes[Terrain]) {
  addBox(parent, 0, 0, 0, 1.1, 0.18, 0.9, palette.rock);
  const tiers = [
    [0.94, 0.52, 0.76, 0.7], [0.72, 0.62, 0.6, 0.62], [0.52, 0.7, 0.42, 0.55],
    [0.36, 0.78, 0.3, 0.48], [0.23, 0.62, 0.2, 0.38],
  ];
  tiers.forEach(([w, h, d, y], index) => {
    addBox(parent, 0, y, 0, w, h, d, index % 2 ? "#a9b7b4" : "#6f8990");
    addBox(parent, 0, y + h * 0.72, 0, w + 0.05, 0.035, d + 0.05, "#e5d7b7");
  });
  addCylinder(parent, 0, 3.45, 0, 0.025, 0.045, 0.42, "#6f8990", 8);
}
function buildPagoda(parent: THREE.Group, roof: string, wall: string) {
  for (let i = 0; i < 4; i++) {
    const y = i * 0.48;
    const width = 1.18 - i * 0.19;
    addBox(parent, 0, y, 0, width * 0.62, 0.34, width * 0.62, wall);
    const eave = new THREE.Mesh(new THREE.ConeGeometry(width * 0.88, 0.28, 4), mat(roof));
    eave.position.set(0, y + 0.38, 0); eave.rotation.y = Math.PI / 4; eave.scale.y = 0.5; eave.castShadow = true; parent.add(eave);
    addBox(parent, 0, y + 0.48, 0, width * 0.12, 0.1, width * 0.12, "#a77e56");
  }
  addCylinder(parent, 0, 2.25, 0, 0.025, 0.04, 0.55, "#b78e58", 7);
}
function buildTemple(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.7, 0.16, 1.35, palette.rock);
  addBox(parent, 0, 0.16, 0, 1.3, 0.74, 1.02, "#d8bd91");
  for (let x = -0.48; x <= 0.49; x += 0.32) {
    addCylinder(parent, x, 0.2, 0.54, 0.055, 0.065, 0.68, "#f3e5c9", 10);
    addCylinder(parent, x, 0.2, -0.54, 0.055, 0.065, 0.68, "#f3e5c9", 10);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.46, 4), mat("#b98962"));
  roof.position.set(0, 1.1, 0); roof.rotation.y = Math.PI / 4; roof.scale.y = 0.55; roof.castShadow = true; parent.add(roof);
  addBox(parent, 0, 0.05, 0.95, 1.45, 0.1, 0.42, "#c6a77c");
}
function buildMountain(parent: THREE.Group, palette: typeof palettes[T]) {
  addCone(parent, 0, 0, 0, 1.18, 2.35, palette.rock, 7);
  addCone(parent, -0.82, 0, -0.24, 0.72, 1.42, palette.hill, 7);
  addCone(parent, 0.88, 0, -0.28, 0.66, 1.25, palette.rock, 7);
  addCone(parent, 0, 1.55, 0, 0.42, 0.82, palette.accent, 7);
  addCone(parent, -0.82, 0.88, -0.24, 0.24, 0.48, "#f5f2e9", 7);
}
function buildVolcano(parent: THREE.Group, palette: typeof palettes[T]) {
  addCone(parent, 0, 0, 0, 1.18, 1.95, palette.rock, 9);
  addCylinder(parent, 0, 1.78, 0, 0.24, 0.35, 0.08, "#6b6258", 10);
  addCone(parent, -0.05, 1.82, 0, 0.18, 0.16, "#d6b69b", 8);
  addCloud(parent, 0.22, 2.25, 0, 0.5);
  addCloud(parent, 0.42, 2.55, -0.02, 0.35);
}
function buildPyramid(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 2.15, 0.12, 1.85, "#c69e70");
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.95, 4), mat("#d8b77e"));
  pyramid.position.set(0, 1.08, 0); pyramid.rotation.y = Math.PI / 4; pyramid.castShadow = true; parent.add(pyramid);
  addBox(parent, 0.34, 0.04, 0.94, 0.28, 0.34, 0.05, "#8e7358");
}
function buildDome(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.8, 0.92, 1.3, "#e9dfca");
  for (let x = -0.62; x <= 0.63; x += 0.42) addBox(parent, x, 0.15, 0.67, 0.16, 0.46, 0.035, "#7899a2");
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat("#8baab1"));
  dome.position.set(0, 0.92, 0); dome.castShadow = true; parent.add(dome);
  addCylinder(parent, 0, 1.48, 0, 0.025, 0.035, 0.16, "#c6a36f", 8);
  void palette;
}
function buildMosque(parent: THREE.Group, palette: typeof palettes[T]) {
  buildDome(parent, palette);
  [-0.82, 0.82].forEach(x => {
    addCylinder(parent, x, 0, 0.18, 0.09, 0.14, 1.75, "#e9dfca", 10);
    addCone(parent, x, 1.72, 0.18, 0.16, 0.34, "#7396a0", 8);
    addBox(parent, x, 0.65, 0.18, 0.24, 0.05, 0.24, "#d3bd99");
  });
}
function buildCastle(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.65, 1.15, 1.2, "#d7c4a5");
  addBox(parent, 0, 1.05, 0, 1.9, 0.16, 1.4, "#b79a76");
  [[-0.72, -0.52], [0.72, -0.52], [-0.72, 0.52], [0.72, 0.52]].forEach(([x, z]) => {
    addCylinder(parent, x, 0.55, z, 0.16, 0.2, 1.0, "#d9c7aa", 10);
    addCone(parent, x, 1.48, z, 0.25, 0.48, palette.accent, 8);
  });
  addBox(parent, 0, 0, 0.64, 0.32, 0.66, 0.06, "#7b7c78");
}
function buildBridge(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.88, 0, 2.7, 0.14, 0.35, "#d8c5a7");
  [-1.05, 1.05].forEach(x => {
    addBox(parent, x, 0.92, 0, 0.16, 0.86, 0.18, "#9b9b8c");
    addCone(parent, x, 1.72, 0, 0.15, 0.25, palette.accent, 4);
  });
  const arch1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 8, 24, Math.PI), mat("#b5a28a"));
  arch1.position.set(0, 0.16, 0.02); arch1.castShadow = true; parent.add(arch1);
  addBeam(parent, new THREE.Vector3(-1.3, 0.95, 0), new THREE.Vector3(-0.7, 1.6, 0), 0.025, "#8a9896");
  addBeam(parent, new THREE.Vector3(1.3, 0.95, 0), new THREE.Vector3(0.7, 1.6, 0), 0.025, "#8a9896");
  void palette;
}
function buildBeach(parent: THREE.Group, palette: typeof palettes[T]) {
  addPalm(parent, -0.7, 0.1, 1.0, palette.foliage);
  addPalm(parent, 0.9, -0.35, 0.76, palette.foliage);
  addBox(parent, -0.1, 0.05, 0.72, 0.9, 0.12, 0.42, "#e9d6ad");
  addCone(parent, -0.1, 0.18, 0.72, 0.68, 0.34, "#d6a27c", 5);
  addSphere(parent, 1.55, 0.22, 0.72, 0.48, 0.1, 0.25, palette.water, 0.35);
}
function buildWaterfall(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.2, -0.12, 1.75, 1.28, 0.68, palette.rock);
  addBox(parent, 0.35, 0.28, 0.25, 0.42, 1.1, 0.08, palette.water, 0.35);
  addBox(parent, 0.35, 0.05, 0.8, 1.4, 0.14, 0.7, palette.water, 0.35);
  addSphere(parent, -0.8, 0.22, 0.58, 0.38, 0.13, 0.3, palette.water, 0.3);
  addPine(parent, -0.92, -0.55, 0.75, palette.foliage);
  addPine(parent, 1.02, -0.55, 0.62, palette.foliage);
}
function buildOpera(parent: THREE.Group) {
  addBox(parent, 0, 0, 0, 2.2, 0.28, 1.45, "#fff9e9");
  for (let i = 0; i < 3; i++) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.92 - i * 0.13, 24, 16, 0, Math.PI * 1.1, 0, Math.PI / 2), mat("#fffaf0", 0.62));
    shell.position.set(-0.52 + i * 0.48, 0.2, -0.1 + i * 0.16);
    shell.rotation.z = -0.18 + i * 0.12; shell.scale.set(1.05, 0.72, 0.65); shell.castShadow = true; parent.add(shell);
  }
}
function buildStatue(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.05, 0.42, 0.92, "#c4b092");
  addBox(parent, 0, 0.42, 0, 0.74, 1.1, 0.64, "#8b9b91");
  addCylinder(parent, 0, 1.48, 0, 0.2, 0.22, 0.38, "#88a096", 10);
  addSphere(parent, 0, 2.02, 0, 0.22, 0.25, 0.22, "#91a69a");
  addBeam(parent, new THREE.Vector3(-0.08, 1.45, 0), new THREE.Vector3(-0.68, 1.92, 0), 0.09, "#91a69a");
  addBeam(parent, new THREE.Vector3(0.08, 1.45, 0), new THREE.Vector3(0.64, 1.8, 0), 0.09, "#91a69a");
  addCone(parent, 0.67, 1.73, 0, 0.08, 0.28, palette.accent, 5);
}
function buildWindmill(parent: THREE.Group, palette: typeof palettes[T]) {
  addCylinder(parent, 0, 0, 0, 0.28, 0.46, 1.38, "#e7d8bc", 8);
  addCone(parent, 0, 1.32, 0, 0.32, 0.34, "#a96f5c", 8);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4;
    const end = new THREE.Vector3(Math.cos(angle) * 0.95, 1.52 + Math.sin(angle) * 0.95, 0.08);
    addBeam(parent, new THREE.Vector3(0, 1.52, 0.08), end, 0.055, "#f5edda");
  }
  addSphere(parent, 0, 1.52, 0.08, 0.12, 0.12, 0.12, palette.accent);
}
function buildCliff(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, -0.55, 0, -0.1, 0.95, 1.7, 1.0, palette.rock);
  addBox(parent, 0.38, 0, -0.05, 0.78, 1.05, 0.9, palette.hill);
  addBox(parent, 0.6, 0.03, 0.72, 1.5, 0.13, 0.58, palette.water, 0.35);
  addPine(parent, -0.95, 0.68, 0.6, palette.foliage);
}
function buildRuins(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.9, 0.15, 1.25, palette.rock);
  for (let x = -0.68; x <= 0.69; x += 0.45) {
    addCylinder(parent, x, 0.15, 0.42, 0.09, 0.11, 1.05, "#e6d7b8", 12);
    addCylinder(parent, x, 0.15, -0.42, 0.09, 0.11, 1.05, "#e6d7b8", 12);
  }
  addBox(parent, 0, 1.17, 0, 1.95, 0.18, 1.22, "#c9b18c");
  addCone(parent, 0, 1.32, 0, 1.08, 0.32, "#c9b18c", 4);
  void palette;
}
function buildForest(parent: THREE.Group, palette: typeof palettes[T]) {
  [[-0.8, -0.2, 0.9], [0, -0.42, 1.1], [0.82, -0.12, 0.78], [-0.45, 0.65, 0.68], [0.7, 0.65, 0.72]].forEach(([x, z, s]) => addPine(parent, x, z, s, palette.foliage));
  addBox(parent, 0, 0, 0.92, 0.58, 0.46, 0.48, "#b88e68");
}
function buildDam(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.18, 0, 2.3, 1.05, 0.34, "#c9c7b6");
  addBox(parent, 0, 0.08, -0.55, 2.65, 0.1, 0.88, palette.water, 0.32);
  addBox(parent, 0, 0.06, 0.65, 2.7, 0.12, 0.72, palette.water, 0.32);
  for (let x = -0.8; x <= 0.81; x += 0.8) addBox(parent, x, 0.3, 0.2, 0.12, 0.68, 0.1, "#e9e4d6");
}
function buildLake(parent: THREE.Group, palette: typeof palettes[T]) {
  addSphere(parent, 0, 0.08, 0.28, 1.55, 0.12, 1.0, palette.water, 0.3);
  addCone(parent, -0.85, 0.08, -0.7, 0.72, 1.38, palette.rock, 7);
  addCone(parent, 0.72, 0.08, -0.82, 0.86, 1.62, palette.hill, 7);
  addHouse(parent, 0.95, 0.58, 0.75, "#e8dfcb", "#8a9b91");
}
function buildHarbor(parent: THREE.Group, palette: typeof palettes[T]) {
  addCylinder(parent, -0.55, 0, -0.1, 0.2, 0.31, 1.5, "#f3e9d4", 10);
  addCylinder(parent, -0.55, 1.45, -0.1, 0.22, 0.22, 0.16, "#d68d72", 10);
  addCone(parent, -0.55, 1.58, -0.1, 0.28, 0.32, "#657e87", 8);
  addBox(parent, 0.95, 0.08, 0.42, 1.05, 0.16, 0.32, "#a8795b");
  addCone(parent, 0.95, 0.23, 0.42, 0.38, 0.72, "#f8f0df", 3);
  addSphere(parent, 0.15, 0.09, 0.88, 1.35, 0.08, 0.35, palette.water, 0.3);
}
function buildChurch(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.35, 1.05, 0.95, "#e8dfca");
  addBox(parent, 0, 1.0, 0, 1.55, 0.18, 1.08, "#b6a28a");
  addCone(parent, 0, 1.14, 0, 0.84, 0.65, "#8b9e9c", 4);
  addCylinder(parent, -0.55, 0, 0.1, 0.1, 0.14, 1.65, "#e7deca", 8);
  addCone(parent, -0.55, 1.62, 0.1, 0.18, 0.48, palette.accent, 4);
  addBox(parent, 0, 0.22, 0.49, 0.2, 0.46, 0.04, "#7c9aa0");
}
function buildVillage(parent: THREE.Group, palette: typeof palettes[T]) {
  addHouse(parent, -0.72, 0.1, 1.05, "#f0e0c6", palette.accent);
  addHouse(parent, 0.12, -0.38, 0.84, "#e7d4b8", "#8d9c91");
  addHouse(parent, 0.92, 0.35, 0.76, "#f2e7d3", "#b97968");
  addPine(parent, -1.12, -0.72, 0.56, palette.foliage);
}
function buildArch(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.8, 0.18, 0.62, palette.rock);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.16, 10, 28, Math.PI), mat("#d6c09b"));
  ring.position.set(0, 0.82, 0); ring.castShadow = true; parent.add(ring);
  addBox(parent, -0.72, 0, 0, 0.32, 0.85, 0.42, "#d6c09b");
  addBox(parent, 0.72, 0, 0, 0.32, 0.85, 0.42, "#d6c09b");
  void palette;
}
function buildMonument(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.15, 0.22, 1.0, palette.rock);
  addBox(parent, 0, 0.22, 0, 0.62, 1.65, 0.58, "#c9b18d");
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.8, 4), mat("#d7c09b"));
  tip.position.set(0, 1.95, 0); tip.rotation.y = Math.PI / 4; tip.castShadow = true; parent.add(tip);
}
function buildSaltflat(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, -0.72, 0.05, 0.05, 1.1, 0.035, 1.1, "#d7e4df", 0.22);
  addBox(parent, 0.58, 0.05, -0.18, 1.25, 0.035, 0.82, "#e7e9de", 0.2);
  addSphere(parent, 0, 0.08, 0.92, 1.4, 0.045, 0.38, palette.water, 0.18);
  addCone(parent, -1.25, 0.05, -0.7, 0.58, 0.82, palette.rock, 7);
  addCone(parent, 1.25, 0.05, -0.82, 0.48, 0.7, palette.hill, 7);
}
function buildCanyon(parent: THREE.Group, palette: typeof palettes[T]) {
  for (let i = 0; i < 5; i++) {
    const x = -1.15 + i * 0.58;
    addBox(parent, x, 0, -0.18 + (i % 2) * 0.22, 0.62, 1.1 + (i % 3) * 0.35, 0.9, i % 2 ? palette.rock : palette.hill);
  }
  addBox(parent, 0, 0.05, 0.72, 2.3, 0.08, 0.42, palette.water, 0.32);
}
function buildCrater(parent: THREE.Group, palette: typeof palettes[T]) {
  addCone(parent, 0, 0, 0, 1.25, 1.5, palette.rock, 9);
  addCylinder(parent, 0, 1.35, 0, 0.34, 0.46, 0.08, "#5f625c", 12);
  addSphere(parent, 0.18, 1.63, 0, 0.38, 0.18, 0.34, "#e7c9a3");
}
function buildReef(parent: THREE.Group, palette: typeof palettes[T]) {
  addSphere(parent, 0, 0.08, 0.25, 1.5, 0.1, 0.95, palette.water, 0.25);
  for (let i = 0; i < 7; i++) {
    const x = -1.1 + (i % 4) * 0.68;
    const z = -0.55 + Math.floor(i / 4) * 0.75;
    addCylinder(parent, x, 0.08, z, 0.09, 0.13, 0.36 + (i % 3) * 0.14, i % 2 ? "#e49a85" : "#d5a36e", 7);
    addSphere(parent, x, 0.38 + (i % 3) * 0.1, z, 0.18, 0.14, 0.16, i % 2 ? "#e6b0a1" : "#e1c78d");
  }
}
function buildHills(parent: THREE.Group, palette: typeof palettes[T]) {
  addSphere(parent, -0.8, 0.42, -0.25, 1.15, 0.72, 0.9, palette.hill);
  addSphere(parent, 0.8, 0.3, 0.25, 0.95, 0.55, 0.82, "#a6c29a");
  addSphere(parent, 0.1, 0.15, 0.92, 0.65, 0.3, 0.55, palette.foliage);
}
function buildFjord(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, -1.05, 0.05, -0.1, 0.82, 2.0, 1.1, palette.rock);
  addBox(parent, 1.0, 0.05, -0.1, 0.82, 1.72, 1.1, palette.hill);
  addBox(parent, 0, 0.05, 0.75, 1.4, 0.08, 1.25, palette.water, 0.28);
  addCone(parent, -1.05, 1.45, -0.1, 0.45, 0.75, "#f5f3ec", 7);
  addCone(parent, 1.0, 1.18, -0.1, 0.38, 0.65, "#f5f3ec", 7);
}
function buildParliament(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 2.15, 0.85, 1.0, "#e8dfcb");
  addBox(parent, 0, 0.82, 0, 2.3, 0.14, 1.12, "#c7b294");
  for (let x = -0.78; x <= 0.79; x += 0.38) addCylinder(parent, x, 0.1, 0.54, 0.045, 0.055, 0.68, "#f5eddb", 10);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#8da7a6"));
  dome.position.set(0, 0.96, 0); dome.castShadow = true; parent.add(dome);
  addCone(parent, 0, 1.42, 0, 0.08, 0.22, palette.accent, 6);
}
function buildWetland(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.04, 0.42, 2.4, 0.08, 1.5, palette.water, 0.28);
  for (let i = 0; i < 9; i++) {
    const x = -1.1 + (i % 5) * 0.52, z = -0.45 + Math.floor(i / 5) * 0.75;
    addBeam(parent, new THREE.Vector3(x, 0.08, z), new THREE.Vector3(x + 0.06, 0.7 + (i % 3) * 0.1, z), 0.025, palette.foliage);
    addSphere(parent, x + 0.06, 0.72 + (i % 3) * 0.1, z, 0.08, 0.06, 0.08, "#d0b57e");
  }
}
function buildRock(parent: THREE.Group, palette: typeof palettes[T]) {
  addSphere(parent, -0.2, 0.85, 0, 0.9, 1.15, 0.8, palette.rock);
  addSphere(parent, 0.82, 0.5, -0.25, 0.55, 0.72, 0.62, palette.hill);
  addSphere(parent, -1.0, 0.32, 0.5, 0.46, 0.5, 0.42, "#b8a080");
}
function buildSafari(parent: THREE.Group, palette: typeof palettes[T]) {
  addBeam(parent, new THREE.Vector3(-0.8, 0, -0.25), new THREE.Vector3(-0.72, 1.55, -0.25), 0.11, "#8b7655");
  addBeam(parent, new THREE.Vector3(-0.72, 1.25, -0.25), new THREE.Vector3(-1.2, 1.62, -0.25), 0.06, "#8b7655");
  addSphere(parent, -0.72, 1.68, -0.25, 0.65, 0.18, 0.58, "#6d8657");
  addSphere(parent, 0.7, 0.35, 0.2, 0.48, 0.3, 0.35, "#d0a36f");
  addBeam(parent, new THREE.Vector3(0.8, 0.42, 0.2), new THREE.Vector3(1.02, 0.92, 0.2), 0.07, "#d0a36f");
  addSphere(parent, 1.04, 0.98, 0.2, 0.15, 0.13, 0.14, "#d0a36f");
  void palette;
}
function buildCanal(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.03, 0.25, 2.7, 0.08, 1.35, palette.water, 0.25);
  addHouse(parent, -1.0, -0.58, 0.72, "#e7d6bd", "#b77c6c");
  addHouse(parent, 0.92, -0.58, 0.72, "#e9dfcb", "#6f8e91");
  const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 20, Math.PI), mat("#e8d7b8"));
  bridge.position.set(0, 0.2, 0.08); parent.add(bridge);
}
function buildRiver(parent: THREE.Group, palette: typeof palettes[T]) {
  const nearBend = addBox(parent, -0.62, 0.025, 0.34, 1.35, 0.075, 0.72, palette.water, 0.28);
  nearBend.rotation.y = -0.24;
  const farBend = addBox(parent, 0.55, 0.025, -0.18, 1.35, 0.075, 0.68, palette.water, 0.28);
  farBend.rotation.y = 0.28;
  addBox(parent, -0.65, 0.08, -0.18, 1.3, 0.12, 0.18, palette.hill);
  addBox(parent, 0.65, 0.08, 0.42, 1.3, 0.12, 0.18, palette.rock);
  for (let i = 0; i < 6; i++) {
    const x = -1.2 + i * 0.46;
    addSphere(parent, x, 0.14, i % 2 ? -0.58 : 0.92, 0.16, 0.12, 0.14, palette.rock);
  }
}

function buildBamboo(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 2.5, 0.08, 1.45, palette.ground);
  for (let i = 0; i < 7; i++) {
    const x = -1.02 + (i % 4) * 0.66;
    const z = -0.42 + Math.floor(i / 4) * 0.72;
    const height = 1.45 + (i % 3) * 0.2;
    addCylinder(parent, x, 0.06, z, 0.045, 0.06, height, i % 2 ? "#78966d" : "#64865f", 8);
    for (let y = 0.42; y < height; y += 0.38) {
      addCylinder(parent, x, y, z, 0.064, 0.064, 0.035, "#b7b17c", 8);
    }
    const crown = new THREE.Vector3(x, height + 0.02, z);
    for (let j = 0; j < 4; j++) {
      const angle = j * Math.PI / 2 + i * 0.35;
      const tip = new THREE.Vector3(x + Math.cos(angle) * 0.48, height - 0.12 + (j % 2) * 0.16, z + Math.sin(angle) * 0.38);
      addBeam(parent, crown, tip, 0.025, palette.foliage);
      addSphere(parent, tip.x, tip.y, tip.z, 0.22, 0.055, 0.11, palette.foliage);
    }
  }
}

function buildTerraces(parent: THREE.Group, palette: typeof palettes[T]) {
  for (let row = 0; row < 4; row++) {
    const width = 2.55 - row * 0.34;
    const z = -0.58 + row * 0.38;
    const y = row * 0.17;
    addBox(parent, 0, y, z, width, 0.18, 0.56, row % 2 ? "#a6b47f" : "#91a978");
    addBox(parent, 0, y + 0.16, z + 0.27, width, 0.07, 0.07, palette.rock);
    for (let x = -width / 2 + 0.18; x < width / 2; x += 0.3) {
      addBeam(
        parent,
        new THREE.Vector3(x, y + 0.2, z - 0.12),
        new THREE.Vector3(x + 0.035, y + 0.39, z - 0.12),
        0.018,
        palette.foliage,
      );
    }
  }
  addBox(parent, 0, 0.02, 0.95, 2.55, 0.08, 0.24, palette.water, 0.3);
}

function buildWall(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, -0.08, 2.75, 0.62, 0.34, palette.rock);
  addBox(parent, 0, 0.61, -0.08, 2.85, 0.12, 0.42, "#c4b08d");
  for (let i = 0; i < 9; i++) {
    const x = -1.22 + i * 0.305;
    addBox(parent, x, 0.73, -0.08, 0.16, 0.16, 0.42, "#d4c19e");
  }
  for (const x of [-1.22, 1.22]) {
    addBox(parent, x, 0, -0.08, 0.42, 1.05, 0.5, palette.rock);
    addBox(parent, x, 1.04, -0.08, 0.5, 0.12, 0.58, "#c4b08d");
    addCone(parent, x, 1.15, -0.08, 0.28, 0.34, palette.accent, 4);
  }
}

function buildColosseum(parent: THREE.Group) {
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.16, 0.92, 28, 1, true),
    mat("#d8c4a3"),
  );
  shell.position.y = 0.52;
  shell.scale.z = 0.78;
  shell.castShadow = true;
  shell.receiveShadow = true;
  parent.add(shell);

  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const x = Math.cos(angle) * 1.02;
    const z = Math.sin(angle) * 0.8;
    addCylinder(parent, x, 0.12, z, 0.035, 0.035, 0.72, "#f0e2c7", 7);
  }
  for (const y of [0.16, 0.91]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.075, 8, 32), mat("#bda785"));
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    band.scale.z = 0.78;
    band.castShadow = true;
    parent.add(band);
  }
  addBox(parent, 0, 0.03, 0, 1.18, 0.07, 0.78, "#a99475");
}

function buildMangrove(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0.04, 0.25, 2.45, 0.08, 1.45, palette.water, 0.28);
  for (let i = 0; i < 5; i++) {
    const x = -1.0 + i * 0.5;
    addCylinder(parent, x, 0.08, -0.15, 0.09, 0.12, 0.8, "#8d7658", 7);
    for (let j = -1; j <= 1; j++) addBeam(parent, new THREE.Vector3(x, 0.12, -0.15), new THREE.Vector3(x + j * 0.25, 0.02, 0.45), 0.025, "#8d7658");
    addSphere(parent, x, 0.9, -0.15, 0.35, 0.3, 0.32, palette.foliage);
  }
}
function buildGlacier(parent: THREE.Group, palette: typeof palettes[T]) {
  addCone(parent, -0.62, 0, -0.12, 0.78, 1.9, "#c4d9df", 6);
  addCone(parent, 0.5, 0, -0.28, 0.9, 2.15, "#dce9e9", 6);
  addCone(parent, 0.1, 1.45, -0.25, 0.36, 0.65, "#fffdf7", 6);
  addBox(parent, 0, 0.06, 0.82, 2.35, 0.08, 0.72, palette.water, 0.2);
}
function buildBaobab(parent: THREE.Group, palette: typeof palettes[T]) {
  addCylinder(parent, 0, 0, 0, 0.34, 0.5, 1.5, "#9a7758", 9);
  addSphere(parent, 0, 1.7, 0, 1.05, 0.52, 0.95, palette.foliage);
  for (let i = 0; i < 5; i++) addSphere(parent, -0.8 + i * 0.38, 1.82 + (i % 2) * 0.12, 0.08, 0.42, 0.35, 0.4, palette.foliage);
}
function buildCave(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, -0.1, 2.25, 1.45, 0.75, palette.rock);
  const opening = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.16, 10, 24, Math.PI), mat("#4e554e"));
  opening.position.set(0, 0.18, 0.32); opening.scale.set(1.25, 1.15, 1); parent.add(opening);
  addBox(parent, 0, 0.02, 0.32, 1.0, 0.24, 0.12, "#4e554e");
  addPine(parent, -1.15, 0.65, 0.6, palette.foliage);
}
function buildZiggurat(parent: THREE.Group, palette: typeof palettes[T]) {
  for (let i = 0; i < 5; i++) addBox(parent, 0, i * 0.3, 0, 1.9 - i * 0.28, 0.28, 1.5 - i * 0.22, i % 2 ? "#c49b70" : "#d5b184");
  addBox(parent, 0, 1.5, 0, 0.48, 0.38, 0.42, palette.accent);
}
function buildKasbah(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.65, 1.5, 1.2, "#c58e66");
  addBox(parent, -0.68, 0, 0.12, 0.45, 1.0, 0.6, "#d19b70");
  addBox(parent, 0.65, 0, -0.12, 0.48, 1.15, 0.55, "#b77f5d");
  addBox(parent, 0, 1.45, 0, 1.8, 0.12, 1.35, "#d7ae7c");
  addBox(parent, 0, 0.3, 0.62, 0.24, 0.55, 0.04, "#6d6258");
  void palette;
}
function buildPalace(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 2.1, 0.95, 1.35, "#f0e4cd");
  addBox(parent, 0, 0.92, 0, 2.25, 0.15, 1.48, "#c8ae8d");
  for (let x = -0.82; x <= 0.83; x += 0.82) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("#91aeb1"));
    dome.position.set(x, 1.08, 0); dome.castShadow = true; parent.add(dome);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#8ba7aa"));
  dome.position.set(0, 1.08, 0); dome.castShadow = true; parent.add(dome);
  addCone(parent, 0, 1.6, 0, 0.08, 0.2, palette.accent, 6);
}
function buildGarden(parent: THREE.Group, palette: typeof palettes[T]) {
  addBox(parent, 0, 0, 0, 1.55, 0.55, 1.1, "#e7ddc8");
  addCone(parent, 0, 0.48, 0, 0.9, 0.42, "#8ba39a", 4);
  for (let i = 0; i < 6; i++) addSphere(parent, -1.05 + (i % 3) * 1.05, 0.28, -0.65 + Math.floor(i / 3) * 1.25, 0.26, 0.22, 0.28, palette.foliage);
}
function buildYurt(parent: THREE.Group, palette: typeof palettes[T]) {
  addCylinder(parent, 0, 0, 0, 0.76, 0.76, 0.72, "#e4d4b6", 24);
  const roof = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#b88b5f"));
  roof.position.y = 0.72; roof.castShadow = true; parent.add(roof);
  addBox(parent, 0, 0.12, 0.76, 0.28, 0.45, 0.04, "#8d7258");
  addSphere(parent, 0, 0.08, 0, 1.0, 0.1, 0.9, palette.hill);
}
function buildLandmark(parent: THREE.Group, kind: LandmarkKind, palette: typeof palettes[T]) {
  switch (kind) {
    case "eiffel": buildEiffel(parent, "#647f83"); break;
    case "tower": buildTower(parent, palette); break;
    case "temple": buildTemple(parent, palette); break;
    case "pagoda": buildPagoda(parent, "#647f83", "#eadcc0"); break;
    case "mountain": buildMountain(parent, palette); break;
    case "volcano": buildVolcano(parent, palette); break;
    case "pyramid": buildPyramid(parent, palette); break;
    case "dome": buildDome(parent, palette); break;
    case "castle": case "fortress": buildCastle(parent, palette); break;
    case "bridge": buildBridge(parent, palette); break;
    case "beach": case "island": buildBeach(parent, palette); break;
    case "waterfall": buildWaterfall(parent, palette); break;
    case "mosque": buildMosque(parent, palette); break;
    case "opera": buildOpera(parent); break;
    case "statue": buildStatue(parent, palette); break;
    case "windmill": buildWindmill(parent, palette); break;
    case "cliff": buildCliff(parent, palette); break;
    case "ruins": buildRuins(parent, palette); break;
    case "forest": buildForest(parent, palette); break;
    case "dam": buildDam(parent, palette); break;
    case "lake": buildLake(parent, palette); break;
    case "harbor": case "bay": buildHarbor(parent, palette); break;
    case "church": case "cathedral": buildChurch(parent, palette); break;
    case "village": buildVillage(parent, palette); break;
    case "arch": buildArch(parent, palette); break;
    case "monument": buildMonument(parent, palette); break;
    case "saltflat": case "saltlake": buildSaltflat(parent, palette); break;
    case "canyon": buildCanyon(parent, palette); break;
    case "crater": buildCrater(parent, palette); break;
    case "reef": buildReef(parent, palette); break;
    case "hills": buildHills(parent, palette); break;
    case "fjord": buildFjord(parent, palette); break;
    case "parliament": buildParliament(parent, palette); break;
    case "wetland": buildWetland(parent, palette); break;
    case "rock": buildRock(parent, palette); break;
    case "safari": buildSafari(parent, palette); break;
    case "canal": buildCanal(parent, palette); break;
    case "river": buildRiver(parent, palette); break;
    case "bamboo": buildBamboo(parent, palette); break;
    case "terraces": buildTerraces(parent, palette); break;
    case "mangrove": buildMangrove(parent, palette); break;
    case "glacier": buildGlacier(parent, palette); break;
    case "baobab": buildBaobab(parent, palette); break;
    case "cave": buildCave(parent, palette); break;
    case "ziggurat": buildZiggurat(parent, palette); break;
    case "kasbah": buildKasbah(parent, palette); break;
    case "palace": buildPalace(parent, palette); break;
    case "oldtown": buildVillage(parent, palette); break;
    case "wall": buildWall(parent, palette); break;
    case "colosseum": buildColosseum(parent); break;
    case "garden": buildGarden(parent, palette); break;
    case "yurt": buildYurt(parent, palette); break;
    default: buildMonument(parent, palette);
  }
}


function addFlatPath(parent: THREE.Group, x: number, z: number, length: number, width: number, angle: number, color: string) {
  const path = addBox(parent, x, 0.035, z, length, 0.035, width, color, 0.78);
  path.rotation.y = angle;
}
function addWaterway(parent: THREE.Group, points: Array<[number, number]>, color: string) {
  for (let index = 0; index < points.length - 1; index++) {
    const [x1, z1] = points[index], [x2, z2] = points[index + 1];
    const dx = x2 - x1, dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dz * dz);
    const segment = addBox(parent, (x1 + x2) / 2, 0.045, (z1 + z2) / 2, length + 0.18, 0.045, 0.58, color, 0.28);
    segment.rotation.y = Math.atan2(-dz, dx);
    addSphere(parent, x1, 0.07, z1, 0.31, 0.026, 0.30, color, 0.24);
    if (index === points.length - 2) addSphere(parent, x2, 0.07, z2, 0.31, 0.026, 0.30, color, 0.24);
  }
}
function addRoundedTree(parent: THREE.Group, x: number, z: number, scale: number, foliage: string, trunk = "#92775c") {
  addCylinder(parent, x, 0, z, 0.045 * scale, 0.065 * scale, 0.62 * scale, trunk, 7);
  addSphere(parent, x, 0.72 * scale, z, 0.34 * scale, 0.34 * scale, 0.34 * scale, foliage);
  addSphere(parent, x - 0.2 * scale, 0.62 * scale, z + 0.08 * scale, 0.25 * scale, 0.25 * scale, 0.25 * scale, foliage);
  addSphere(parent, x + 0.2 * scale, 0.64 * scale, z - 0.06 * scale, 0.25 * scale, 0.27 * scale, 0.25 * scale, foliage);
}
function addParisBuilding(parent: THREE.Group, x: number, z: number, scale: number, wall: string, roofColor: string) {
  const building = new THREE.Group();
  building.position.set(x, 0.08, z); building.scale.setScalar(scale); parent.add(building);
  addBox(building, 0, 0, 0, 0.78, 1.12, 0.68, wall);
  addBox(building, 0, 1.08, 0, 0.88, 0.13, 0.76, roofColor);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.30, 4), mat(roofColor));
  roof.position.set(0, 1.28, 0); roof.rotation.y = Math.PI / 4; roof.scale.y = 0.55; roof.castShadow = true; building.add(roof);
  for (const y of [0.22, 0.58, 0.86]) {
    for (const side of [-1, 1]) {
      addBox(building, side * 0.21, y, 0.348, 0.13, 0.18, 0.025, "#6f8990", 0.48);
      addBox(building, side * 0.21, y + 0.18, 0.348, 0.16, 0.035, 0.035, "#f5e8d2");
    }
  }
  addBox(building, -0.02, 0.02, 0.35, 0.17, 0.28, 0.035, "#8d746c");
  addBox(building, 0.28, 1.38, -0.12, 0.12, 0.22, 0.12, "#a78b77");
}
function buildLouvre(parent: THREE.Group) {
  // Pale stone courtyard and the museum's long palace wings.
  addBox(parent, 0, 0.02, 0, 2.35, 0.08, 1.72, "#d9cbb2");
  addBox(parent, -0.82, 0.10, -0.40, 0.62, 0.72, 1.22, "#e8ddca");
  addBox(parent, 0.82, 0.10, -0.40, 0.62, 0.72, 1.22, "#e8ddca");
  addBox(parent, 0, 0.10, -0.91, 1.30, 0.72, 0.34, "#e6d9c3");
  addBox(parent, -0.82, 0.80, -0.40, 0.70, 0.10, 1.30, "#c9b99f");
  addBox(parent, 0.82, 0.80, -0.40, 0.70, 0.10, 1.30, "#c9b99f");
  addBox(parent, 0, 0.80, -0.91, 1.38, 0.10, 0.40, "#c9b99f");

  // Repeated blue-grey windows make the palace wings read as a museum facade.
  for (const x of [-1.02, -0.78, 0.78, 1.02]) {
    addBox(parent, x, 0.34, 0.215, 0.12, 0.24, 0.025, "#8daeb3", 0.42);
    addBox(parent, x, 0.60, 0.215, 0.12, 0.035, 0.035, "#f3e8d4");
  }
  for (const x of [-0.38, 0, 0.38]) {
    addBox(parent, x, 0.34, -0.725, 0.12, 0.24, 0.025, "#8daeb3", 0.42);
  }

  // The signature Louvre glass pyramid.
  addBox(parent, 0, 0.10, 0.20, 1.16, 0.035, 1.16, "#b9c9c3");
  const pyramid = new THREE.Mesh(
    new THREE.ConeGeometry(0.57, 0.88, 4),
    new THREE.MeshPhysicalMaterial({
      color: "#a8d6dc",
      roughness: 0.16,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  pyramid.rotation.y = Math.PI / 4;
  pyramid.position.set(0, 0.56, 0.20);
  pyramid.castShadow = true;
  parent.add(pyramid);

  const apex = new THREE.Vector3(0, 1.0, 0.20);
  const baseCorners = [
    new THREE.Vector3(-0.57, 0.12, -0.37),
    new THREE.Vector3(0.57, 0.12, -0.37),
    new THREE.Vector3(0.57, 0.12, 0.77),
    new THREE.Vector3(-0.57, 0.12, 0.77),
  ];
  baseCorners.forEach(corner => addBeam(parent, corner, apex, 0.03, "#dce8e3"));

  // Smaller glass pyramid and a reflecting pool complete the courtyard.
  const smallPyramid = new THREE.Mesh(
    new THREE.ConeGeometry(0.20, 0.34, 4),
    new THREE.MeshPhysicalMaterial({ color: "#b6dce0", roughness: 0.18, transparent: true, opacity: 0.68 }),
  );
  smallPyramid.rotation.y = Math.PI / 4;
  smallPyramid.position.set(-0.82, 0.29, 0.68);
  smallPyramid.castShadow = true;
  parent.add(smallPyramid);
  addBox(parent, 0.82, 0.11, 0.76, 0.62, 0.035, 0.28, "#8fc8d0", 0.28);
}

function buildFranceShowcase(world: THREE.Group, palette: typeof palettes[T]) {
  addWaterway(world, [[-3.0, 1.45], [-1.65, 1.25], [-0.15, 1.48], [1.25, 1.28], [2.9, 1.48]], palette.water);
  addFlatPath(world, -1.8, 0.86, 1.8, 0.18, -0.16, "#d4c2a2");
  addFlatPath(world, 1.95, 0.92, 1.5, 0.16, 0.12, "#d4c2a2");
  const eiffel = new THREE.Group(); eiffel.position.set(-0.18, 0.12, -0.22); eiffel.scale.setScalar(1.08); world.add(eiffel);
  buildEiffel(eiffel, "#6c8588");
  addParisBuilding(world, -2.45, -0.20, 0.82, "#eadbc5", "#927b77");
  addParisBuilding(world, -2.38, -1.53, 0.56, "#e8d5b9", "#9b7c75");
  // A stone bridge crosses the Seine.
  addBox(world, 0.72, 0.13, 1.43, 0.42, 0.13, 1.05, "#d8c6a8");
  addBox(world, 0.49, 0.27, 1.43, 0.07, 0.17, 1.02, "#b9a88f");
  addBox(world, 0.95, 0.27, 1.43, 0.07, 0.17, 1.02, "#b9a88f");
  for (const x of [0.49, 0.95]) for (const z of [1.02, 1.82]) addBox(world, x, 0.24, z, 0.11, 0.22, 0.11, "#c6b292");
  addRoundedTree(world, -2.72, 0.65, 0.9, "#719777");
  addRoundedTree(world, 2.72, 0.58, 0.82, "#7e9d7d");
  addRoundedTree(world, -2.75, -1.35, 0.72, "#86a47e");
  addRoundedTree(world, 1.68, -1.55, 0.62, "#7d9a79");
  // The Louvre courtyard sits beside the Seine, with its glass pyramid as the focal point.
  const louvre = new THREE.Group();
  louvre.position.set(1.48, 0.12, 0.02);
  louvre.scale.setScalar(0.84);
  world.add(louvre);
  buildLouvre(louvre);

  for (const [x, z] of [[-1.25, 0.92], [2.55, 0.88]] as Array<[number, number]>) {
    addCylinder(world, x, 0.02, z, 0.025, 0.035, 0.56, "#716c65", 7);
    addSphere(world, x, 0.62, z, 0.09, 0.09, 0.09, "#f1d58f");
  }
}
function buildFuji(parent: THREE.Group) {
  addCone(parent, 0, 0, 0, 1.48, 2.62, "#8299a2", 10);
  addCone(parent, 0, 1.73, 0, 0.86, 0.90, "#f7f4eb", 10);
  addCone(parent, -0.45, 1.26, 0.08, 0.32, 0.58, "#f7f4eb", 7);
  addCone(parent, 0.44, 1.30, -0.12, 0.30, 0.54, "#f7f4eb", 7);
  addCone(parent, -0.82, 0.55, 0.05, 0.20, 0.44, "#f7f4eb", 6);
}
function buildTorii(parent: THREE.Group, x: number, z: number, scale: number) {
  const gate = new THREE.Group(); gate.position.set(x, 0.08, z); gate.scale.setScalar(scale); parent.add(gate);
  addBox(gate, -0.48, 0, 0, 0.13, 1.30, 0.13, "#b85e50");
  addBox(gate, 0.48, 0, 0, 0.13, 1.30, 0.13, "#b85e50");
  addBox(gate, 0, 1.22, 0, 1.58, 0.17, 0.25, "#b85e50");
  addBox(gate, 0, 1.02, 0, 1.22, 0.10, 0.18, "#8d5148");
  addBox(gate, 0, 0.80, 0, 1.02, 0.08, 0.14, "#b85e50");
  addBox(gate, -0.48, 0.56, 0, 0.15, 0.10, 0.18, "#a94f46");
  addBox(gate, 0.48, 0.56, 0, 0.15, 0.10, 0.18, "#a94f46");
}
function addBambooCluster(parent: THREE.Group, x: number, z: number, scale: number) {
  for (let index = 0; index < 4; index++) {
    const offset = (index - 1.5) * 0.17 * scale, height = (1.35 + (index % 2) * 0.32) * scale;
    const stemZ = z + (index % 2) * 0.12;
    addCylinder(parent, x + offset, 0, stemZ, 0.035 * scale, 0.05 * scale, height, "#719b70", 7);
    for (const level of [0.45, 0.85]) addBox(parent, x + offset, height * level, stemZ, 0.09 * scale, 0.025, 0.09 * scale, "#b5c28a");
    addBeam(parent, new THREE.Vector3(x + offset, height * 0.72, stemZ), new THREE.Vector3(x + offset - 0.34 * scale, height * 0.88, stemZ + 0.08), 0.018 * scale, "#5c936b");
    addBeam(parent, new THREE.Vector3(x + offset, height * 0.68, stemZ), new THREE.Vector3(x + offset + 0.32 * scale, height * 0.82, stemZ - 0.08), 0.018 * scale, "#5c936b");
  }
}
function buildJapanShowcase(world: THREE.Group, palette: typeof palettes[T]) {
  addSphere(world, 0, 0.07, 1.52, 2.28, 0.055, 0.68, palette.water, 0.22);
  addSphere(world, 0, 0.035, 1.52, 2.38, 0.025, 0.73, "#d8d1b7", 0.92);
  const fuji = new THREE.Group(); fuji.position.set(0.05, 0.10, -1.08); fuji.scale.setScalar(1.04); world.add(fuji);
  buildFuji(fuji);
  const pagoda = new THREE.Group(); pagoda.position.set(-2.05, 0.10, 0.10); pagoda.scale.setScalar(0.62); world.add(pagoda);
  buildPagoda(pagoda, "#b85f51", "#e9d8b8");
  buildTorii(world, 1.82, 0.32, 0.78);
  addRoundedTree(world, -2.72, -1.22, 0.9, "#e8b7c8", "#8c705d");
  addRoundedTree(world, 2.66, -1.22, 0.82, "#efc3d0", "#8c705d");
  addRoundedTree(world, -2.72, 1.30, 0.64, "#e9c2cf", "#8c705d");
  addBambooCluster(world, 2.72, -0.45, 0.78);
  addPine(world, -1.20, -1.80, 0.56, "#688b77");
  addPine(world, 1.10, -1.82, 0.58, "#688b77");
  for (let index = 0; index < 6; index++) {
    const x = -1.15 + index * 0.42, z = 0.82 + Math.sin(index * 0.55) * 0.16;
    const stone = addBox(world, x, 0.06, z, 0.28, 0.055, 0.22, "#c8bda5");
    stone.rotation.y = -0.18;
  }
  addRoundedTree(world, -1.78, 1.45, 0.52, "#7b9a79");
}
function addGreatWallSegment(parent: THREE.Group, x: number, z: number, length: number, angle: number) {
  const segment = new THREE.Group(); segment.position.set(x, 0.38, z); segment.rotation.y = angle; parent.add(segment);
  addBox(segment, 0, 0, 0, length, 0.40, 0.34, "#b8a17e");
  addBox(segment, 0, 0.40, 0, length + 0.06, 0.10, 0.42, "#d4c19e");
  for (let index = 0; index < Math.floor(length / 0.22); index++) {
    const crenelX = -length / 2 + 0.12 + index * 0.22;
    addBox(segment, crenelX, 0.50, 0, 0.12, 0.15, 0.40, "#d9c6a3");
  }
  addBox(segment, 0, 0.24, 0.20, length, 0.08, 0.06, "#a99170");
  addBox(segment, 0, 0.24, -0.20, length, 0.08, 0.06, "#a99170");
}
function addChineseWatchtower(parent: THREE.Group, x: number, z: number, scale: number) {
  const tower = new THREE.Group(); tower.position.set(x, 0.44, z); tower.scale.setScalar(scale); parent.add(tower);
  addBox(tower, 0, 0, 0, 0.58, 0.78, 0.56, "#b9a17f");
  addBox(tower, 0, 0.76, 0, 0.74, 0.12, 0.72, "#d8c39e");
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.32, 4), mat("#9e5b4d"));
  lowerRoof.position.set(0, 0.94, 0); lowerRoof.rotation.y = Math.PI / 4; lowerRoof.scale.y = 0.55; lowerRoof.castShadow = true; tower.add(lowerRoof);
  addBox(tower, 0, 1.02, 0, 0.38, 0.30, 0.38, "#b75e4e");
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 4), mat("#a65c4e"));
  upperRoof.position.set(0, 1.27, 0); upperRoof.rotation.y = Math.PI / 4; upperRoof.scale.y = 0.5; upperRoof.castShadow = true; tower.add(upperRoof);
}
function addChinesePalace(parent: THREE.Group, x: number, z: number, scale: number) {
  const palace = new THREE.Group(); palace.position.set(x, 0.10, z); palace.scale.setScalar(scale); parent.add(palace);
  addBox(palace, 0, 0, 0, 1.45, 0.14, 0.98, "#c8b28d");
  addBox(palace, 0, 0.14, 0, 1.12, 0.58, 0.76, "#ad5549");
  for (const side of [-1, 1]) for (const front of [-1, 1]) addCylinder(palace, side * 0.43, 0.14, front * 0.29, 0.045, 0.055, 0.58, "#8f443e", 8);
  addBox(palace, 0, 0.72, 0, 1.32, 0.12, 0.88, "#d4b56f");
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.38, 4), mat("#c9974e"));
  roof.position.set(0, 0.92, 0); roof.rotation.y = Math.PI / 4; roof.scale.y = 0.52; roof.castShadow = true; palace.add(roof);
  addBox(palace, 0, 0.96, 0, 0.38, 0.25, 0.34, "#b45145");
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.25, 4), mat("#c9974e"));
  upperRoof.position.set(0, 1.18, 0); upperRoof.rotation.y = Math.PI / 4; upperRoof.scale.y = 0.48; upperRoof.castShadow = true; palace.add(upperRoof);
}
function addKarstPeak(parent: THREE.Group, x: number, z: number, height: number, color: string) {
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, height, 7), mat(color));
  peak.position.set(x, height / 2, z); peak.rotation.z = (x < 0 ? -1 : 1) * 0.045;
  peak.castShadow = true; peak.receiveShadow = true; parent.add(peak);
  addSphere(parent, x, 0.18, z, 0.62, 0.20, 0.54, "#829a75");
}
function addBambooClump(parent: THREE.Group, x: number, z: number, scale: number) {
  const stalkColor = "#6f9870";
  for (let index = 0; index < 5; index++) {
    const offsetX = (index - 2) * 0.13 * scale;
    const offsetZ = (index % 2 === 0 ? -0.07 : 0.07) * scale;
    const height = (1.02 + (index % 3) * 0.12) * scale;
    addCylinder(parent, x + offsetX, 0, z + offsetZ, 0.026 * scale, 0.034 * scale, height, stalkColor, 8);
    for (const level of [0.30, 0.60, 0.88]) {
      addBox(parent, x + offsetX, level * scale, z + offsetZ, 0.068 * scale, 0.022 * scale, 0.068 * scale, "#a8bd80");
    }
    const crownY = height * 0.82;
    for (const side of [-1, 1]) {
      addBeam(
        parent,
        new THREE.Vector3(x + offsetX, crownY, z + offsetZ),
        new THREE.Vector3(x + offsetX + side * 0.34 * scale, crownY + 0.15 * scale, z + offsetZ + side * 0.06 * scale),
        0.018 * scale,
        "#789c6d",
      );
    }
  }
}

function addPanda(parent: THREE.Group, x: number, z: number, scale: number) {
  const panda = new THREE.Group();
  panda.position.set(x, 0.035, z);
  panda.scale.setScalar(scale);
  parent.add(panda);

  // Rounded white body and head.
  addSphere(panda, 0, 0.42, 0, 0.34, 0.40, 0.29, "#f8f6ef");
  addSphere(panda, 0, 0.91, 0.025, 0.31, 0.29, 0.27, "#fffdf7");
  addSphere(panda, 0, 0.38, 0.245, 0.23, 0.27, 0.075, "#fffdf7");

  // Black ears, eye patches, arms and feet.
  addSphere(panda, -0.225, 1.145, 0.015, 0.105, 0.12, 0.09, "#252a2b");
  addSphere(panda, 0.225, 1.145, 0.015, 0.105, 0.12, 0.09, "#252a2b");
  const leftPatch = addSphere(panda, -0.12, 0.965, 0.255, 0.082, 0.12, 0.045, "#252a2b");
  leftPatch.rotation.z = -0.28;
  const rightPatch = addSphere(panda, 0.12, 0.965, 0.255, 0.082, 0.12, 0.045, "#252a2b");
  rightPatch.rotation.z = 0.28;
  addSphere(panda, -0.12, 0.97, 0.296, 0.032, 0.039, 0.018, "#fffdf7");
  addSphere(panda, 0.12, 0.97, 0.296, 0.032, 0.039, 0.018, "#fffdf7");
  addSphere(panda, -0.12, 0.97, 0.313, 0.015, 0.021, 0.012, "#171a1b");
  addSphere(panda, 0.12, 0.97, 0.313, 0.015, 0.021, 0.012, "#171a1b");
  addSphere(panda, 0, 0.855, 0.315, 0.052, 0.037, 0.035, "#252a2b");

  const leftArm = addSphere(panda, -0.285, 0.53, 0.045, 0.13, 0.25, 0.14, "#252a2b");
  leftArm.rotation.z = -0.30;
  const rightArm = addSphere(panda, 0.285, 0.53, 0.045, 0.13, 0.25, 0.14, "#252a2b");
  rightArm.rotation.z = 0.30;
  addSphere(panda, -0.18, 0.15, 0.12, 0.17, 0.15, 0.18, "#252a2b");
  addSphere(panda, 0.18, 0.15, 0.12, 0.17, 0.15, 0.18, "#252a2b");
  addSphere(panda, 0, 0.36, -0.285, 0.095, 0.095, 0.095, "#fffdf7");
}

function buildChinaShowcase(world: THREE.Group, palette: typeof palettes[T]) {
  addKarstPeak(world, -2.55, -1.50, 1.72, "#9cae91");
  addKarstPeak(world, -1.35, -1.76, 2.12, "#899f87");
  addKarstPeak(world, 0.05, -1.62, 1.82, "#a5b596");
  addKarstPeak(world, 1.42, -1.65, 2.30, "#899b83");
  addKarstPeak(world, 2.62, -1.38, 1.78, "#a0b18e");
  addGreatWallSegment(world, -2.12, -0.92, 1.38, -0.38);
  addGreatWallSegment(world, -0.78, -0.72, 1.42, 0.18);
  addGreatWallSegment(world, 0.60, -0.82, 1.40, -0.30);
  addGreatWallSegment(world, 1.94, -0.60, 1.32, 0.18);
  addChineseWatchtower(world, -2.80, -0.98, 0.72);
  addChineseWatchtower(world, -0.08, -0.78, 0.74);
  addChineseWatchtower(world, 2.62, -0.63, 0.72);
  addChinesePalace(world, -1.45, 0.92, 0.70);
  addWaterway(world, [[0.10, 1.75], [1.10, 1.52], [2.05, 1.66], [2.92, 1.43]], palette.water);
  addPine(world, -2.72, 0.15, 0.68, "#66886d");
  addPine(world, -2.55, 1.62, 0.48, "#6e8f73");
  addBambooClump(world, 2.58, 0.42, 0.88);
  addPanda(world, 1.42, 0.46, 0.58);
  addPanda(world, 2.22, 1.03, 0.44);
  addRoundedTree(world, -0.15, 1.42, 0.48, "#7d9b78");
}

function buildNusaPenida(parent: THREE.Group, palette: typeof palettes[T]) {
  const island = new THREE.Group();
  island.position.set(-1.82, 0.04, -0.02);
  island.scale.setScalar(0.76);
  parent.add(island);

  // Faceted limestone headland with a lush green crown, inspired by Nusa Penida.
  const cliff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 1.05, 1.12, 8),
    mat("#d8c8ae"),
  );
  cliff.scale.set(1.48, 1, 0.88);
  cliff.position.set(-0.12, 0.56, -0.16);
  cliff.rotation.y = 0.16;
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  island.add(cliff);

  const grassCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.91, 0.17, 8),
    mat("#a9c58f"),
  );
  grassCap.scale.set(1.5, 1, 0.9);
  grassCap.position.set(-0.12, 1.18, -0.16);
  grassCap.rotation.y = 0.16;
  grassCap.castShadow = true;
  island.add(grassCap);

  // A smaller rock spur creates the steep, broken island-cliff silhouette.
  const spur = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.52, 0.78, 6),
    mat("#c8b89e"),
  );
  spur.scale.set(1.12, 1, 0.88);
  spur.position.set(0.67, 0.40, 0.02);
  spur.rotation.z = -0.12;
  spur.castShadow = true;
  island.add(spur);

  addRoundedTree(island, -0.52, -0.22, 0.42, "#6e9d75");
  addPalm(island, -0.18, -0.45, 0.42, "#6a9d78");

  // Pale sand meets a bright turquoise cove below the cliffs.
  const cove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.76, 0.055, 24),
    mat("#82d5e4", 0.28),
  );
  cove.scale.set(1.42, 1, 0.82);
  cove.position.set(0.55, 0.055, 0.83);
  island.add(cove);

  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.58, 0.065, 24),
    mat("#f4e8c9"),
  );
  beach.scale.set(1.48, 1, 0.72);
  beach.position.set(0.44, 0.09, 0.66);
  beach.rotation.y = -0.18;
  beach.receiveShadow = true;
  island.add(beach);

  addSphere(island, 0.96, 0.09, 0.95, 0.42, 0.035, 0.20, palette.water, 0.28);
}

function buildBaliBeach(parent: THREE.Group, palette: typeof palettes[T]) {
  const beach = new THREE.Group();
  beach.position.set(1.82, 0.04, 0.64);
  beach.scale.setScalar(0.72);
  parent.add(beach);

  // A broad, warm sandy shoreline with a shallow turquoise sea.
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.28, 0.09, 24),
    mat("#f4e8c8"),
  );
  sand.scale.set(1.12, 1, 0.76);
  sand.position.set(-0.08, 0.075, 0.02);
  sand.receiveShadow = true;
  beach.add(sand);

  const sea = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.08, 0.055, 24),
    mat("#8ed8e6", 0.28),
  );
  sea.scale.set(1.24, 1, 0.74);
  sea.position.set(0.40, 0.045, 0.62);
  beach.add(sea);

  const shoreline = addBox(beach, 0.28, 0.095, 0.35, 1.55, 0.035, 0.16, "#fff4d9");
  shoreline.rotation.y = -0.16;

  // Three leaning coconut palms frame the beach.
  addPalm(beach, -0.72, -0.38, 0.72, "#66a982");
  addPalm(beach, -0.12, -0.52, 0.62, "#74b58a");
  addPalm(beach, 0.48, -0.30, 0.54, "#5f9e79");

  addRoundedTree(beach, 0.92, -0.46, 0.34, "#7ca77b");
  addSphere(beach, 0.90, 0.10, 0.98, 0.38, 0.035, 0.18, palette.water, 0.28);
}

function buildBorobudur(parent: THREE.Group, palette: typeof palettes[T]) {
  const temple = new THREE.Group();
  temple.position.set(0.02, 0.06, -0.92);
  temple.scale.setScalar(0.96);
  parent.add(temple);

  // Larger garden plinth and monumental receding terraces make Borobudur the scene's focal point.
  addBox(temple, 0, 0, 0, 3.05, 0.08, 2.62, "#a9c28f");
  const stone = "#c8a779";
  const stoneLight = "#dfc391";
  const levels = [
    { width: 2.48, depth: 2.12, height: 0.22, y: 0.08 },
    { width: 2.12, depth: 1.82, height: 0.21, y: 0.31 },
    { width: 1.76, depth: 1.52, height: 0.19, y: 0.53 },
    { width: 1.42, depth: 1.24, height: 0.18, y: 0.73 },
  ];
  levels.forEach((level, index) => {
    addBox(
      temple,
      0,
      level.y,
      -0.04,
      level.width,
      level.height,
      level.depth,
      index === levels.length - 1 ? stoneLight : stone,
    );
    addBox(
      temple,
      0,
      level.y + level.height,
      -0.04,
      level.width + 0.055,
      0.045,
      level.depth + 0.055,
      "#b89467",
    );
  });

  // Three circular upper terraces and their bell-shaped stupas.
  const circularLevels = [
    { radius: 0.70, y: 0.94 },
    { radius: 0.56, y: 1.16 },
    { radius: 0.42, y: 1.37 },
  ];
  circularLevels.forEach((level, index) => {
    addCylinder(temple, 0, level.y, -0.04, level.radius, level.radius + 0.07, 0.13, index === 2 ? stoneLight : stone, 12);
  });

  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2;
    const x = Math.cos(angle) * 0.56;
    const z = -0.04 + Math.sin(angle) * 0.56;
    addCylinder(temple, x, 1.34, z, 0.09, 0.12, 0.18, "#d5b987", 8);
    addSphere(temple, x, 1.58, z, 0.12, 0.14, 0.12, "#d8c092");
    addCone(temple, x, 1.69, z, 0.105, 0.15, "#b89569", 8);
  }

  // The central main stupa rises above the upper terrace.
  addCylinder(temple, 0, 1.52, -0.04, 0.23, 0.30, 0.30, "#d8bf91", 10);
  addSphere(temple, 0, 1.96, -0.04, 0.29, 0.33, 0.29, "#e0c99b");
  addCone(temple, 0, 2.24, -0.04, 0.14, 0.24, "#b89569", 8);

  // Front stairway and small stone reliefs give the base its temple detail.
  for (let step = 0; step < 4; step++) {
    addBox(temple, 0, 0.08 + step * 0.12, 0.80 + step * 0.13, 0.48 + step * 0.13, 0.10, 0.18, "#b99568");
  }
  for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) {
    addBox(temple, x, 0.34, 0.715, 0.10, 0.13, 0.035, "#a9875f");
  }

  addRoundedTree(temple, -1.18, -0.42, 0.48, palette.foliage);
  addRoundedTree(temple, 1.18, -0.48, 0.44, "#75a27a");
}

function buildIndonesiaShowcase(world: THREE.Group, palette: typeof palettes[T]) {
  buildNusaPenida(world, palette);
  buildBaliBeach(world, palette);
  buildBorobudur(world, palette);
}

function makeIslandShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-3.55, -1.1);
  shape.bezierCurveTo(-3.8, -0.1, -3.1, 1.9, -1.55, 2.22);
  shape.bezierCurveTo(-0.4, 2.55, 0.15, 2.08, 1.15, 2.28);
  shape.bezierCurveTo(2.8, 2.5, 3.7, 1.15, 3.55, 0.1);
  shape.bezierCurveTo(3.75, -1.35, 2.5, -2.2, 1.1, -2.18);
  shape.bezierCurveTo(-0.2, -2.3, -1.2, -2.55, -2.3, -2.08);
  shape.bezierCurveTo(-3.25, -1.85, -3.75, -1.5, -3.55, -1.1);
  return shape;
}
function addPlatform(world: THREE.Group, palette: typeof palettes[T], withGenericHills = true) {
  const sea = new THREE.Mesh(new THREE.CircleGeometry(5.15, 64), new THREE.MeshStandardMaterial({ color: palette.water, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.47; sea.receiveShadow = true; world.add(sea);

  const shape = makeIslandShape();
  const sides = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 }), mat(palette.base));
  sides.rotation.x = -Math.PI / 2; sides.position.y = -0.34; sides.castShadow = true; sides.receiveShadow = true; world.add(sides);

  const top = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(palette.ground));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.012; top.receiveShadow = true; world.add(top);

  if (withGenericHills) {
    addSphere(world, -2.15, 0.22, -1.18, 1.18, 0.34, 0.78, palette.hill);
    addSphere(world, 2.12, 0.2, 1.25, 1.22, 0.32, 0.82, palette.hill);
    addSphere(world, 2.35, 0.14, -1.5, 0.78, 0.22, 0.56, palette.foliage);
  }
}
function addLandscape(world: THREE.Group, terrain: Terrain, palette: typeof palettes[T]) {
  if (terrain === "tropical" || terrain === "island") {
    addPalm(world, -2.55, 1.45, 0.8, palette.foliage);
    addPalm(world, 2.65, -1.3, 0.7, palette.foliage);
    addSphere(world, 0, 0.07, 2.12, 1.55, 0.055, 0.42, palette.water, 0.25);
  } else if (terrain === "coast") {
    addPine(world, -2.55, 1.5, 0.72, palette.foliage);
    addHouse(world, 2.45, -1.3, 0.72, "#eee0c8", palette.accent);
    addSphere(world, 0, 0.07, 2.12, 1.6, 0.05, 0.42, palette.water, 0.25);
  } else if (terrain === "alpine" || terrain === "highlands") {
    addPine(world, -2.7, 1.25, 0.9, palette.foliage);
    addPine(world, 2.55, 1.42, 0.72, palette.foliage);
    addPine(world, 2.8, -1.65, 0.58, palette.foliage);
    addCone(world, -2.5, 0.08, -1.5, 0.72, 1.05, palette.rock, 7);
  } else if (terrain === "desert") {
    addSphere(world, -2.35, 0.18, 1.4, 1.45, 0.34, 0.72, palette.hill);
    addSphere(world, 2.55, 0.15, -1.55, 1.25, 0.26, 0.72, "#d9b985");
    addPalm(world, -2.55, -1.25, 0.52, palette.foliage);
  } else if (terrain === "rainforest") {
    addPine(world, -2.65, 1.25, 0.95, palette.foliage);
    addPine(world, 2.6, 1.45, 0.88, palette.foliage);
    addPine(world, 2.7, -1.6, 0.68, "#5f9875");
    addSphere(world, -2.1, 0.18, -1.5, 1.15, 0.42, 0.75, palette.hill);
  } else if (terrain === "savanna") {
    addBeam(world, new THREE.Vector3(-2.65, 0.08, 1.2), new THREE.Vector3(-2.55, 1.2, 1.2), 0.08, "#967954");
    addSphere(world, -2.55, 1.22, 1.2, 0.7, 0.16, 0.58, palette.foliage);
    addSphere(world, 2.55, 0.16, -1.5, 1.12, 0.28, 0.75, palette.hill);
  } else if (terrain === "arctic") {
    addCone(world, -2.35, 0.06, -1.35, 0.85, 1.25, "#d4e2e4", 6);
    addCone(world, 2.5, 0.05, -1.45, 0.72, 1.1, "#c3d9df", 6);
    addSphere(world, 0, 0.08, 2.0, 1.6, 0.07, 0.48, palette.water, 0.2);
  } else if (terrain === "urban") {
    addHouse(world, -2.65, 1.35, 0.66, "#e9d9c0", "#a77b70");
    addHouse(world, 2.6, -1.3, 0.65, "#e8e0cf", "#728b90");
    addPine(world, -2.75, -1.45, 0.6, palette.foliage);
  } else if (terrain === "river") {
    addBox(world, 0, 0.05, 2.05, 3.4, 0.06, 0.5, palette.water, 0.28);
    addPine(world, -2.65, -1.35, 0.62, palette.foliage);
    addHouse(world, 2.55, -1.2, 0.64, "#e8dcc5", palette.accent);
  } else if (terrain === "forest") {
    addPine(world, -2.65, 1.25, 0.92, palette.foliage);
    addPine(world, -2.1, -1.4, 0.72, palette.foliage);
    addPine(world, 2.65, 1.35, 0.84, palette.foliage);
    addPine(world, 2.7, -1.5, 0.72, palette.foliage);
    addSphere(world, 0, 0.1, 2.05, 1.4, 0.05, 0.38, palette.water, 0.25);
  } else if (terrain === "lake") {
    addSphere(world, 0, 0.08, 1.95, 1.75, 0.06, 0.62, palette.water, 0.25);
    addCone(world, -2.55, 0.06, -1.4, 0.72, 1.08, palette.rock, 7);
    addCone(world, 2.55, 0.06, -1.45, 0.68, 0.98, palette.hill, 7);
    addPine(world, -2.65, 1.35, 0.62, palette.foliage);
  } else if (terrain === "steppe") {
    addSphere(world, -2.25, 0.16, 1.5, 1.5, 0.3, 0.8, palette.hill);
    addSphere(world, 2.4, 0.18, -1.45, 1.3, 0.34, 0.8, "#c9bc92");
    addPine(world, 2.7, 1.35, 0.55, palette.foliage);
  }
}

function inferLandmarkKind(name: string, terrain: Terrain): LandmarkKind {
  const value = name.toLowerCase();
  if (/eiffel/.test(value)) return "eiffel";
  if (/colosseum|amphitheatre/.test(value)) return "colosseum";
  if (/mont saint-michel|castle|citadel|fortress|fort\b|dzong|abbey/.test(value)) return "castle";
  if (/pyramid/.test(value)) return "pyramid";
  if (/opera house/.test(value)) return "opera";
  if (/statue|moai|mermaid|redeemer|monument/.test(value)) return "statue";
  if (/pagoda|shwedagon|bagan/.test(value)) return "pagoda";
  if (/mosque/.test(value)) return "mosque";
  if (/cathedral|church|basilica/.test(value)) return "church";
  if (/temple|monastery|acropolis|angkor|\bwat\b|persepolis/.test(value)) return "temple";
  if (/windmill/.test(value)) return "windmill";
  if (/waterfall|falls\b/.test(value)) return "waterfall";
  if (/fjord|milford sound|geirangerfjord/.test(value)) return "fjord";
  if (/glacier|iceberg|icefjord|penguin colony/.test(value)) return "glacier";
  if (/bridge/.test(value)) return "bridge";
  if (/canal/.test(value)) return "canal";
  if (/river|delta|backwaters/.test(value)) return "river";
  if (/lake|lagoon|backwaters/.test(value)) return "lake";
  if (/reef/.test(value)) return "reef";
  if (/beach|coast|island|archipelago|ocean|sea coast|shore|bay/.test(value)) return "beach";
  if (/great wall|wall\b|walls\b/.test(value)) return "wall";
  if (/mount|peak|mountain|alps|highlands|matterhorn|everest|k2/.test(value)) return "mountain";
  if (/volcano|crater/.test(value)) return "volcano";
  if (/bamboo/.test(value)) return "bamboo";
  if (/rice terrace|terrace|terraced|fields/.test(value)) return "terraces";
  if (/forest|grove|rainforest|woodland|national park|reserve/.test(value)) return "forest";
  if (/dune|desert|sahara|steppe|oasis/.test(value)) return "canyon";
  if (/cave|grotto|cellar/.test(value)) return "cave";
  if (/dam/.test(value)) return "dam";
  if (/old town|old city|town|village|square|city|district|nyhavn|chefchaouen|paramaribo|hobbiton/.test(value)) return "village";
  if (/rock|canyon|gorge|plateau|monolith|uluru|elephant rock/.test(value)) return "rock";
  if (/safari|serengeti|savannah|savanna/.test(value)) return "safari";
  if (/windcatcher|skyline|tower/.test(value)) return "tower";
  if (/baobab|dragon tree/.test(value)) return "baobab";
  if (/wetland|sudd/.test(value)) return "wetland";
  if (/arch|gate/.test(value)) return "arch";
  if (/garden|fields|park/.test(value)) return "garden";
  if (terrain === "tropical" || terrain === "island") return "beach";
  if (terrain === "desert") return "canyon";
  if (terrain === "alpine" || terrain === "highlands" || terrain === "arctic") return "mountain";
  if (terrain === "rainforest" || terrain === "forest") return "forest";
  if (terrain === "river" || terrain === "lake") return "lake";
  if (terrain === "coast") return "harbor";
  return "village";
}

export function getDestinationScene(country: string): DestinationSceneDefinition {
  const normalized = country.trim();
  const spec = countryScenes[normalized] || S("monument", "urban", normalized + " Heritage Landmark", "Local Landscape", "Cultural District");
  const curatedDescriptions: Record<string, string[]> = {
    France: [
      "A detailed miniature of the Eiffel Tower rising above the Champ de Mars and classic Parisian rooftops.",
      "A Seine-side scene with a stone bridge, riverside promenade and Parisian architecture.",
      "The Louvre Museum courtyard with its iconic glass pyramid, pale stone palace wings and reflecting pool.",
    ],
    Japan: [
      "Mount Fuji with its snow-covered summit overlooking the calm waters of Lake Kawaguchi.",
      "A Kyoto-inspired multi-tier pagoda and vermilion torii gate framed by traditional gardens.",
      "A peaceful Arashiyama-inspired bamboo grove with cherry blossoms and stepping-stone paths.",
    ],
    China: [
      "The Great Wall winding over a line of mountain ridges, with stone parapets and watchtowers.",
      "A traditional red-and-gold palace inspired by Beijing's Forbidden City architecture.",
      "Tall, sculpted limestone pillars inspired by the dramatic Zhangjiajie mountain landscape.",
    ],
    Indonesia: [
      "Dramatic island cliffs with bright blue water and tropical scenery.",
      "A sunny Bali beach with palm trees, shoreline, and relaxed coastal vibes.",
      "A miniature of Borobudur with layered temple structure and surrounding greenery.",
    ],
  };
  const descriptions = curatedDescriptions[normalized];
  const regionLabels: Record<string, string> = {
    "Louvre Museum": "MUSEUM & CULTURE",
    "Nusa Penida": "CLIFFS & TURQUOISE SEA",
    "Bali Beach": "SAND, PALMS & OCEAN",
    "Borobudur": "TEMPLE LANDMARK",
  };
  const labels = spec.names.map((name, index) => ({
    name,
    region: regionLabels[name] || (index === 0 ? "SIGNATURE LANDMARK" : index === 1 ? "ICONIC LANDSCAPE" : "LOCAL HIGHLIGHT"),
    description: descriptions?.[index] || (index === 0
      ? "A miniature 3D scene inspired by " + name + " and its surrounding landscape."
      : "A little scene from " + name + ", part of the " + normalized + " story."),
  }));
  return { terrain: spec.terrain, landmarks: labels };
}

export default function DestinationScene3D({ country, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const sceneSpec = useMemo(() => countryScenes[country.trim()] || S("monument", "urban", country + " Heritage Landmark", "Local Landscape", "Cultural District"), [country]);

  useEffect(() => {
    if (!host.current) return;
    const el = host.current;
    const palette = country === "France"
      ? { ...palettes.urban, sky: "#e5edf1", ground: "#e8ddc9", base: "#b6a58c", water: "#80c4d0", hill: "#b5c39e", rock: "#9a8a7a", foliage: "#779779", accent: "#c98c79" }
      : country === "Japan"
        ? { ...palettes.alpine, sky: "#dcecf2", ground: "#e8dfcb", base: "#b8a98e", water: "#82c8d4", hill: "#aec59e", rock: "#8299a2", foliage: "#6b9277", accent: "#d78e9e" }
        : country === "China"
          ? { ...palettes.highlands, sky: "#e7e9e2", ground: "#e5d5b6", base: "#ad9673", water: "#83bec4", hill: "#aab991", rock: "#8f806e", foliage: "#688667", accent: "#b65d4e" }
          : country === "Indonesia"
            ? { ...palettes.tropical, sky: "#DDEAF3", ground: "#e8dfc5", base: "#b7a17e", water: "#7ccbdc", hill: "#a9c99d", rock: "#b5a084", foliage: "#639b75", accent: "#d9a77a" }
            : palettes[sceneSpec.terrain];
    const width = Math.max(1, el.clientWidth);
    const height = Math.max(1, el.clientHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.sky);
    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 80);
    camera.position.set(8.8, 7.4, 10.8);
    camera.lookAt(0, 0.72, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("aria-label", "Drag to rotate the " + country + " 3D miniature");
    renderer.domElement.setAttribute("role", "img");
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight("#fffaf0", "#81928b", 2.25);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff1d9", 3.2);
    sun.position.set(-5, 10, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
    sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
    sun.shadow.bias = -0.00018;
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#d8eaf2", 0.8);
    fill.position.set(6, 4, -5);
    scene.add(fill);

    const skyDecor = new THREE.Group();
    scene.add(skyDecor);
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 14), new THREE.MeshBasicMaterial({ color: "#fff0c7" }));
    sunDisc.position.set(-3.4, 3.55, -3.1);
    skyDecor.add(sunDisc);
    addCloud(skyDecor, 2.75, 3.35, -2.8, 0.8);
    addCloud(skyDecor, -2.4, 3.0, -3.3, 0.56);

    const world = new THREE.Group();
    scene.add(world);
    if (country === "France" || country === "Japan" || country === "China" || country === "Indonesia") {
      addPlatform(world, palette, false);
      if (country === "France") buildFranceShowcase(world, palette);
      else if (country === "Japan") buildJapanShowcase(world, palette);
      else if (country === "China") buildChinaShowcase(world, palette);
      else buildIndonesiaShowcase(world, palette);
    } else {
      addPlatform(world, palette);
      addLandscape(world, sceneSpec.terrain, palette);
      const hero = new THREE.Group();
      hero.position.set(0.05, 0.12, -0.05);
      hero.scale.setScalar(sceneSpec.kind === "mountain" || sceneSpec.kind === "glacier" || sceneSpec.kind === "fjord" ? 0.92 : 0.86);
      world.add(hero);
      buildLandmark(hero, sceneSpec.kind, palette);
      const supportingLandmarks = [
        { name: sceneSpec.names[1], x: -2.08, z: 0.35, scale: 0.38 },
        { name: sceneSpec.names[2], x: 2.08, z: 0.32, scale: 0.35 },
      ];
      supportingLandmarks.forEach(item => {
        const support = new THREE.Group();
        support.position.set(item.x, 0.1, item.z);
        support.scale.setScalar(item.scale);
        world.add(support);
        buildLandmark(support, inferLandmarkKind(item.name, sceneSpec.terrain), palette);
      });
    }

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velocity = 0;
    const pointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      event.preventDefault();
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      world.rotation.y += dx * 0.007;
      world.rotation.x = THREE.MathUtils.clamp(world.rotation.x + dy * 0.0035, -0.18, 0.16);
      velocity = dx * 0.00018;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const pointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try { renderer.domElement.releasePointerCapture(event.pointerId); } catch { /* Pointer capture may already be released. */ }
    };
    const pointerCancel = () => { dragging = false; velocity = 0; };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerCancel);
    renderer.domElement.addEventListener("lostpointercapture", pointerCancel);
    renderer.domElement.addEventListener("contextmenu", event => event.preventDefault());

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!dragging) {
        world.rotation.y += 0.00028 + velocity;
        velocity *= 0.94;
      }
      renderer.render(scene, camera);
    };
    animate();

    const resize = new ResizeObserver(() => {
      const nextWidth = Math.max(1, el.clientWidth);
      const nextHeight = Math.max(1, el.clientHeight);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    });
    resize.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerCancel);
      renderer.domElement.removeEventListener("lostpointercapture", pointerCancel);
      renderer.dispose();
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach(item => item.dispose());
          else material.dispose();
        }
      });
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [country, sceneSpec]);

  const names = sceneSpec.names;
  return (
    <div className="destination-scene-wrap">
      <div ref={host} className="destination-scene-canvas" aria-label={country + " interactive 3D miniature diorama"} />
      <div className="scene-labels">
        {names.map((name, index) => (
          <button
            key={name}
            className={active === index ? "selected" : ""}
            onClick={() => { setActive(index); onSelect(index); }}
          >
            {String(index + 1).padStart(2, "0")} · {name}
          </button>
        ))}
      </div>
      <span className="scene-hint">Drag to rotate · A miniature of {country}</span>
    </div>
  );
}
