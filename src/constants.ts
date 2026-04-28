export const CHENNAI_CENTER = { lat: 13.0827, lng: 80.2707 };

export const SEED_LOCATIONS = [
  // CENTRAL
  { name: "Central Metro", type: "METRO" as const, lat: 13.0827, lng: 80.2707, capacity: 1000, crowd: 450, parking: 50 },
  { name: "Egmore Station", type: "METRO" as const, lat: 13.0783, lng: 80.2648, capacity: 1000, crowd: 600, parking: 40 },
  { name: "Mylapore Tank", type: "BUS" as const, lat: 13.0330, lng: 80.2687, capacity: 800, crowd: 200, parking: 20 },
  { name: "Pondy Bazaar", type: "BUS" as const, lat: 13.0401, lng: 80.2337, capacity: 1200, crowd: 650, parking: 10 },
  { name: "T Nagar Bus Stop", type: "BUS" as const, lat: 13.0324, lng: 80.2307, capacity: 1500, crowd: 800, parking: 30 },
  { name: "Nungambakkam Jct", type: "BUS" as const, lat: 13.0583, lng: 80.2450, capacity: 250, crowd: 180, parking: 30 },
  { name: "Royapettah Clock", type: "BUS" as const, lat: 13.0533, lng: 80.2633, capacity: 250, crowd: 180, parking: 20 },
  { name: "Royapuram Node", type: "BUS" as const, lat: 13.1137, lng: 80.2954, capacity: 800, crowd: 300, parking: 10 },
  
  // SOUTH
  { name: "Adyar Parking", type: "PARKING" as const, lat: 13.0067, lng: 80.2578, capacity: 500, crowd: 150, parking: 300 },
  { name: "Besant Nagar", type: "PARKING" as const, lat: 13.0003, lng: 80.2667, capacity: 1000, crowd: 400, parking: 500 },
  { name: "Velachery Station", type: "METRO" as const, lat: 12.9791, lng: 80.2196, capacity: 1000, crowd: 300, parking: 150 },
  { name: "Guindy Estate", type: "METRO" as const, lat: 13.0100, lng: 80.2200, capacity: 1000, crowd: 280, parking: 100 },
  { name: "Saidapet Node", type: "METRO" as const, lat: 13.0200, lng: 80.2200, capacity: 1000, crowd: 120, parking: 10 },
  { name: "Tambaram West", type: "BUS" as const, lat: 12.9249, lng: 80.1167, capacity: 2000, crowd: 900, parking: 120 },
  { name: "Chromepet GST", type: "BUS" as const, lat: 12.9515, lng: 80.1408, capacity: 1000, crowd: 300, parking: 60 },
  { name: "Sholinganallur Jct", type: "BUS" as const, lat: 12.9010, lng: 80.2279, capacity: 1000, crowd: 400, parking: 200 },
  { name: "OMR Thoraipakkam", type: "PARKING" as const, lat: 12.9150, lng: 80.2310, capacity: 600, crowd: 400, parking: 200 },
  { name: "Navalur OMR", type: "BUS" as const, lat: 12.8465, lng: 80.2259, capacity: 1200, crowd: 500, parking: 50 },
  { name: "Siruseri IT", type: "BUS" as const, lat: 12.8273, lng: 80.2192, capacity: 2000, crowd: 800, parking: 300 },
  
  // NORTH
  { name: "Perambur Node", type: "METRO" as const, lat: 13.1112, lng: 80.2450, capacity: 800, crowd: 300, parking: 30 },
  { name: "Anna Nagar Tower", type: "METRO" as const, lat: 13.0850, lng: 80.2120, capacity: 1000, crowd: 300, parking: 25 },
  { name: "Kilpauk Garden", type: "METRO" as const, lat: 13.0833, lng: 80.2417, capacity: 1000, crowd: 370, parking: 20 },
  { name: "Madhavaram Node", type: "BUS" as const, lat: 13.1491, lng: 80.2312, capacity: 1500, crowd: 450, parking: 50 },
  { name: "Tondiarpet Node", type: "BUS" as const, lat: 13.1172, lng: 80.2874, capacity: 800, crowd: 600, parking: 10 },

  // WEST
  { name: "Koyambedu Terminus", type: "BUS" as const, lat: 13.0674, lng: 80.1914, capacity: 2000, crowd: 900, parking: 120 },
  { name: "Vadapalani Jct", type: "METRO" as const, lat: 13.0494, lng: 80.2122, capacity: 1000, crowd: 660, parking: 40 },
  { name: "Porur Junction", type: "BUS" as const, lat: 13.0382, lng: 80.1561, capacity: 1000, crowd: 440, parking: 10 },
  { name: "Maduravoyal Jct", type: "BUS" as const, lat: 13.0514, lng: 80.1695, capacity: 1000, crowd: 190, parking: 30 },
  { name: "Nerkundram Node", type: "PARKING" as const, lat: 13.0658, lng: 80.1844, capacity: 100, crowd: 20, parking: 15 },
  { name: "Thirumangalam Jct", type: "METRO" as const, lat: 13.0852, lng: 80.1982, capacity: 1000, crowd: 400, parking: 20 },
  { name: "Mogappair Node", type: "BUS" as const, lat: 13.0832, lng: 80.1743, capacity: 800, crowd: 300, parking: 20 },
];

export const POPULAR_AREAS = [
  "T. Nagar", "Adyar", "Velachery", "Anna Nagar", "Mylapore", 
  "Alwarpet", "Nungambakkam", "Besant Nagar", "Porur", "Guindy",
  "Perambur", "Tambaram", "Royapettah", "Kodambakkam", "Vadapalani",
  "Koyambedu", "Egmore", "Central", "Marina Beach", "Phoenix MarketCity",
  "Maduravoyal", "Nerkundram", "Sholinganallur", "Chromepet", "Kilpauk", "Saidapet",
  "Chepauk", "Teynampet", "Taramani"
];

export const AREA_DATA: Record<string, { popularSpots: string[], crowdPattern: string, events: string[] }> = {
  "T. Nagar": {
    popularSpots: ["Pondy Bazaar", "Saravana Stores", "Panagal Park"],
    crowdPattern: "Extreme peaks during evenings and weekends. High shopping traffic.",
    events: ["Textile Expo at Hall A", "Street Food Festival"]
  },
  "Velachery": {
    popularSpots: ["Phoenix MarketCity", "Grand Mall", "Velachery Lake"],
    crowdPattern: "Heavy evening traffic. Weekend rush at malls.",
    events: ["Weekend Concert at Phoenix", "Tech Meetup at OMR edge"]
  },
  "Mylapore": {
    popularSpots: ["Kapaleeshwarar Temple", "Luz Church", "Mylapore Tank"],
    crowdPattern: "Morning peak during temple hours. Steady tourist flow.",
    events: ["Carnatic Music Concert", "Temple Festival Procession"]
  },
  "Marina Beach": {
    popularSpots: ["Light House", "Vivekanandar Illam", "Anna Memorial"],
    crowdPattern: "Very high activity after 5 PM. Weekend tourist surge.",
    events: ["Beach Volleyball Tournament", "Political Rally (Planned)"]
  },
  "Anna Nagar": {
    popularSpots: ["Tower Park", "VR Mall", "Shanthi Colony"],
    crowdPattern: "Residential calm in mornings, high student/young crowd in evenings.",
    events: ["Community Yoga at Park", "Food Truck Night"]
  }
};

export const TIME_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:00 AM - 01:00 PM",
  "01:00 PM - 03:00 PM",
  "03:00 PM - 05:00 PM",
  "05:00 PM - 07:00 PM",
  "07:00 PM - 09:00 PM",
  "09:00 PM - 11:00 PM"
];

export const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Historical multiplier based on [day][time_slot_index]
// 1.0 = average, >1.0 = heavier than normal, <1.0 = lighter than normal
export const HISTORICAL_TRAFFIC_MAP: Record<string, number[]> = {
  "Monday":    [1.8, 1.2, 0.9, 1.1, 1.9, 1.4, 0.8],
  "Tuesday":   [1.5, 1.1, 0.9, 1.0, 1.7, 1.3, 0.7],
  "Wednesday": [1.5, 1.1, 0.9, 1.0, 1.7, 1.3, 0.7],
  "Thursday":  [1.6, 1.2, 1.0, 1.1, 1.8, 1.4, 0.8],
  "Friday":    [1.7, 1.3, 1.1, 1.4, 2.2, 2.0, 1.2],
  "Saturday":  [1.1, 1.4, 1.3, 1.6, 1.8, 1.9, 1.5],
  "Sunday":    [0.8, 1.1, 1.2, 1.3, 1.5, 1.6, 1.2],
};

export const FLOOD_SENSITIVE_NODES = [
  "T Nagar Bus Stop",
  "Velachery Parking",
  "Mylapore Tank",
  "OMR Thoraipakkam",
  "Saidapet Node",
  "Porur Junction",
  "Maduravoyal Junction"
];
