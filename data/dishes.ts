import type { Dish, Equipment } from "@/lib/types";

/**
 * Our own simple recipes: grams of raw ingredient in one unit. Prices are estimates.
 * A recipe lists what a kitchen usually adds (onion, garlic, cashew, soy sauce), so that the diet and allergy filters see it.
 */
type I = [string, number][];
const d = (id: string, name: string, nameHi: string, aliases: string, unit: string, usualQty: number, cooking: Dish["cooking"], kind: Dish["kind"], ingredients: I, price?: number, packPrice?: number, needs?: Equipment): Dish =>
  ({ id, name, nameHi, aliases: aliases.split("|").filter(Boolean), unit, usualQty, cooking, kind, ingredients, price, packPrice, needs });

export const DISHES: Dish[] = [
  d("roti", "Roti", "रोटी", "chapati|chapatti|phulka|चपाती", "piece", 3, "light", "mess", [["atta", 30]]),
  d("rice", "Plain rice", "चावल", "rice|chawal|steamed rice|भात", "katori", 2, "light", "mess", [["rice", 50]]),
  d("jeera-rice", "Jeera rice", "जीरा राइस", "zeera rice", "katori", 2, "medium", "mess", [["rice", 50], ["oil", 4]]),
  d("dal", "Dal", "दाल", "toor dal|yellow dal|dal fry|sambar dal|अरहर दाल", "katori", 1, "medium", "mess", [["toor", 30], ["oil", 4], ["tomato", 20]]),
  d("dal-makhani", "Dal makhani", "दाल मखनी", "black dal|kali dal", "katori", 1, "medium", "mess", [["urad", 30], ["rajma", 8], ["butter", 8], ["milk", 20], ["garlic", 3]]),
  d("sambar", "Sambar", "सांभर", "sambhar", "katori", 1, "light", "mess", [["toor", 18], ["mixed-veg", 40], ["oil", 3]]),
  d("rajma-curry", "Rajma", "राजमा", "kidney bean curry", "katori", 1, "medium", "mess", [["rajma", 35], ["onion", 30], ["tomato", 30], ["oil", 6]]),
  d("chole", "Chole", "छोले", "chana masala|chickpea curry", "katori", 1, "medium", "mess", [["chana", 35], ["onion", 30], ["tomato", 30], ["oil", 7]]),
  d("moong-sprouts", "Moong sprouts", "अंकुरित मूंग", "sprouts", "katori", 1, "light", "mess", [["moong", 25], ["onion", 10], ["tomato", 10]]),
  d("veg-sabzi", "Mixed veg sabzi", "मिक्स सब्ज़ी", "mix veg|sabzi|sabji|सब्जी", "katori", 1, "medium", "mess", [["mixed-veg", 100], ["oil", 7]]),
  d("aloo-sabzi", "Aloo sabzi", "आलू सब्ज़ी", "aloo|potato curry|aloo jeera", "katori", 1, "medium", "mess", [["potato", 100], ["oil", 7], ["onion", 20]]),
  d("aloo-gobi", "Aloo gobi", "आलू गोभी", "gobi aloo", "katori", 1, "medium", "mess", [["potato", 50], ["cauliflower", 70], ["oil", 7]]),
  d("palak-paneer", "Palak paneer", "पालक पनीर", "", "katori", 1, "medium", "mess", [["spinach", 80], ["paneer", 35], ["oil", 6], ["garlic", 3]]),
  d("paneer-curry", "Paneer curry", "पनीर", "matar paneer|shahi paneer|paneer butter masala", "katori", 1, "medium", "mess", [["paneer", 45], ["onion", 30], ["tomato", 40], ["oil", 8], ["cashew", 8]]),
  d("egg-curry", "Egg curry", "अंडा करी", "anda curry", "katori", 1, "medium", "mess", [["egg", 100], ["onion", 30], ["tomato", 30], ["oil", 7]]),
  d("chicken-curry", "Chicken curry", "चिकन करी", "chicken", "katori", 1, "medium", "mess", [["chicken", 100], ["onion", 30], ["tomato", 30], ["oil", 9]]),
  d("curd-mess", "Curd", "दही", "dahi|raita", "katori", 1, "light", "mess", [["curd", 150]]),
  d("salad", "Salad", "सलाद", "", "plate", 1, "light", "mess", [["tomato", 50], ["onion", 30]]),
  d("paratha", "Aloo paratha", "आलू पराठा", "paratha|parantha", "piece", 2, "fried", "mess", [["atta", 45], ["potato", 50], ["oil", 8]]),
  d("poori", "Poori", "पूरी", "puri", "piece", 4, "fried", "mess", [["atta", 20], ["oil", 5]]),
  d("poha-plate", "Poha", "पोहा", "pohe", "plate", 1, "medium", "mess", [["poha", 60], ["peanut", 10], ["oil", 7], ["onion", 20]]),
  d("upma", "Upma", "उपमा", "", "plate", 1, "medium", "mess", [["semolina", 55], ["mixed-veg", 30], ["oil", 8]]),
  d("idli", "Idli", "इडली", "", "piece", 3, "light", "mess", [["rice", 18], ["urad", 7]]),
  d("dosa", "Dosa", "डोसा", "", "piece", 2, "medium", "mess", [["rice", 35], ["urad", 12], ["oil", 6]]),
  d("bread-butter", "Bread butter", "ब्रेड बटर", "bread|toast", "slice", 3, "light", "mess", [["maida", 22], ["butter", 5]]),
  d("milk-glass", "Milk", "दूध", "doodh", "glass", 1, "light", "mess", [["milk", 200]]),
  d("tea", "Tea", "चाय", "chai", "cup", 1, "light", "mess", [["milk", 50], ["sugar", 8]]),
  d("kheer", "Kheer", "खीर", "payasam", "katori", 1, "medium", "mess", [["milk", 120], ["rice", 12], ["sugar", 15], ["cashew", 5]]),
  d("chole-bhature", "Chole bhature", "छोले भटूरे", "bhature", "plate", 1, "fried", "mess", [["maida", 90], ["chana", 40], ["oil", 30], ["onion", 30]]),
  d("veg-pulao", "Veg pulao", "वेज पुलाव", "pulao|pulav", "plate", 1, "medium", "mess", [["rice", 90], ["mixed-veg", 60], ["oil", 10]]),
  d("khichdi", "Khichdi", "खिचड़ी", "", "plate", 1, "light", "mess", [["rice", 60], ["moong", 30], ["butter", 6]]),

  d("chicken-biryani", "Chicken biryani", "चिकन बिरयानी", "", "plate", 1, "medium", "outside", [["rice", 120], ["chicken", 120], ["oil", 20], ["onion", 40], ["curd", 30]], 220),
  d("veg-biryani", "Veg biryani", "वेज बिरयानी", "", "plate", 1, "medium", "outside", [["rice", 120], ["mixed-veg", 100], ["oil", 18], ["curd", 30]], 160),
  d("egg-biryani", "Egg biryani", "अंडा बिरयानी", "anda biryani", "plate", 1, "medium", "outside", [["rice", 120], ["egg", 100], ["oil", 18]], 160),
  d("chicken-roll", "Chicken roll", "चिकन रोल", "", "roll", 1, "fried", "outside", [["maida", 60], ["chicken", 70], ["oil", 14], ["onion", 20]], 120),
  d("paneer-roll", "Paneer roll", "पनीर रोल", "", "roll", 1, "fried", "outside", [["maida", 60], ["paneer", 50], ["oil", 12], ["onion", 20]], 110),
  d("egg-roll", "Egg roll", "अंडा रोल", "", "roll", 1, "fried", "outside", [["maida", 60], ["egg", 100], ["oil", 10]], 70),
  d("momos-veg", "Veg momos", "वेज मोमोज़", "momo|momos", "plate", 1, "light", "outside", [["maida", 80], ["mixed-veg", 80], ["oil", 6]], 80),
  d("momos-chicken", "Chicken momos", "चिकन मोमोज़", "", "plate", 1, "light", "outside", [["maida", 80], ["chicken", 70], ["oil", 6]], 110),
  d("masala-dosa", "Masala dosa", "मसाला डोसा", "", "piece", 1, "medium", "outside", [["rice", 60], ["urad", 20], ["potato", 80], ["oil", 14]], 90),
  d("veg-thali", "Veg thali", "वेज थाली", "thali", "plate", 1, "medium", "outside", [["atta", 90], ["rice", 60], ["toor", 30], ["mixed-veg", 100], ["curd", 80], ["oil", 16]], 150),
  d("chicken-thali", "Chicken thali", "चिकन थाली", "", "plate", 1, "medium", "outside", [["atta", 90], ["rice", 60], ["chicken", 120], ["oil", 18]], 220),
  d("pizza-slice", "Pizza slice", "पिज़्ज़ा", "pizza", "slice", 3, "medium", "outside", [["maida", 40], ["cheese", 20], ["oil", 4], ["tomato", 20], ["onion", 8], ["garlic", 1]], 70),
  d("burger", "Veg burger", "बर्गर", "burger", "piece", 1, "fried", "outside", [["maida", 60], ["potato", 60], ["oil", 14]], 90),
  d("chicken-burger", "Chicken burger", "चिकन बर्गर", "", "piece", 1, "fried", "outside", [["maida", 60], ["chicken", 80], ["oil", 14]], 140),
  d("fries", "French fries", "फ्राइज़", "fries", "portion", 1, "fried", "outside", [["potato", 150], ["oil", 16]], 90),
  d("samosa", "Samosa", "समोसा", "", "piece", 2, "fried", "outside", [["maida", 30], ["potato", 40], ["oil", 10]], 15),
  d("maggi", "Instant noodles", "मैगी", "maggi|noodles", "plate", 1, "medium", "outside", [["maida", 70], ["oil", 14], ["onion", 3], ["garlic", 1]], 50),
  d("fried-rice", "Veg fried rice", "फ्राइड राइस", "", "plate", 1, "fried", "outside", [["rice", 100], ["mixed-veg", 70], ["oil", 20], ["soy-sauce", 10]], 120),
  d("paneer-tikka", "Paneer tikka", "पनीर टिक्का", "", "plate", 1, "medium", "outside", [["paneer", 150], ["curd", 30], ["oil", 8], ["onion", 30], ["garlic", 5]], 200),
  d("tandoori-chicken", "Tandoori chicken", "तंदूरी चिकन", "grilled chicken", "half", 1, "medium", "outside", [["chicken", 250], ["curd", 30], ["oil", 10]], 240),

  d("roasted-chana", "Roasted chana", "भुना चना", "chana", "50 g", 1, "light", "addon", [["roasted-gram", 50]], 7, 20),
  d("sattu", "Sattu drink", "सत्तू", "", "30 g", 1, "light", "addon", [["roasted-gram", 30]], 3, 40),
  d("peanuts", "Peanuts", "मूंगफली", "moongfali", "30 g", 1, "light", "addon", [["peanut", 30]], 4, 20),
  d("soya", "Soya chunks", "सोया चंक्स", "soyabean", "30 g dry", 1, "light", "addon", [["soya-chunks", 30]], 4, 20, "kettle"),
  d("egg-boiled", "Boiled egg", "उबला अंडा", "egg|anda|अंडा", "egg", 2, "light", "addon", [["egg", 50]], 8, undefined, "kettle"),
  d("curd", "Curd cup", "दही कप", "", "200 g", 1, "light", "addon", [["curd", 200]], 16),
  d("milk", "Milk pack", "दूध पैकेट", "", "250 ml", 1, "light", "addon", [["milk", 250]], 16),
  d("paneer", "Raw paneer", "कच्चा पनीर", "", "50 g", 1, "light", "addon", [["paneer", 50]], 20, 90),

  d("banana", "Banana", "केला", "kela", "piece", 1, "light", "fruit", [["banana", 100]], 6),
  d("guava", "Guava", "अमरूद", "amrood", "piece", 1, "light", "fruit", [["guava", 120]], 12),
  d("apple", "Apple", "सेब", "seb", "piece", 1, "light", "fruit", [["apple", 150]], 30),
  d("papaya", "Papaya", "पपीता", "papita", "bowl", 1, "light", "fruit", [["papaya", 150]], 20),
  d("orange", "Orange", "संतरा", "santra", "piece", 1, "light", "fruit", [["orange", 130]], 15),
];
