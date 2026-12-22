import { simpleFaker as faker } from "@faker-js/faker";
import type { Product, Catalogue, Review } from "@/types/catalogue";
import { slug, image } from "@/lib/format";

const departments = [
  "Phones & Tablets|Smartphones|Tablets|Smart watches",
  "Electronics|Headphones|Televisions|Earbuds|Speakers",
  "Computing|Laptops|Computer mice",
  "Appliances|Air fryers|Blenders|Kettles|Toasters",
  "Fashion|Shirts|Sneakers|Handbags|Crossbody bags",
  "Health & Beauty|Body lotion|Face cream",
  "Home & Office|Armchairs|Desk lamps",
  "Supermarket|Fresh fruit|Vegetables",
  "Baby Products|Soft toys|Wooden toys",
  "Sporting Goods|Football|Weights",
  "Gaming|Controllers|Headsets",
  "Automobile|Tyres|Car care",
];
const categories = departments.map((line, image) => {
  const [name, ...subs] = line.split("|");
  return { name, image, slug: slug(name), subs };
});
// department, subcategory, display name, starting price
const inventory: [number, number, string, number][] = [
  [0, 0, "Nova 5G Smartphone", 189500],
  [1, 0, "Wireless Over-Ear Headphones", 32900],
  [2, 0, "SlimBook 14″ Laptop", 395000],
  [3, 0, "Digital Air Fryer 6L", 74000],
  [4, 0, "Cotton Resort Shirt", 8500],
  [5, 0, "Shea Body Lotion 400ml", 5400],
  [6, 0, "Velvet Lounge Chair", 98500],
  [7, 0, "Fresh Bananas 1kg", 2100],
  [8, 0, "Plush Teddy Bear", 8900],
  [9, 0, "Match Football", 12500],
  [10, 0, "Wireless Game Controller", 29000],
  [11, 0, "All-season Tyre 205/55 R16", 83000],
  [1, 2, "Air Buds with Charging Case", 15900],
  [4, 2, "Structured Tote Bag", 24500],
  [0, 2, "Active Smart Watch", 21900],
  [3, 2, "Steel Electric Kettle 1.7L", 13200],
  [0, 1, "10″ HD Tablet", 119000],
  [1, 1, "43″ Smart LED TV", 248000],
  [2, 1, "Silent Wireless Mouse", 6700],
  [3, 1, "Glass Jug Blender", 34600],
  [4, 1, "Everyday Sneakers", 15900],
  [5, 1, "Moisturising Face Cream", 4600],
  [6, 1, "Brass Reading Lamp", 23000],
  [7, 1, "Fresh Tomatoes 1kg", 1800],
  [8, 1, "Wooden Toy Truck", 7200],
  [9, 1, "Dumbbell Set", 14900],
  [10, 1, "Gaming Headset", 24600],
  [11, 1, "Handheld Car Vacuum", 17300],
  [0, 0, "Solar Pro Smartphone", 279000],
  [4, 3, "Leather Crossbody Bag", 19800],
  [1, 3, "Portable Bluetooth Speaker", 27000],
  [3, 3, "Two Slice Toaster", 14800],
];
const names =
  "Oriki Zuno Kora Vela Adireya Omi Iroko Farmora Tinu Kiki Rayo Faro".split(
    " ",
  );
const brands = Array.from(
  { length: 120 },
  (_, i) =>
    names[i % 12] +
    [
      "",
      " One",
      " Lagos",
      " Studio",
      " Plus",
      " Select",
      " Pro",
      " Life",
      " Gold",
      " Works",
    ][Math.floor(i / 12)],
);
const cities = ["Lagos", "Ibadan", "Abuja", "Kano", "Enugu", "Port Harcourt"];
const sellers = Array.from({ length: 60 }, (_, i) => {
  const storeName = brands[i] + (i < 10 ? " Official Store" : " Market");
  return {
    slug: slug(storeName),
    storeName,
    isOfficial: i < 10,
    followers: 280 + i * 313,
    score: 99 - (i % 10),
    city: cities[i % 6],
    joinedAt: String(2018 + (i % 7)),
  };
});
export function seed(): Catalogue {
  faker.seed(2026);
  const products: Product[] = Array.from({ length: 1200 }, (_, i) => {
    const index = i % 32;
    const [c, j, title, base] = inventory[index];
    const cat = categories[c],
      sub = cat.subs[j];
    const set = Math.floor(i / 32);
    const brand = brands[c + 12 * (set % 10)];
    const seller = sellers[c + 12 * (set % 5)];
    const price = Math.round((base * (1 + (set % 7) * 0.045)) / 50) * 50;
    const stock =
      i === 39 || i >= 1105 ? 0 : faker.number.int({ min: 2, max: 50 });
    const id = "K" + (10001 + i);
    const name = brand + " " + title + (set >= 10 ? " " + id : "");
    const phone = sub === "Smartphones",
      wear = [4, 20].includes(index);
    const images = [
      image(index),
      ...["detail", "close", "side", "finish"].map(
        (v) => "/images/" + index + "-" + v + ".webp",
      ),
    ];
    const sizes = phone
      ? ["128GB", "256GB", "512GB"]
      : wear
        ? index === 20
          ? ["39", "41", "42"]
          : ["M", "L", "XL"]
        : ["Standard", "Plus", "Max"];
    const variants =
      phone || wear || ([1, 2, 3, 10, 14, 16].includes(index) && set < 35)
        ? sizes.map((size, k) => ({
            sku: id + "-" + k,
            size,
            colour: "Original",
            price: price + k * (phone ? 25000 : 1000),
            stock: k === 2 ? 0 : Math.ceil(stock / (k + 1)),
            image: images[k],
          }))
        : [];
    const specs: Record<string, string> = {
      Category: sub,
      Brand: brand,
      Colour:
        "Teal Black Silver Black Orange Peach Olive Yellow Beige White White Black Ivory Tan Black Silver Black Black Black Silver Beige White Gold Red Natural Blue Black Black Gold Brown Black White".split(
          " ",
        )[index],
    };
    if (phone) {
      const alternate = index === 0 ? 28 : 0;
      const colour = alternate === 28 ? "Gold" : "Teal";
      const offset = images.length;
      images.push(
        image(alternate),
        ...["detail", "close", "side", "finish"].map(
          (v) => "/images/" + alternate + "-" + v + ".webp",
        ),
      );
      variants.forEach((x) => {
        x.colour = specs.Colour;
      });
      variants.push(
        ...variants.map((x, k) => ({
          ...x,
          sku: x.sku + "B",
          colour,
          price: x.price + 3000,
          image: images[offset + k],
        })),
      );
    }
    if (phone || index === 16)
      Object.assign(specs, {
        RAM: set % 2 ? "6GB" : "8GB",
        Storage: "128GB",
        Screen: phone ? "6.5″" : "10″",
      });
    return {
      id,
      slug: slug(name + "-" + i),
      name,
      price,
      stock,
      images,
      brand,
      seller: seller.slug,
      category: cat.slug,
      sub,
      variants,
      specs,
      description:
        title +
        " from " +
        brand +
        ". " +
        [
          "Stay connected at home and on the move.",
          "Bring clear sound and vivid entertainment into your space.",
          "Build a comfortable setup for work or study.",
          "Make everyday kitchen prep simpler.",
          "Refresh your everyday wardrobe.",
          "A simple addition to your daily skincare routine.",
          "Add character to a favourite corner.",
          "Fresh produce sourced from local markets.",
          "Made for little hands and everyday play.",
          "Get ready for your next training session.",
          "Complete your home gaming setup.",
          "Keep your vehicle ready for the road.",
        ][c],
      oldPrice:
        i < 300
          ? Math.round(price / [0.65, 0.75, 0.5, 0.8, 0.6][i % 5] / 100) * 100
          : undefined,
      rating: faker.number.int({ min: 19, max: 25 }) / 5,
      express: i % 3 !== 2,
      official: seller.isOfficial,
      origin: set % 4 === 3 ? "Abroad" : "Nigeria",
      flash: i < 40,
      daysOld: set * 3 + (i % 9),
      sales: 2000 - i,
    };
  });
  const now = Date.now();
  const endsAt = (Math.floor(now / 86400000) + 1) * 86400000;
  return { products, brands, categories, sellers, endsAt };
}
export function reviews(p: Product): Review[] {
  return [
    "Ada Okafor",
    "Tunde Bello",
    "Amina Yusuf",
    "Efe James",
    "Bisi Lawal",
  ].map((name, i) => ({
    name,
    verified: i !== 3,
    photo: i === 0 && p.sales % 4 !== 0,
    score: Math.floor(p.rating) + Number(i < Math.round((p.rating % 1) * 5)),
    text: [
      "Looks just like the photos. Arrived safely in Ibadan.",
      "Good value for the price.",
      "The seller answered my questions quickly.",
      "Packaging could be better.",
      "Happy with my purchase.",
    ][i],
  }));
}
