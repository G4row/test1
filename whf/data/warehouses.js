/* Warehouse finder — početni popis skladišta i distribucijskih centara oko 6 gradova (krug 35 km).
   Koordinate su PRIBLIŽNE (mjesto ili poslovna zona); točnu lokaciju aplikacija traži na Google Mapsu
   kad otvoriš skladište. "src" je izvor po kojem je unos provjeren (prosinac 2026).
   cat: food = hrana i hlađeno · retail = trgovački lanci · ecom = web-shop · 3pl = logistika · tech = industrija
   park: true = poslovna zona s više tvrtki */
window.WHF_HUBS = [
  { id: 'rotterdam', name: 'Rotterdam', lat: 51.9225, lng: 4.4792 },
  { id: 'tilburg', name: 'Tilburg', lat: 51.5555, lng: 5.0913 },
  { id: 'eindhoven', name: 'Eindhoven', lat: 51.4416, lng: 5.4697 },
  { id: 'amsterdam', name: 'Amsterdam', lat: 52.3676, lng: 4.9041 },
  { id: 'breda', name: 'Breda', lat: 51.5719, lng: 4.7683 },
  { id: 'venlo', name: 'Venlo', lat: 51.3704, lng: 6.1724 }
];

window.WHF_DATA = [
  /* ---- regija Tilburg / Waalwijk / Den Bosch / Veghel ---- */
  { id: 'w01', name: 'Albert Heijn DC Tilburg', co: 'Albert Heijn', place: 'Tilburg', addr: '', cat: 'retail', lat: 51.585, lng: 5.030, src: 'werk.ah.nl' },
  { id: 'w02', name: 'Jumbo DC Tilburg', co: 'Jumbo', place: 'Tilburg', addr: '', cat: 'retail', lat: 51.583, lng: 5.040, src: 'omroepbrabant.nl' },
  { id: 'w03', name: 'Coolblue DC Tilburg', co: 'Coolblue', place: 'Tilburg', addr: 'Vossenberg', cat: 'ecom', lat: 51.593, lng: 5.025, src: 'omroepbrabant.nl' },
  { id: 'w04', name: 'Tesla Tilburg', co: 'Tesla', place: 'Tilburg', addr: 'Vossenberg', cat: 'tech', lat: 51.594, lng: 5.020, src: 'omroepbrabant.nl' },
  { id: 'w05', name: 'Ingram Micro · de Bijenkorf', co: 'Ingram Micro', place: 'Tilburg', addr: '', cat: '3pl', lat: 51.588, lng: 5.035, src: 'brabantisbright.nl' },
  { id: 'w06', name: 'Rhenus Tilburg', co: 'Rhenus', place: 'Tilburg', addr: '', cat: '3pl', lat: 51.586, lng: 5.045, src: 'omroepbrabant.nl' },
  { id: 'w07', name: 'bol DC (Ingram Micro)', co: 'bol', place: 'Waalwijk', addr: 'Haven', cat: 'ecom', lat: 51.705, lng: 5.050, src: 'omroepbrabant.nl' },
  { id: 'w08', name: 'Spar DC Waalwijk', co: 'Spar', place: 'Waalwijk', addr: 'Haven', cat: 'retail', lat: 51.700, lng: 5.060, src: 'omroepbrabant.nl' },
  { id: 'w09', name: 'CEVA Logistics Waalwijk', co: 'CEVA Logistics', place: 'Waalwijk', addr: 'Veerweg 16', cat: '3pl', lat: 51.700, lng: 5.045, src: 'companydata.com' },
  { id: 'w10', name: "Jumbo DC 's-Hertogenbosch", co: 'Jumbo', place: "'s-Hertogenbosch", addr: 'Balkweg', cat: 'retail', lat: 51.720, lng: 5.285, src: 'omroepbrabant.nl' },
  { id: 'w11', name: 'Sligro DC Veghel', co: 'Sligro', place: 'Veghel', addr: '', cat: 'food', lat: 51.630, lng: 5.525, src: 'omroepbrabant.nl' },
  { id: 'w12', name: 'Jumbo DC Veghel', co: 'Jumbo', place: 'Veghel', addr: 'De Amert 409', cat: 'retail', lat: 51.627, lng: 5.540, src: 'officielebekendmakingen.nl' },
  { id: 'w13', name: 'DHL Supply Chain Veghel', co: 'DHL Supply Chain', place: 'Veghel', addr: 'Doornhoek', cat: '3pl', lat: 51.632, lng: 5.520, src: 'omroepbrabant.nl' },
  { id: 'w14', name: 'Kuehne+Nagel Veghel', co: 'Kuehne+Nagel', place: 'Veghel', addr: 'Doornhoek', cat: '3pl', lat: 51.634, lng: 5.515, src: 'omroepbrabant.nl' },
  { id: 'w15', name: 'Vanderlande Veghel', co: 'Vanderlande', place: 'Veghel', addr: '', cat: 'tech', lat: 51.612, lng: 5.530, src: 'omroepbrabant.nl' },

  /* ---- regija Eindhoven / Helmond / Son ---- */
  { id: 'w16', name: 'Lekkerland DC Son', co: 'Lekkerland', place: 'Son en Breugel', addr: '', cat: 'food', lat: 51.505, lng: 5.495, src: 'indeed.com' },
  { id: 'w17', name: 'Rhenus Son en Breugel', co: 'Rhenus', place: 'Son en Breugel', addr: '', cat: '3pl', lat: 51.500, lng: 5.505, src: 'solarmagazine.nl' },
  { id: 'w18', name: 'Bidfood Helmond', co: 'Bidfood', place: 'Helmond', addr: '', cat: 'food', lat: 51.495, lng: 5.630, src: 'randstad.nl' },
  { id: 'w19', name: 'Nunner Logistics Helmond', co: 'Nunner Logistics', place: 'Helmond', addr: '', cat: '3pl', lat: 51.485, lng: 5.635, src: 'ruimtelijkeplannen.nl' },
  { id: 'w20', name: 'Canpack Helmond', co: 'Canpack', place: 'Helmond', addr: '', cat: 'tech', lat: 51.490, lng: 5.625, src: 'ruimtelijkeplannen.nl' },
  { id: 'w21', name: 'ASML Veldhoven', co: 'ASML', place: 'Veldhoven', addr: '', cat: 'tech', lat: 51.405, lng: 5.413, src: 'omroepbrabant.nl' },
  { id: 'w22', name: 'DHL Supply Chain Eindhoven', co: 'DHL Supply Chain', place: 'Eindhoven', addr: '', cat: '3pl', lat: 51.460, lng: 5.420, src: 'jobbird.com' },
  { id: 'w23', name: 'Albert Heijn Home Shop Center Eindhoven', co: 'Albert Heijn', place: 'Eindhoven', addr: '', cat: 'ecom', lat: 51.455, lng: 5.440, src: 'wikipedia' },

  /* ---- regija Venlo / Venray ---- */
  { id: 'w24', name: 'DSV Venlo', co: 'DSV', place: 'Venlo', addr: 'Popeweg 50', cat: '3pl', lat: 51.390, lng: 6.110, src: 'dsv.com' },
  { id: 'w25', name: 'DSV Venray', co: 'DSV', place: 'Venray', addr: '', cat: '3pl', lat: 51.540, lng: 5.985, src: 'dsv.com' },
  { id: 'w26', name: 'DSV Sevenum (Greenport Venlo)', co: 'DSV', place: 'Sevenum', addr: 'Greenport Venlo', cat: '3pl', lat: 51.420, lng: 6.060, src: 'logistiek.nl' },
  { id: 'w27', name: 'Broekman Logistics Venlo', co: 'Broekman Logistics', place: 'Venlo', addr: '', cat: '3pl', lat: 51.392, lng: 6.105, src: 'broekmanlogistics.com' },
  { id: 'w28', name: 'Seacon Logistics Venlo', co: 'Seacon Logistics', place: 'Venlo', addr: '', cat: '3pl', lat: 51.385, lng: 6.115, src: 'maastrichtuniversity.nl' },
  { id: 'w29', name: 'vidaXL Venlo', co: 'vidaXL', place: 'Venlo', addr: '', cat: 'ecom', lat: 51.395, lng: 6.090, src: 'maastrichtuniversity.nl' },
  { id: 'w30', name: 'Arvato Supply Chain Venlo', co: 'Arvato', place: 'Venlo', addr: '', cat: '3pl', lat: 51.388, lng: 6.098, src: 'maastrichtuniversity.nl' },
  { id: 'w31', name: 'Fresh Park Venlo', co: 'više tvrtki', place: 'Venlo', addr: 'Fresh Park', cat: 'food', lat: 51.405, lng: 6.105, park: true, src: 'venlo.nl' },
  { id: 'w32', name: 'Albert Heijn DC Nieuw-Bergen', co: 'Albert Heijn', place: 'Nieuw-Bergen', addr: '', cat: 'retail', lat: 51.600, lng: 6.050, src: 'werk.ah.nl' },
  { id: 'w33', name: 'Lidl DC Venray', co: 'Lidl', place: 'Venray', addr: '', cat: 'retail', lat: 51.535, lng: 5.995, src: 'indeed.com' },
  { id: 'w34', name: 'Flex Venray', co: 'Flex', place: 'Venray', addr: '', cat: 'tech', lat: 51.545, lng: 5.990, src: 'goodman.com' },
  { id: 'w35', name: 'Herbalife EDC Venray', co: 'Herbalife', place: 'Venray', addr: '', cat: '3pl', lat: 51.542, lng: 5.995, src: 'goodman.com' },

  /* ---- regija Breda / Oosterhout / Roosendaal / Moerdijk ---- */
  { id: 'w36', name: 'DSV Moerdijk', co: 'DSV', place: 'Moerdijk', addr: 'Logistiek Park Moerdijk', cat: '3pl', lat: 51.665, lng: 4.605, src: 'dsv.com' },
  { id: 'w37', name: 'CEVA Logistics Oosterhout', co: 'CEVA Logistics', place: 'Oosterhout', addr: '', cat: '3pl', lat: 51.650, lng: 4.835, src: 'jooble.org' },
  { id: 'w38', name: 'Lidl DC Oosterhout', co: 'Lidl', place: 'Oosterhout', addr: '', cat: 'retail', lat: 51.655, lng: 4.845, src: 'solarmagazine.nl' },
  { id: 'w39', name: 'Kruidvat DC Oosterhout', co: 'Kruidvat', place: 'Oosterhout', addr: '', cat: 'retail', lat: 51.652, lng: 4.850, src: 'kruidvat.nl' },
  { id: 'w40', name: 'Albert Heijn Home Shop Center Oosterhout', co: 'Albert Heijn', place: 'Oosterhout', addr: '', cat: 'ecom', lat: 51.648, lng: 4.855, src: 'wikipedia' },
  { id: 'w41', name: 'Lidl DC Roosendaal (Borchwerf)', co: 'Lidl', place: 'Roosendaal', addr: 'Borchwerf', cat: 'retail', lat: 51.555, lng: 4.475, src: 'retaildetail.be' },
  { id: 'w42', name: 'Lidl e-commerce Roosendaal (Campus A58)', co: 'Lidl', place: 'Roosendaal', addr: 'Campus A58', cat: 'ecom', lat: 51.525, lng: 4.495, src: 'retaildetail.be' },
  { id: 'w43', name: 'Primark DC Roosendaal', co: 'Primark', place: 'Roosendaal', addr: 'Borchwerf', cat: 'retail', lat: 51.552, lng: 4.470, src: 'omroepbrabant.nl' },
  { id: 'w44', name: 'Hollister EDC Etten-Leur', co: 'Hollister', place: 'Etten-Leur', addr: '', cat: 'retail', lat: 51.575, lng: 4.615, src: 'groenewout.com' },

  /* ---- regija Rotterdam ---- */
  { id: 'w45', name: 'Zalando FC Bleiswijk (Ingram Micro)', co: 'Zalando', place: 'Bleiswijk', addr: '', cat: 'ecom', lat: 52.010, lng: 4.545, src: 'corporate.zalando.com' },
  { id: 'w46', name: 'Albert Heijn DC Pijnacker', co: 'Albert Heijn', place: 'Pijnacker', addr: '', cat: 'retail', lat: 52.015, lng: 4.400, src: 'wikipedia' },
  { id: 'w47', name: 'Albert Heijn Home Shop Center Bleiswijk', co: 'Albert Heijn', place: 'Bleiswijk', addr: '', cat: 'ecom', lat: 52.005, lng: 4.540, src: 'wikipedia' },
  { id: 'w48', name: 'Albert Heijn Home Shop Center Rotterdam', co: 'Albert Heijn', place: 'Rotterdam', addr: '', cat: 'ecom', lat: 51.895, lng: 4.420, src: 'wikipedia' },
  { id: 'w49', name: 'Bidfood Schiedam', co: 'Bidfood', place: 'Schiedam', addr: "'s-Gravelandseweg 391", cat: 'food', lat: 51.928, lng: 4.385, src: 'folderz.nl' },
  { id: 'w50', name: 'Bakker Barendrecht (verscentrum)', co: 'Bakker Barendrecht', place: 'Ridderkerk', addr: '', cat: 'food', lat: 51.870, lng: 4.585, src: 'logistiek.nl' },
  { id: 'w51', name: 'Lidl DC Waddinxveen', co: 'Lidl', place: 'Waddinxveen', addr: 'A12', cat: 'retail', lat: 52.050, lng: 4.640, src: 'solarmagazine.nl' },
  { id: 'w52', name: 'Aldi DC Zoetermeer', co: 'Aldi', place: 'Zoetermeer', addr: '', cat: 'retail', lat: 52.050, lng: 4.510, src: 'nhnieuws.nl' },
  { id: 'w53', name: 'GEODIS Rotterdam (Albrandswaard)', co: 'GEODIS', place: 'Rhoon', addr: 'Columbusstraat 25', cat: '3pl', lat: 51.862, lng: 4.430, src: 'geodis.com' },
  { id: 'w54', name: 'Distripark Eemhaven', co: 'više tvrtki', place: 'Rotterdam', addr: 'Eemhaven', cat: '3pl', lat: 51.880, lng: 4.420, park: true, src: 'thesis.eur.nl' },
  { id: 'w55', name: 'Distripark Botlek', co: 'više tvrtki', place: 'Rotterdam', addr: 'Botlek', cat: '3pl', lat: 51.875, lng: 4.300, park: true, src: 'thesis.eur.nl' },
  { id: 'w56', name: 'Distripark Maasvlakte', co: 'više tvrtki', place: 'Rotterdam', addr: 'Maasvlakte', cat: '3pl', lat: 51.955, lng: 4.030, park: true, src: 'thesis.eur.nl' },

  /* ---- regija Amsterdam / Zaandam / Schiphol / Almere ---- */
  { id: 'w57', name: 'Albert Heijn DC Zaandam', co: 'Albert Heijn', place: 'Zaandam', addr: 'Hoofdtocht 1', cat: 'retail', lat: 52.455, lng: 4.800, src: 'officielebekendmakingen.nl' },
  { id: 'w58', name: 'FIEGE Zaandam', co: 'FIEGE', place: 'Zaandam', addr: 'Daalderweg 1', cat: '3pl', lat: 52.445, lng: 4.790, src: 'fiege.com' },
  { id: 'w59', name: 'FIEGE Schiphol', co: 'FIEGE', place: 'Schiphol', addr: 'Pelikaanweg 1', cat: '3pl', lat: 52.300, lng: 4.775, src: 'fiege.com' },
  { id: 'w60', name: 'DSV Hoofddorp', co: 'DSV', place: 'Hoofddorp', addr: 'Incheonweg 17', cat: '3pl', lat: 52.285, lng: 4.715, src: 'companydata.com' },
  { id: 'w61', name: 'GEODIS Almere', co: 'GEODIS', place: 'Almere', addr: 'Rhijnauwen 4', cat: '3pl', lat: 52.335, lng: 5.225, src: 'geodis.com' },
  { id: 'w62', name: 'Albert Heijn Home Shop Center Amsterdam', co: 'Albert Heijn', place: 'Amsterdam', addr: '', cat: 'ecom', lat: 52.390, lng: 4.850, src: 'wikipedia' },
  { id: 'w63', name: 'Albert Heijn Home Shop Center Almere', co: 'Albert Heijn', place: 'Almere', addr: '', cat: 'ecom', lat: 52.340, lng: 5.230, src: 'wikipedia' },
  { id: 'w64', name: 'Bidfood Amsterdam', co: 'Bidfood', place: 'Amsterdam', addr: '', cat: 'food', lat: 52.390, lng: 4.840, src: 'folderz.nl' },
  { id: 'w65', name: 'Bidfood Hoofddorp', co: 'Bidfood', place: 'Hoofddorp', addr: '', cat: 'food', lat: 52.300, lng: 4.700, src: 'indeed.com' },
  { id: 'w66', name: 'Fokker Logistics Park', co: 'više tvrtki', place: 'Oude Meer', addr: 'Fokkerweg 300', cat: '3pl', lat: 52.290, lng: 4.795, park: true, src: 'prologis.com' },
  { id: 'w67', name: 'Efulfilment Europe Almere', co: 'Efulfilment Europe', place: 'Almere', addr: '', cat: 'ecom', lat: 52.360, lng: 5.200, src: 'themanifest.com' }
];
