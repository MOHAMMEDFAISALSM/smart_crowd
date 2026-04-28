import { Timestamp } from 'firebase/firestore';

export interface GridNode {
  id: string;
  name: string;
  type: 'PARKING' | 'METRO' | 'BUS';
  lat: number;
  lng: number;
  capacity: number;
  crowd: number;
  parking: number;
  lastUpdated: Timestamp;
  status?: string;
}

export interface Booking {
  id?: string;
  locationId: string;
  locationName: string;
  userId: string;
  timeSlot: string;
  bookedAt: Timestamp;
  status: 'active' | 'completed' | 'cancelled';
}

export interface AreaDetail {
  name: string;
  popularSpots: string[];
  crowdPattern: string;
  events: string[];
}

export interface UserLocation {
  lat: number;
  lng: number;
}

export interface AppNotification {
  id: string;
  locationId: string;
  locationName: string;
  message: string;
  type: 'parking_low' | 'traffic_incident' | 'system';
  timestamp: Timestamp;
  read: boolean;
  parkingCount?: number;
}

export interface NotificationSettings {
  parkingThreshold: number;
  notificationsEnabled: boolean;
}

export interface LiveAlert {
  id: string;
  type: 'accident' | 'roadblock' | 'waterlogging' | 'heavy_traffic' | 'construction';
  description: string;
  lat: number;
  lng: number;
  userId: string;
  userEmail: string;
  timestamp: any;
  expiresAt: any;
  upvotes: number;
  downvotes: number;
  votedUsers: string[];
}

export interface AppWeather {
  status: 'sunny' | 'cloudy' | 'rainy' | 'stormy';
  temperature: number;
  monsoonMode: boolean;
}
