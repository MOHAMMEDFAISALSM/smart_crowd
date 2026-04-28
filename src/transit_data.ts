export interface TransitStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  line: 'Blue' | 'Green';
}

export interface TransitLine {
  id: 'Blue' | 'Green';
  name: string;
  color: string;
  stations: string[]; // Order of station IDs
}

export const METRO_STATIONS: TransitStation[] = [
  { id: 'was-1', name: 'Washermanpet', lat: 13.1027, lng: 80.2872, line: 'Blue' },
  { id: 'man-1', name: 'Mannadi', lat: 13.0945, lng: 80.2882, line: 'Blue' },
  { id: 'hig-1', name: 'High Court', lat: 13.0877, lng: 80.2877, line: 'Blue' },
  { id: 'cen-1', name: 'Central Metro', lat: 13.0818, lng: 80.2721, line: 'Blue' },
  { id: 'lic-1', name: 'LIC', lat: 13.0645, lng: 80.2642, line: 'Blue' },
  { id: 'tho-1', name: 'Thousand Lights', lat: 13.0601, lng: 80.2555, line: 'Blue' },
  { id: ' DMS-1', name: 'AG-DMS', lat: 13.0445, lng: 80.2452, line: 'Blue' },
  { id: 'gui-1', name: 'Guindy', lat: 13.0067, lng: 80.2206, line: 'Blue' },
  { id: 'ala-1', name: 'Alandur', lat: 12.9972, lng: 80.2014, line: 'Blue' },
  { id: 'air-1', name: 'Chennai Airport', lat: 12.9803, lng: 80.1638, line: 'Blue' },

  { id: 'egm-1', name: 'Egmore', lat: 13.0805, lng: 80.2612, line: 'Green' },
  { id: 'kil-1', name: 'Kilpauk', lat: 13.0784, lng: 80.2435, line: 'Green' },
  { id: 'she-1', name: 'Shenoy Nagar', lat: 13.0745, lng: 80.2185, line: 'Green' },
  { id: 'ann-1', name: 'Anna Nagar Tower', lat: 13.0835, lng: 80.2012, line: 'Green' },
  { id: ' koy-1', name: 'Koyambedu', lat: 13.0735, lng: 80.1912, line: 'Green' },
  { id: 'vad-1', name: 'Vadapalani', lat: 13.0505, lng: 80.2125, line: 'Green' },
  { id: 'ash-1', name: 'Ashok Nagar', lat: 13.0355, lng: 80.2112, line: 'Green' },
];

export const METRO_LINES: TransitLine[] = [
  {
    id: 'Blue',
    name: 'Blue Line (Wimco Nagar - Airport)',
    color: '#0072bc',
    stations: ['was-1', 'man-1', 'hig-1', 'cen-1', 'lic-1', 'tho-1', ' DMS-1', 'gui-1', 'ala-1', 'air-1']
  },
  {
    id: 'Green',
    name: 'Green Line (Central - St. Thomas Mount)',
    color: '#00a651',
    stations: ['cen-1', 'egm-1', 'kil-1', 'she-1', 'ann-1', ' koy-1', 'vad-1', 'ash-1', 'ala-1']
  }
];

export const BUS_ROUTES = [
  { id: '18A', name: 'Broadway - Tambaram', type: 'MTC DX', stops: ['Broadway', 'Central', 'LIC', 'DMS', 'Saidapet', 'Guindy', 'Tambaram'] },
  { id: '102', name: 'Broadway - Kelambakkam', type: 'MTC Express', stops: ['Broadway', 'Adyar', 'Taramani', 'Sholinganallur', 'Kelambakkam'] },
  { id: '5E', name: 'Besant Nagar - Vadapalani', type: 'MTC Normal', stops: ['Besant Nagar', 'Adyar', 'T.Nagar', 'Vadapalani'] },
];
