// Tamil Nadu 38 Districts, Highway Graph, and 12 Crops Reference Data

export const TN_DISTRICTS = [
  { name: "Ariyalur", ta: "அரியலூர்", lat: 11.1401, lng: 79.0786, zone: "delta", mandi: "Ariyalur Uzhavar Sandhai" },
  { name: "Chengalpattu", ta: "செங்கல்பட்டு", lat: 12.6921, lng: 79.9765, zone: "north", mandi: "Chengalpattu Regulated Market" },
  { name: "Chennai", ta: "சென்னை", lat: 13.0827, lng: 80.2707, zone: "north", mandi: "Koyambedu Wholesale Market" },
  { name: "Coimbatore", ta: "கோயம்புத்தூர்", lat: 11.0168, lng: 76.9558, zone: "kongu", mandi: "Mettupalayam & MGR Market" },
  { name: "Cuddalore", ta: "கடலூர்", lat: 11.7480, lng: 79.7714, zone: "delta", mandi: "Panruti & Cuddalore Mandi" },
  { name: "Dharmapuri", ta: "தர்மபுரி", lat: 12.1211, lng: 78.1582, zone: "kongu", mandi: "Dharmapuri Agri Market" },
  { name: "Dindigul", ta: "திண்டுக்கல்", lat: 10.3624, lng: 77.9695, zone: "south", mandi: "Oddanchatram Vegetable Mandi" },
  { name: "Erode", ta: "ஈரோடு", lat: 11.3410, lng: 77.7172, zone: "kongu", mandi: "Erode Turmeric & Grain Mandi" },
  { name: "Kallakurichi", ta: "கள்ளக்குறிச்சி", lat: 11.7384, lng: 78.9639, zone: "north", mandi: "Kallakurichi Regulated Market" },
  { name: "Kanchipuram", ta: "காஞ்சிபுரம்", lat: 12.8342, lng: 79.7036, zone: "north", mandi: "Kanchipuram Grain Market" },
  { name: "Kanyakumari", ta: "கன்னியாகுமரி", lat: 8.0883, lng: 77.5385, zone: "south", mandi: "Vadasery Agri Market" },
  { name: "Karur", ta: "கரூர்", lat: 10.9601, lng: 78.0766, zone: "kongu", mandi: "Karur Regulated Market" },
  { name: "Krishnagiri", ta: "கிருஷ்ணகிரி", lat: 12.5186, lng: 78.2137, zone: "kongu", mandi: "Hosur & Pochampalli Mandi" },
  { name: "Madurai", ta: "மதுரை", lat: 9.9252, lng: 78.1198, zone: "south", mandi: "Mattuthavani Central Market" },
  { name: "Mayiladuthurai", ta: "மயிலாடுதுறை", lat: 11.1018, lng: 79.6520, zone: "delta", mandi: "Mayiladuthurai Paddy Market" },
  { name: "Nagapattinam", ta: "நாகப்பட்டினம்", lat: 10.7672, lng: 79.8449, zone: "delta", mandi: "Nagapattinam Delta Market" },
  { name: "Namakkal", ta: "நாமக்கல்", lat: 11.2189, lng: 78.1674, zone: "kongu", mandi: "Namakkal Agri Hub" },
  { name: "Nilgiris", ta: "நீலகிரி", lat: 11.4102, lng: 76.6950, zone: "hills", mandi: "Ooty & Coonoor Hill Mandi" },
  { name: "Perambalur", ta: "பெரம்பலூர்", lat: 11.2342, lng: 78.8807, zone: "delta", mandi: "Perambalur Onion Mandi" },
  { name: "Pudukkottai", ta: "புதுக்கோட்டை", lat: 10.3833, lng: 78.8001, zone: "delta", mandi: "Pudukkottai Grain Market" },
  { name: "Ramanathapuram", ta: "ராமநாதபுரம்", lat: 9.3639, lng: 78.8395, zone: "south", mandi: "Paramakudi Chilli Mandi" },
  { name: "Ranipet", ta: "ராணிப்பேட்டை", lat: 12.9229, lng: 79.3330, zone: "north", mandi: "Arcot Regulated Market" },
  { name: "Salem", ta: "சேலம்", lat: 11.6643, lng: 78.1460, zone: "kongu", mandi: "Leigh Bazaar Agri Mandi" },
  { name: "Sivaganga", ta: "சிவகங்கை", lat: 9.8433, lng: 78.4809, zone: "south", mandi: "Karaikudi Market" },
  { name: "Tenkasi", ta: "தென்காசி", lat: 8.9590, lng: 77.3152, zone: "south", mandi: "Pavoorchatram Vegetable Mandi" },
  { name: "Thanjavur", ta: "தஞ்சாவூர்", lat: 10.7870, lng: 79.1378, zone: "delta", mandi: "Thanjavur Delta Paddy Hub" },
  { name: "Theni", ta: "தேனி", lat: 10.0104, lng: 77.4768, zone: "south", mandi: "Cumbum & Theni Banana Mandi" },
  { name: "Thoothukudi", ta: "தூத்துக்குடி", lat: 8.7642, lng: 78.1348, zone: "south", mandi: "Kovilpatti & Tuticorin Mandi" },
  { name: "Tiruchirappalli", ta: "திருச்சிராப்பள்ளி", lat: 10.7905, lng: 78.7047, zone: "delta", mandi: "Gandhi Market Trichy" },
  { name: "Tirunelveli", ta: "திருநெல்வேலி", lat: 8.7139, lng: 77.7567, zone: "south", mandi: "Nainarkulam Wholesale Mandi" },
  { name: "Tirupattur", ta: "திருப்பத்தூர்", lat: 12.4950, lng: 78.5678, zone: "north", mandi: "Vaniyambadi Market" },
  { name: "Tiruppur", ta: "திருப்பூர்", lat: 11.1085, lng: 77.3411, zone: "kongu", mandi: "Palladam & Kangeyam Mandi" },
  { name: "Tiruvallur", ta: "திருவள்ளூர்", lat: 13.1438, lng: 79.9089, zone: "north", mandi: "Tiruvallur Regulated Market" },
  { name: "Tiruvannamalai", ta: "திருவண்ணாமலை", lat: 12.2253, lng: 79.0747, zone: "north", mandi: "Tiruvannamalai Groundnut Hub" },
  { name: "Tiruvarur", ta: "திருவாரூர்", lat: 10.7725, lng: 79.6369, zone: "delta", mandi: "Tiruvarur Paddy Market" },
  { name: "Vellore", ta: "வேலூர்", lat: 12.9165, lng: 79.1325, zone: "north", mandi: "Vellore Nethaji Market" },
  { name: "Viluppuram", ta: "விழுப்புரம்", lat: 11.9401, lng: 79.4861, zone: "north", mandi: "Tindivanam & Viluppuram Mandi" },
  { name: "Virudhunagar", ta: "விருதுநகர்", lat: 9.5680, lng: 77.9624, zone: "south", mandi: "Virudhunagar Spice & Cotton Mandi" }
];

// Actual Tamil Nadu National & State Highway Road Corridors (km)
// Used for Dijkstra shortest highway path when live OSRM is unavailable
export const TN_HIGHWAY_EDGES = [
  ["Chennai", "Tiruvallur", 44],
  ["Chennai", "Chengalpattu", 58],
  ["Chennai", "Kanchipuram", 74],
  ["Tiruvallur", "Kanchipuram", 48],
  ["Tiruvallur", "Ranipet", 76],
  ["Chengalpattu", "Kanchipuram", 38],
  ["Chengalpattu", "Viluppuram", 108],
  ["Kanchipuram", "Ranipet", 46],
  ["Kanchipuram", "Tiruvannamalai", 112],
  ["Ranipet", "Vellore", 28],
  ["Vellore", "Tirupattur", 84],
  ["Vellore", "Tiruvannamalai", 86],
  ["Tirupattur", "Krishnagiri", 48],
  ["Tirupattur", "Tiruvannamalai", 72],
  ["Krishnagiri", "Dharmapuri", 48],
  ["Dharmapuri", "Salem", 68],
  ["Dharmapuri", "Tiruvannamalai", 118],
  ["Viluppuram", "Tiruvannamalai", 64],
  ["Viluppuram", "Cuddalore", 44],
  ["Viluppuram", "Kallakurichi", 68],
  ["Viluppuram", "Perambalur", 118],
  ["Kallakurichi", "Salem", 94],
  ["Kallakurichi", "Perambalur", 68],
  ["Kallakurichi", "Cuddalore", 92],
  ["Cuddalore", "Mayiladuthurai", 78],
  ["Cuddalore", "Ariyalur", 98],
  ["Salem", "Namakkal", 52],
  ["Salem", "Erode", 64],
  ["Salem", "Perambalur", 104],
  ["Erode", "Tiruppur", 56],
  ["Erode", "Coimbatore", 100],
  ["Erode", "Karur", 66],
  ["Erode", "Namakkal", 62],
  ["Tiruppur", "Coimbatore", 52],
  ["Tiruppur", "Dindigul", 112],
  ["Tiruppur", "Karur", 86],
  ["Coimbatore", "Nilgiris", 86],
  ["Coimbatore", "Dindigul", 156],
  ["Nilgiris", "Erode", 142],
  ["Namakkal", "Karur", 38],
  ["Namakkal", "Tiruchirappalli", 88],
  ["Karur", "Tiruchirappalli", 82],
  ["Karur", "Dindigul", 76],
  ["Perambalur", "Ariyalur", 30],
  ["Perambalur", "Tiruchirappalli", 58],
  ["Ariyalur", "Thanjavur", 52],
  ["Ariyalur", "Mayiladuthurai", 74],
  ["Mayiladuthurai", "Tiruvarur", 42],
  ["Mayiladuthurai", "Nagapattinam", 56],
  ["Tiruvarur", "Nagapattinam", 26],
  ["Tiruvarur", "Thanjavur", 58],
  ["Thanjavur", "Tiruchirappalli", 58],
  ["Thanjavur", "Pudukkottai", 60],
  ["Tiruchirappalli", "Pudukkottai", 56],
  ["Tiruchirappalli", "Dindigul", 98],
  ["Tiruchirappalli", "Madurai", 136],
  ["Pudukkottai", "Sivaganga", 72],
  ["Pudukkottai", "Madurai", 112],
  ["Dindigul", "Madurai", 65],
  ["Dindigul", "Theni", 78],
  ["Madurai", "Theni", 76],
  ["Madurai", "Sivaganga", 48],
  ["Madurai", "Virudhunagar", 48],
  ["Madurai", "Ramanathapuram", 114],
  ["Sivaganga", "Ramanathapuram", 82],
  ["Sivaganga", "Virudhunagar", 78],
  ["Theni", "Virudhunagar", 96],
  ["Theni", "Tenkasi", 138],
  ["Virudhunagar", "Tenkasi", 94],
  ["Virudhunagar", "Thoothukudi", 98],
  ["Virudhunagar", "Tirunelveli", 108],
  ["Ramanathapuram", "Thoothukudi", 118],
  ["Thoothukudi", "Tirunelveli", 52],
  ["Tirunelveli", "Tenkasi", 56],
  ["Tirunelveli", "Kanyakumari", 86],
  ["Tenkasi", "Kanyakumari", 132]
];

export const CROPS = [
  {
    id: "tomato",
    name: "Tomato",
    ta: "தக்காளி",
    agmarknetName: "Tomato",
    category: "Vegetable",
    perishable: true,
    heatLimitC: 33,
    rainLimitMm: 8,
    windLimitKmh: 30,
    shelfLifeDays: 4,
    idealTempRange: "13°C – 18°C",
    yieldPerAcreKg: 9500,
    unitPack: "25 kg plastic crate",
    packKg: 25,
    basePriceKg: 34,
    volatility: 0.16,
    checklistEn: [
      "Harvest between 5:30 AM and 9:00 AM at breaker/pink stage for long-haul transit.",
      "Pre-cool crates under shade for 2 hours before loading; never pack wet fruit.",
      "Use ventilated 25 kg crates stacked max 5 high to avoid bottom bruising."
    ],
    checklistTa: [
      "தொலைதூர போக்குவரத்திற்கு காலை 5:30 – 9:00 மணிக்குள் இளஞ்சிவப்பு நிலையில் அறுவடை செய்யவும்.",
      "ஏற்றுவதற்கு முன் நிழலில் 2 மணி நேரம் ஆறவைக்கவும்; ஈரமான பழங்களை பேக் செய்யாதீர்கள்.",
      "காற்றோட்டமான 25 கிலோ பிளாஸ்டிக் கிரேட்களில் அதிகபட்சம் 5 அடுக்குகளாக அடுக்கவும்."
    ]
  },
  {
    id: "paddy",
    name: "Paddy",
    ta: "நெல்",
    agmarknetName: "Paddy(Dhan)(Common)",
    category: "Grain",
    perishable: false,
    heatLimitC: 41,
    rainLimitMm: 4,
    windLimitKmh: 38,
    shelfLifeDays: 180,
    idealTempRange: "15°C – 30°C",
    yieldPerAcreKg: 2400,
    unitPack: "60 kg gunny bag",
    packKg: 60,
    basePriceKg: 25.5,
    volatility: 0.04,
    checklistEn: [
      "Stop field irrigation 10 days before combine harvesting to bring grain moisture below 14%.",
      "Avoid harvesting if rain > 4 mm is forecast; wet grain triggers fungal heating.",
      "Keep tarpaulin sheets ready on open trucks during transit."
    ],
    checklistTa: [
      "தானிய ஈரப்பதம் 14% க்கு கீழ் வர அறுவடைக்கு 10 நாட்களுக்கு முன் நீர் பாய்ச்சுவதை நிறுத்தவும்.",
      "4 மி.மீ மேல் மழை முன்னறிவிப்பு இருந்தால் அறுவடையை தவிர்க்கவும்; ஈர நெல் பூஞ்சை பிடிக்கும்.",
      "போக்குவரத்தின் போது திறந்த லாரிகளில் தார்பாய்கள் தயாராக வைத்திருக்கவும்."
    ]
  },
  {
    id: "onion",
    name: "Onion (Shallot)",
    ta: "வெங்காயம்",
    agmarknetName: "Onion",
    category: "Bulb",
    perishable: false,
    heatLimitC: 37,
    rainLimitMm: 6,
    windLimitKmh: 35,
    shelfLifeDays: 45,
    idealTempRange: "20°C – 28°C",
    yieldPerAcreKg: 5200,
    unitPack: "40 kg mesh bag",
    packKg: 40,
    basePriceKg: 45,
    volatility: 0.14,
    checklistEn: [
      "Pull bulbs when 70% neck fall occurs; cure in windrows for 3 dry days.",
      "Pack strictly in breathable red mesh bags — never sealed polythene.",
      "Reject split or damp bulbs before dispatch to prevent lot spoilage."
    ],
    checklistTa: [
      "70% தண்டு சாய்ந்த பிறகு வெங்காயத்தை எடுத்து, 3 உலர் நாட்களுக்கு வயலில் உலர்த்தவும்.",
      "காற்றோட்டமான வலைப் பைகளில் (mesh bag) மட்டும் பேக் செய்யவும்; பாலிதீன் பைகளை தவிர்க்கவும்.",
      "மொத்த சரக்கும் கெடுவதை தடுக்க ஈரமான அல்லது உடைந்த வெங்காயத்தை அகற்றவும்."
    ]
  },
  {
    id: "turmeric",
    name: "Turmeric",
    ta: "மஞ்சள்",
    agmarknetName: "Turmeric",
    category: "Spice",
    perishable: false,
    heatLimitC: 42,
    rainLimitMm: 5,
    windLimitKmh: 40,
    shelfLifeDays: 365,
    idealTempRange: "18°C – 30°C",
    yieldPerAcreKg: 2100,
    unitPack: "50 kg jute sack",
    packKg: 50,
    basePriceKg: 139,
    volatility: 0.06,
    checklistEn: [
      "Harvest when leaves turn yellow and dry completely (8–9 months post-planting).",
      "Boil, cure, and sun-dry fingers to <10% moisture before polishing.",
      "Store and ship in dry 50 kg jute sacks off the truck floor using pallets."
    ],
    checklistTa: [
      "இலைகள் மஞ்சளாகி காய்ந்த பிறகு (8–9 மாதங்கள்) மஞ்சளை தோண்டி எடுக்கவும்.",
      "வேகவைத்து, ஈரப்பதம் 10% க்கு கீழ் வரும் வரை வெயிலில் உலர்த்தி பாலிஷ் செய்யவும்.",
      "லாரி தளத்தில் பலகை விரித்து உலர்ந்த 50 கிலோ சணல் மூட்டைகளில் ஏற்றவும்."
    ]
  },
  {
    id: "banana",
    name: "Banana",
    ta: "வாழைப்பழம்",
    agmarknetName: "Banana",
    category: "Fruit",
    perishable: true,
    heatLimitC: 32,
    rainLimitMm: 10,
    windLimitKmh: 26,
    shelfLifeDays: 5,
    idealTempRange: "13°C – 15°C",
    yieldPerAcreKg: 14000,
    unitPack: "15 kg cushioned box / bunch",
    packKg: 15,
    basePriceKg: 41,
    volatility: 0.11,
    checklistEn: [
      "Cut bunches at 80–85% maturity; avoid high-wind harvest days that scar fruit.",
      "De-sap stems and cushion bunches with dry banana leaves or foam sheets.",
      "For journeys > 150 km in > 32°C weather, prefer Reefer Van or night transit."
    ],
    checklistTa: [
      "80–85% முதிர்ச்சியில் குலைகளை வெட்டவும்; அதிக காற்று வீசும் நாட்களில் வெட்டுவதை தவிர்க்கவும்.",
      "பால் வடித்த பின் உலர்ந்த வாழை இலை அல்லது நுரைத் தாளால் குலைகளுக்கு மெத்தை அமைக்கவும்.",
      "32°C க்கு மேல் 150 கி.மீ தூரத்திற்கு மேல் குளிர்பதன வாகனம் அல்லது இரவு நேர பயணத்தை தேர்ந்தெடுக்கவும்."
    ]
  },
  {
    id: "sugarcane",
    name: "Sugarcane",
    ta: "கரும்பு",
    agmarknetName: "Sugarcane",
    category: "Cash Crop",
    perishable: false,
    heatLimitC: 42,
    rainLimitMm: 12,
    windLimitKmh: 40,
    shelfLifeDays: 3,
    idealTempRange: "Ambient",
    yieldPerAcreKg: 38000,
    unitPack: "1000 kg tied bundle",
    packKg: 1000,
    basePriceKg: 3.4,
    volatility: 0.03,
    checklistEn: [
      "Coordinate cutting strictly within 24 hours of mill/buyer slot to retain sucrose recovery.",
      "Ensure clean ground-level cut without trash or mud."
    ],
    checklistTa: [
      "சர்க்கரை அளவு குறையாமல் இருக்க ஆலை அனுமதி நேரத்திற்கு 24 மணி நேரத்திற்குள் வெட்டவும்.",
      "மண் மற்றும் சருகு இல்லாமல் தரை மட்டத்தில் சுத்தமாக வெட்டவும்."
    ]
  },
  {
    id: "groundnut",
    name: "Groundnut",
    ta: "நிலக்கடலை",
    agmarknetName: "Groundnut",
    category: "Oilseed",
    perishable: false,
    heatLimitC: 40,
    rainLimitMm: 4,
    windLimitKmh: 36,
    shelfLifeDays: 120,
    idealTempRange: "15°C – 26°C",
    yieldPerAcreKg: 1100,
    unitPack: "40 kg gunny bag",
    packKg: 40,
    basePriceKg: 74,
    volatility: 0.05,
    checklistEn: [
      "Harvest during dry clear weather; strip pods and dry to 8% moisture to stop aflatoxin.",
      "Keep tarpaulin sealed tightly during monsoon corridor transit."
    ],
    checklistTa: [
      "வெயில் காலத்தில் அறுவடை செய்து, ஈரப்பதம் 8% ஆகும் வரை உலர்த்தவும்.",
      "மழைக்கால பயணத்தின் போது தார்பாய் நன்றாக மூடப்பட்டிருப்பதை உறுதி செய்யவும்."
    ]
  },
  {
    id: "cotton",
    name: "Cotton",
    ta: "பருத்தி",
    agmarknetName: "Cotton",
    category: "Fiber",
    perishable: false,
    heatLimitC: 42,
    rainLimitMm: 3,
    windLimitKmh: 35,
    shelfLifeDays: 180,
    idealTempRange: "Dry Ambient",
    yieldPerAcreKg: 850,
    unitPack: "50 kg bale",
    packKg: 50,
    basePriceKg: 72,
    volatility: 0.06,
    checklistEn: [
      "Pick only fully burst dry bolls after morning dew evaporates (~10 AM onwards).",
      "Rain > 3 mm discolors lint and slashes grade — pause picking before showers."
    ],
    checklistTa: [
      "காலை பனி காய்ந்த பிறகு (10 மணிக்கு மேல்) நன்கு வெடித்த உலர்ந்த பஞ்சை மட்டும் எடுக்கவும்.",
      "3 மி.மீ மழை கூட பஞ்சின் தரத்தை குறைக்கும்; மழைக்கு முன் பறிப்பதை நிறுத்தவும்."
    ]
  },
  {
    id: "coconut",
    name: "Coconut",
    ta: "தேங்காய்",
    agmarknetName: "Coconut",
    category: "Plantation",
    perishable: false,
    heatLimitC: 42,
    rainLimitMm: 18,
    windLimitKmh: 35,
    shelfLifeDays: 60,
    idealTempRange: "20°C – 32°C",
    yieldPerAcreKg: 4800,
    unitPack: "50 kg sack",
    packKg: 50,
    basePriceKg: 36,
    volatility: 0.07,
    checklistEn: [
      "Sort mature brown nuts by size grade; avoid wind > 35 km/h during tree climbing.",
      "Ventilate loads on long-haul trucks to avoid sprouting."
    ],
    checklistTa: [
      "முற்றிய தேங்காய்களை அளவு வாரியாக தரம் பிரிக்கவும்; 35 கி.மீ/மணி காற்றில் மரம் ஏறுவதை தவிர்க்கவும்.",
      "நீண்ட தூர பயணத்தில் முளைப்பு வராமல் இருக்க காற்றோட்டமாக அடுக்கவும்."
    ]
  },
  {
    id: "chilli",
    name: "Chilli (Dry/Fresh)",
    ta: "மிளகாய்",
    agmarknetName: "Chilli Red",
    category: "Spice",
    perishable: true,
    heatLimitC: 36,
    rainLimitMm: 5,
    windLimitKmh: 34,
    shelfLifeDays: 14,
    idealTempRange: "15°C – 25°C",
    yieldPerAcreKg: 1800,
    unitPack: "30 kg gunny / crate",
    packKg: 30,
    basePriceKg: 148,
    volatility: 0.09,
    checklistEn: [
      "Dry red pods on clean tarpaulins/cement yards; avoid rain contact to preserve color.",
      "Pack gently in 30 kg sacks without over-compressing pods."
    ],
    checklistTa: [
      "சிவப்பு மிளகாயை சுத்தமான தார்பாய் அல்லது சிமெண்ட் களத்தில் உலர்த்தவும்; மழை படாமல் காக்கவும்.",
      "நசுங்காதவாறு 30 கிலோ மூட்டைகளில் மெதுவாக அடுக்கவும்."
    ]
  },
  {
    id: "brinjal",
    name: "Brinjal",
    ta: "கத்திரிக்காய்",
    agmarknetName: "Brinjal",
    category: "Vegetable",
    perishable: true,
    heatLimitC: 33,
    rainLimitMm: 9,
    windLimitKmh: 30,
    shelfLifeDays: 4,
    idealTempRange: "12°C – 16°C",
    yieldPerAcreKg: 8200,
    unitPack: "20 kg ventilated basket",
    packKg: 20,
    basePriceKg: 31,
    volatility: 0.15,
    checklistEn: [
      "Harvest glossy tender fruits early morning with calyx intact.",
      "Dispatch within 12 hours; keep out of direct sun above 33°C."
    ],
    checklistTa: [
      "இளமையான பளபளப்பான காய்களை காம்புடன் அதிகாலையில் அறுவடை செய்யவும்.",
      "12 மணி நேரத்திற்குள் சந்தைக்கு அனுப்பவும்; 33°C க்கு மேல் வெயிலில் வைக்காதீர்கள்."
    ]
  },
  {
    id: "mango",
    name: "Mango",
    ta: "மாம்பழம்",
    agmarknetName: "Mango",
    category: "Fruit",
    perishable: true,
    heatLimitC: 34,
    rainLimitMm: 10,
    windLimitKmh: 25,
    shelfLifeDays: 6,
    idealTempRange: "13°C – 16°C",
    yieldPerAcreKg: 4500,
    unitPack: "20 kg CFB carton",
    packKg: 20,
    basePriceKg: 68,
    volatility: 0.12,
    checklistEn: [
      "Harvest with 1 cm stalk intact using pole harvesters to avoid sap burn.",
      "Desap upside down on racks for 4 hours before packing in CFB cartons."
    ],
    checklistTa: [
      "கறை படியாமல் இருக்க 1 செ.மீ காம்புடன் பறிப்புக் கருவி மூலம் அறுவடை செய்யவும்.",
      "அட்டைப் பெட்டிகளில் அடுக்குவதற்கு முன் 4 மணி நேரம் பால் வடிய வைக்கவும்."
    ]
  }
];

export function getDistrict(name) {
  return TN_DISTRICTS.find(d => d.name === name) || TN_DISTRICTS[0];
}

export function getCrop(id) {
  return CROPS.find(c => c.id === id) || CROPS[0];
}

export function getDistrictLabel(name, lang) {
  const d = getDistrict(name);
  return lang === "ta" ? d.ta : d.name;
}

export function getCropLabel(id, lang) {
  const c = getCrop(id);
  return lang === "ta" ? c.ta : c.name;
}

// Deterministic calibrated 30-day mandi series per crop + district
// Overcome later by live Agmarknet records + live Buyer Quotes
export function generateCalibratedSeries(cropId, districtName, buyerPrices = [], liveAgmarknetPrice = null) {
  const crop = getCrop(cropId);
  const district = getDistrict(districtName);
  let seed = 0;
  for (const ch of (crop.id + ":" + district.name)) {
    seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  }

  // Regional price differential (metros like Chennai/Coimbatore slightly higher than farm-gate hubs)
  const zoneMult = district.zone === "north" ? 1.07 : district.zone === "kongu" ? 1.02 : district.zone === "hills" ? 1.05 : 0.97;
  const base = liveAgmarknetPrice ? Number(liveAgmarknetPrice) : crop.basePriceKg * zoneMult;

  const series = [];
  const today = new Date("2026-12-03T00:00:00");
  for (let i = 29; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const wave = Math.sin((i + (seed % 11)) * 0.34) * (crop.volatility * 0.55);
    const micro = (((seed * (i + 7)) % 100) / 100 - 0.5) * (crop.volatility * 0.45);
    const trend = ((29 - i) / 29) * 0.03 * ((seed % 3) - 1);
    let price = base * (1 + wave + micro + trend);
    price = Math.max(2, Math.round(price * 10) / 10);
    series.push({
      date: dt.toISOString().slice(0, 10),
      price,
      source: liveAgmarknetPrice && i === 0 ? "Agmarknet Live" : "TN Mandi Benchmark"
    });
  }

  // Incorporate active verified buyer quotes for this crop & district on today's point
  const matchingQuotes = buyerPrices.filter(
    q => q.crop === cropId && q.district === districtName
  );
  if (matchingQuotes.length > 0) {
    const avgQuote = matchingQuotes.reduce((s, q) => s + Number(q.pricePerKg), 0) / matchingQuotes.length;
    series[series.length - 1].buyerQuotePrice = Math.round(avgQuote * 10) / 10;
    series[series.length - 1].price = Math.round(((series[series.length - 1].price * 0.4) + (avgQuote * 0.6)) * 10) / 10;
    series[series.length - 1].source = "Verified Buyer Quote";
  }

  return series;
}
