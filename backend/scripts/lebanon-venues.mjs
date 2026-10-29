// Researched 2026-10-24. Photos link directly to the publisher, not search thumbnails.
const younesSource = "https://cafeyounes.com/en-lb/pages/locations";
const younes = (branch, city, address, description, photo) => ({
  name: `Café Younes — ${branch}`, type: "CAFE", city, address, description,
  imageUrl: `https://cafeyounes.com/cdn/shop/files/${photo}?width=1000`,
  sourceUrl: younesSource, imageSourceUrl: younesSource,
});
const assabilSource = "https://assabil.com/";
const library = (name, address, description, photo) => ({
  name, type: "LIBRARY", city: "Beirut", address, description,
  hasWifi: true,
  imageUrl: `https://assabil.com/wp-content/uploads/${photo}`,
  sourceUrl: assabilSource, imageSourceUrl: assabilSource,
});

export const lebanonVenues = [
  younes("Hamra", "Beirut", "Baalbeck Street, Hamra", "A coffeehouse in a 1950s Beirut house, with a hidden garden and live coffee roasting.", "CY-Hamra-Branch1.jpg"),
  younes("Sodeco", "Beirut", "Sodeco Square, Sodeco", "A neighborhood café serving coffee and food, frequented by students and professionals working on laptops.", "CY_-_April_2024_-_Website_Image_Sodeco_-_V1.png"),
  younes("Ashrafieh", "Beirut", "Lebanon Street, Ashrafieh", "A corner coffeehouse offering specialty beans, food and desserts, with sidewalk and terrace seating.", "Ashrafieh_Branch.png"),
  younes("Badaro", "Beirut", "Badaro Main Street, Badaro", "A neighborhood coffeehouse with freshly roasted beans, drinks and food, plus seating along a shaded sidewalk.", "CY-Badaro-1.jpg"),
  younes("Aley", "Aley", "Aley Center, Mount Lebanon", "A coffee roaster and café with a terrace overlooking Aley's entrance and a selection of freshly roasted beans.", "CYA_Website_c12000d1-a15a-4717-bf11-5d27c1a7269e.jpg"),
  younes("Tripoli", "Tripoli", "Riyad El Soloh Street, next to Monla Hospital, Jreij Building, ground floor", "A central Tripoli coffeehouse serving Café Younes blends and a menu of food and drinks.", "CY_-_April_2024_-_Website_Image_Tripoli_-_V1.png"),
  younes("Broumana", "Broumana", "Broumana Main Street, Rizk Plaza, ground floor", "A specialty coffeehouse in Broumana's pine-covered surroundings, serving coffee, snacks, desserts and freshly roasted beans.", "CY_-_April_2024_-_Website_Image_Broumana_-_V1.png"),
  younes("Zahle", "Zahle", "Ksara, facing Zahle Vehicle Registration Center", "A Ksara coffeehouse pairing signature coffee blends with international dishes and space for social gatherings.", "CY-_Zahle_Branch_2.png"),
  younes("Byblos", "Byblos", "Jbeil Main Souk", "A specialty coffee stop in Byblos's main souk, bringing Café Younes's roasting tradition to the historic city.", "Jbeil_Outlet_Picture.jpg"),
  {
    name: "Kalei Coffee Co. — Mar Mikhael", type: "CAFE", city: "Beirut",
    address: "Rue 54, Impasse 18, Mar Mikhael / Rmeil",
    description: "Kalei's original coffeehouse and roastery occupies the former Coconi House. Its preserved building and garden offer a leafy setting away from the surrounding streets.",
    imageUrl: "https://www.kaleicoffee.com/cdn/shop/files/Kalei_Rue54.jpg?width=1000",
    sourceUrl: "https://www.kaleicoffee.com/pages/locations", imageSourceUrl: "https://www.kaleicoffee.com/pages/locations",
  },
  {
    name: "Kalei Coffee Co. — Ras Beirut", type: "CAFE", city: "Beirut",
    address: "Mansour Jurdak Street, Ras Beirut",
    description: "A coffeehouse and roastery in a late nineteenth-century Lebanese home. A central bar leads to a backyard garden, with coffee and all-day dining.",
    imageUrl: "https://www.kaleicoffee.com/cdn/shop/files/Kalei_Caracas_RasBeirut.jpg?width=1000",
    sourceUrl: "https://www.kaleicoffee.com/pages/locations", imageSourceUrl: "https://www.kaleicoffee.com/pages/locations",
  },
  library("Elias Khoury Library — Bachoura", "Civil Defence Building, third floor, Basta Street, Bachoura", "Beirut's first and largest municipal public library, managed by ASSABIL. It offers a varied collection, a newspaper corner, a children's area and a computer station.", "WhatsApp-Image-2024-01-29-at-12.39.14-PM-222-1.jpg"),
  library("ASSABIL Geitawi Library", "Jesuit Public Garden, Rmeil, Geitawi", "A municipal public library set in Geitawi's Jesuit Garden. Its compact reading space includes a children's area and access to an enclosed garden for activities.", "Geitawi-e1672445755132.png"),
  library("ASSABIL Monnot Library", "Saint Joseph University Street, beside Monnot Theatre, Monnot", "A municipal public library with reading and working spaces for children and adults. ASSABIL provides books, internet access and cultural activities at this neighborhood branch.", "mono-6-scaled-e1639131463526.jpg"),
  {
    name: "Lebanese National Library", type: "LIBRARY", city: "Beirut",
    address: "Sanayeh, behind the Ministry of Interior",
    description: "Lebanon's national library preserves the country's printed heritage and provides reading halls for researchers, students and the public. Collections are consulted on site rather than borrowed; check visitor access before going.",
    imageUrl: "https://culture.gov.lb/img/fe_gallery/SAM_1728.JPG",
    sourceUrl: "https://culture.gov.lb/en/affiliates/national-library-sanayeh", imageSourceUrl: "https://culture.gov.lb/en/affiliates/national-library-sanayeh",
  },
  {
    name: "Beirut Digital District", type: "COWORKING", city: "Beirut",
    address: "Nassif El Yazgi Street, Bachoura, Beirut Digital District",
    description: "A business and technology campus with hot desks, dedicated workspaces and meeting rooms. Day and weekly passes are offered alongside longer memberships; workspace access requires booking or membership.",
    hasWifi: true,
    imageUrl: "https://beirutdigitaldistrict.com/wp-content/uploads/2025/09/Tour-The-Campus-3-e1757075523669-1024x426.png",
    sourceUrl: "https://beirutdigitaldistrict.com/", imageSourceUrl: "https://beirutdigitaldistrict.com/",
  },
  {
    name: "Berytech — Mathaf", type: "COWORKING", city: "Beirut",
    address: "Berytech Building, Damascus Road, Mathaf",
    description: "A coworking space near the National Museum and Saint Joseph University, with shared desks, Wi-Fi and meeting facilities. Daily, weekly and longer workspace packages are available.",
    hasWifi: true,
    imageUrl: "https://berytech.org/wp-content/uploads/2024/03/BDD-1-45-1024x684.jpg",
    sourceUrl: "https://berytech.org/offices/coworking-space-beirut/", imageSourceUrl: "https://berytech.org/offices/coworking-space-beirut/",
  },
  {
    name: "The B.Hive", type: "CAFE", city: "Beirut",
    address: "Mahatma Gandhi Street, Hamra",
    description: "A café and coworking hub combining coffee, food and work areas in Hamra. The venue also hosts community events and learning activities, bringing solo workers and groups together.",
    hasWifi: true,
    imageUrl: "https://bamleb.s3.eu-central-1.amazonaws.com/41a1fdadecde4576-133769871_3760802853976719_172181319114753471_n.jpg",
    sourceUrl: "https://www.thebhive.io/", imageSourceUrl: "https://www.bamleb.com/explore/coffee-shops/bhive",
  },
].map((venue) => ({ hasWifi: false, hasPowerOutlets: false, ...venue }));
