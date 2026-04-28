export function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function getRankedRecommended(locations: any[], userLat: number, userLng: number) {
  return [...locations].map(loc => {
    const dist = getDistance(userLat, userLng, loc.lat, loc.lng);
    // Score calculation:
    // lower distance is better (normalized by 10km)
    // lower crowd is better (normalized by group size)
    // higher parking is better (normalized by capacity)
    const distScore = Math.max(0, 1 - dist / 10);
    const crowdScore = Math.max(0, 1 - loc.crowd / loc.capacity);
    const parkingScore = loc.parking / (loc.capacity * 0.5); // relative to half capacity as "plenty"
    
    return {
      ...loc,
      distance: dist,
      score: (distScore * 0.5) + (crowdScore * 0.3) + (parkingScore * 0.2)
    };
  }).sort((a, b) => b.score - a.score);
}

export function getNearestLocation(locations: any[], lat: number, lng: number): any | null {
  if (locations.length === 0) return null;
  let nearest = locations[0];
  let minDistance = getDistance(lat, lng, nearest.lat, nearest.lng);

  for (let i = 1; i < locations.length; i++) {
    const dist = getDistance(lat, lng, locations[i].lat, locations[i].lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = locations[i];
    }
  }
  return nearest;
}

export function getPredictedCrowd(baseCrowd: number, capacity: number) {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 is Sunday, 6 is Saturday
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  // Simulated Chennai specific events or seasons
  // For example: Pongal season, major cricket match at Chepauk, etc.
  const isFestivalSeason = [0, 9].includes(now.getMonth()); // Jan (Pongal), Oct (Diwali/Dasara)
  
  const getMultiplier = (date: Date) => {
    const h = date.getHours();
    let m = 0.5; // Base off-hours

    // Time-based peaks
    if (h >= 8 && h <= 11) m = 1.4; // Morning
    else if (h > 11 && h <= 16) m = 1.1; // Afternoon
    else if (h > 16 && h <= 21) m = 1.8; // Evening rush
    else if (h > 21 || h < 7) m = 0.3; // Night

    // Weekend factor (+30% load)
    if (isWeekend) m *= 1.3;

    // Festival season factor (+20% load)
    if (isFestivalSeason) m *= 1.2;

    return m;
  };

  const trend = [0, 15, 30, 45, 60].map(mins => {
    const futureTime = new Date(now.getTime() + mins * 60000);
    const m = getMultiplier(futureTime);
    return Math.min(capacity, Math.round(baseCrowd * m));
  });

  // Calculate peak
  let peakVal = -1;
  let peakIndex = 0;
  trend.forEach((val, i) => {
    if (val > peakVal) {
      peakVal = val;
      peakIndex = i;
    }
  });

  const peakTimeStr = peakIndex === 0 ? "Now" : `+${peakIndex * 15}m`;
  
  let trendStatus: 'rising' | 'falling' | 'stable' = 'stable';
  const lastVal = trend[trend.length - 1];
  const firstVal = trend[0];
  if (lastVal > firstVal * 1.1) trendStatus = 'rising';
  else if (lastVal < firstVal * 0.9) trendStatus = 'falling';

  return {
    current: baseCrowd,
    predicted30: trend[2], // 30 mins
    predicted60: trend[4], // 60 mins
    peak: peakVal,
    peakTime: peakTimeStr,
    trendStatus,
    trend,
    isWeekend,
    isEvent: isFestivalSeason
  };
}
