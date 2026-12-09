export interface IndiaPlaceSeed {
  name: string;
  state: string;
  lat: number;
  lng: number;
  kind?: string;
}

export interface SearchPlaceResult {
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  source: 'hub' | 'destination' | 'osm';
  destination_id?: number | null;
}

/**
 * Curated Pan-India Gazetteer (major cities, transit hubs, metro suburbs, rail junctions,
 * hill stations, coastal towns, and corridor waypoints) for instant offline/fallback matching
 * and route-summary waypoint projection.
 */
export const INDIA_CORRIDOR_TOWNS: IndiaPlaceSeed[] = [
  // Bengaluru Metro & Karnataka / Goa / Konkan
  { name: 'Yelahanka', state: 'Karnataka', lat: 13.1007, lng: 77.5963, kind: 'Bengaluru North Transit Hub' },
  { name: 'Yeshwantpur', state: 'Karnataka', lat: 13.0285, lng: 77.5409, kind: 'Railway Junction' },
  { name: 'Whitefield', state: 'Karnataka', lat: 12.9698, lng: 77.7500, kind: 'Bengaluru East' },
  { name: 'Electronic City', state: 'Karnataka', lat: 12.8399, lng: 77.6770, kind: 'Bengaluru South' },
  { name: 'Kempegowda International Airport', state: 'Karnataka', lat: 13.1986, lng: 77.7066, kind: 'Devanahalli, Bengaluru' },
  { name: 'Nelamangala', state: 'Karnataka', lat: 13.0997, lng: 77.3936 },
  { name: 'Tumakuru', state: 'Karnataka', lat: 13.3379, lng: 77.1173 },
  { name: 'Sira', state: 'Karnataka', lat: 13.7412, lng: 76.9041 },
  { name: 'Kunigal', state: 'Karnataka', lat: 13.0226, lng: 77.0249 },
  { name: 'Channarayapatna', state: 'Karnataka', lat: 12.9056, lng: 76.3894 },
  { name: 'Hassan', state: 'Karnataka', lat: 13.0033, lng: 76.1004 },
  { name: 'Belur', state: 'Karnataka', lat: 13.1623, lng: 75.8648 },
  { name: 'Sakleshpur', state: 'Karnataka', lat: 12.9442, lng: 75.7866 },
  { name: 'Uppinangady', state: 'Karnataka', lat: 12.8396, lng: 75.2571 },
  { name: 'Puttur', state: 'Karnataka', lat: 12.7654, lng: 75.2030 },
  { name: 'Bantwal', state: 'Karnataka', lat: 12.8906, lng: 75.0352 },
  { name: 'Mangaluru', state: 'Karnataka', lat: 12.9141, lng: 74.8560, kind: 'Coastal Port & Rail Hub' },
  { name: 'Udupi', state: 'Karnataka', lat: 13.3409, lng: 74.7421 },
  { name: 'Manipal', state: 'Karnataka', lat: 13.3525, lng: 74.7868 },
  { name: 'Kundapura', state: 'Karnataka', lat: 13.6213, lng: 74.6914 },
  { name: 'Murdeshwar', state: 'Karnataka', lat: 14.0942, lng: 74.4844 },
  { name: 'Honnavar', state: 'Karnataka', lat: 14.2797, lng: 74.4439 },
  { name: 'Karwar', state: 'Karnataka', lat: 14.8136, lng: 74.1297 },
  { name: 'Bidadi', state: 'Karnataka', lat: 12.7966, lng: 77.3822 },
  { name: 'Ramanagara', state: 'Karnataka', lat: 12.7150, lng: 77.2812 },
  { name: 'Channapatna', state: 'Karnataka', lat: 12.6518, lng: 77.2067 },
  { name: 'Maddur', state: 'Karnataka', lat: 12.5844, lng: 77.0439 },
  { name: 'Mandya', state: 'Karnataka', lat: 12.5218, lng: 76.8951 },
  { name: 'Srirangapatna', state: 'Karnataka', lat: 12.4181, lng: 76.6947 },
  { name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394, kind: 'Heritage Junction' },
  { name: 'Nanjangud', state: 'Karnataka', lat: 12.1200, lng: 76.6800 },
  { name: 'Gundlupet', state: 'Karnataka', lat: 11.8075, lng: 76.6889 },
  { name: 'Kushalnagar', state: 'Karnataka', lat: 12.4602, lng: 75.9598 },
  { name: 'Madikeri', state: 'Karnataka', lat: 12.4244, lng: 75.7382, kind: 'Kodagu (Coorg)' },
  { name: 'Virajpet', state: 'Karnataka', lat: 12.1945, lng: 75.8037, kind: 'South Coorg' },
  { name: 'Hunsur', state: 'Karnataka', lat: 12.3067, lng: 76.2869 },
  { name: 'Hiriyur', state: 'Karnataka', lat: 13.9438, lng: 76.6161 },
  { name: 'Chitradurga', state: 'Karnataka', lat: 14.2251, lng: 76.3980 },
  { name: 'Davanagere', state: 'Karnataka', lat: 14.4644, lng: 75.9218 },
  { name: 'Haveri', state: 'Karnataka', lat: 14.7951, lng: 75.4044 },
  { name: 'Hubballi', state: 'Karnataka', lat: 15.3647, lng: 75.1240, kind: 'Rail Hub' },
  { name: 'Dharwad', state: 'Karnataka', lat: 15.4589, lng: 75.0078 },
  { name: 'Belagavi', state: 'Karnataka', lat: 15.8497, lng: 74.4977 },
  { name: 'Ballari', state: 'Karnataka', lat: 15.1394, lng: 76.9214 },
  { name: 'Hosapete', state: 'Karnataka', lat: 15.2689, lng: 76.3909, kind: 'Hampi Gateway' },
  { name: 'Arsikere', state: 'Karnataka', lat: 13.3144, lng: 76.2564 },
  { name: 'Kadur', state: 'Karnataka', lat: 13.5539, lng: 76.0125 },
  { name: 'Chikkamagaluru', state: 'Karnataka', lat: 13.3161, lng: 75.7720 },
  { name: 'Shivamogga', state: 'Karnataka', lat: 13.9299, lng: 75.5681 },
  { name: 'Sagar', state: 'Karnataka', lat: 14.1670, lng: 75.0290 },
  { name: 'Sirsi', state: 'Karnataka', lat: 14.6195, lng: 74.8354 },
  { name: 'Dandeli', state: 'Karnataka', lat: 15.2361, lng: 74.6173 },
  { name: 'Kalaburagi', state: 'Karnataka', lat: 17.3297, lng: 76.8343 },
  { name: 'Kolar', state: 'Karnataka', lat: 13.1362, lng: 78.1291 },
  { name: 'Chikkaballapur', state: 'Karnataka', lat: 13.4355, lng: 77.7315 },
  { name: 'Nandi Hills', state: 'Karnataka', lat: 13.3702, lng: 77.6835 },
  { name: 'Madgaon', state: 'Goa', lat: 15.2832, lng: 73.9862, kind: 'Konkan Rail Hub' },
  { name: 'Panaji', state: 'Goa', lat: 15.4909, lng: 73.8278, kind: 'Goa Capital' },
  { name: 'Calangute', state: 'Goa', lat: 15.5439, lng: 73.7553 },
  { name: 'Palolem', state: 'Goa', lat: 15.0100, lng: 74.0232 },

  // Tamil Nadu, Puducherry & Kerala
  { name: 'Hosur', state: 'Tamil Nadu', lat: 12.7409, lng: 77.8253 },
  { name: 'Krishnagiri', state: 'Tamil Nadu', lat: 12.5186, lng: 78.2137 },
  { name: 'Dharmapuri', state: 'Tamil Nadu', lat: 12.1211, lng: 78.1582 },
  { name: 'Yercaud', state: 'Tamil Nadu', lat: 11.7753, lng: 78.2093 },
  { name: 'Salem', state: 'Tamil Nadu', lat: 11.6643, lng: 78.1460 },
  { name: 'Erode', state: 'Tamil Nadu', lat: 11.3410, lng: 77.7172 },
  { name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { name: 'Mettupalayam', state: 'Tamil Nadu', lat: 11.2990, lng: 76.9350, kind: 'Nilgiri Mountain Rail' },
  { name: 'Coonoor', state: 'Tamil Nadu', lat: 11.3530, lng: 76.7959 },
  { name: 'Kotagiri', state: 'Tamil Nadu', lat: 11.4216, lng: 76.8617 },
  { name: 'Kodaikanal', state: 'Tamil Nadu', lat: 10.2381, lng: 77.4892, kind: 'Palani Hills' },
  { name: 'Puducherry', state: 'Puducherry', lat: 11.9416, lng: 79.8083, kind: 'Pondicherry Coastal Town' },
  { name: 'Mahabalipuram', state: 'Tamil Nadu', lat: 12.6208, lng: 80.1945 },
  { name: 'Vellore', state: 'Tamil Nadu', lat: 12.9165, lng: 79.1325 },
  { name: 'Tiruchirappalli', state: 'Tamil Nadu', lat: 10.7905, lng: 78.7047 },
  { name: 'Thanjavur', state: 'Tamil Nadu', lat: 10.7870, lng: 79.1378 },
  { name: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lng: 78.1198 },
  { name: 'Dindigul', state: 'Tamil Nadu', lat: 10.3624, lng: 77.9695 },
  { name: 'Pollachi', state: 'Tamil Nadu', lat: 10.6589, lng: 77.0082 },
  { name: 'Valparai', state: 'Tamil Nadu', lat: 10.3270, lng: 76.9554 },
  { name: 'Rameswaram', state: 'Tamil Nadu', lat: 9.2876, lng: 79.3129 },
  { name: 'Kanyakumari', state: 'Tamil Nadu', lat: 8.0883, lng: 77.5385 },
  { name: 'Palakkad', state: 'Kerala', lat: 10.7867, lng: 76.6548 },
  { name: 'Thrissur', state: 'Kerala', lat: 10.5276, lng: 76.2144 },
  { name: 'Athirappilly', state: 'Kerala', lat: 10.2851, lng: 76.5698 },
  { name: 'Kochi', state: 'Kerala', lat: 9.9816, lng: 76.2999 },
  { name: 'Fort Kochi', state: 'Kerala', lat: 9.9658, lng: 76.2421 },
  { name: 'Munnar', state: 'Kerala', lat: 10.0889, lng: 77.0595 },
  { name: 'Thekkady', state: 'Kerala', lat: 9.6031, lng: 77.1615 },
  { name: 'Kumarakom', state: 'Kerala', lat: 9.6175, lng: 76.4301 },
  { name: 'Kottayam', state: 'Kerala', lat: 9.5916, lng: 76.5222 },
  { name: 'Vagamon', state: 'Kerala', lat: 9.6862, lng: 76.9052 },
  { name: 'Varkala', state: 'Kerala', lat: 8.7379, lng: 76.7163 },
  { name: 'Kollam', state: 'Kerala', lat: 8.8932, lng: 76.6141 },
  { name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366 },
  { name: 'Kozhikode', state: 'Kerala', lat: 11.2588, lng: 75.7804 },
  { name: 'Kalpetta', state: 'Kerala', lat: 11.6103, lng: 76.0828, kind: 'Wayanad HQ' },
  { name: 'Sulthan Bathery', state: 'Kerala', lat: 11.6626, lng: 76.2650 },
  { name: 'Kannur', state: 'Kerala', lat: 11.8745, lng: 75.3704 },
  { name: 'Bekal', state: 'Kerala', lat: 12.3927, lng: 75.0332 },

  // Maharashtra, Gujarat, Deccan & Central India
  { name: 'Bandra', state: 'Maharashtra', lat: 19.0596, lng: 72.8295, kind: 'Mumbai' },
  { name: 'Andheri', state: 'Maharashtra', lat: 19.1136, lng: 72.8697, kind: 'Mumbai' },
  { name: 'Thane', state: 'Maharashtra', lat: 19.2183, lng: 72.9781 },
  { name: 'Navi Mumbai', state: 'Maharashtra', lat: 19.0330, lng: 73.0297 },
  { name: 'Alibaug', state: 'Maharashtra', lat: 18.6414, lng: 72.8722 },
  { name: 'Matheran', state: 'Maharashtra', lat: 18.9888, lng: 73.2712 },
  { name: 'Lonavala', state: 'Maharashtra', lat: 18.7557, lng: 73.4091 },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Lavasa', state: 'Maharashtra', lat: 18.4055, lng: 73.5061 },
  { name: 'Mahabaleshwar', state: 'Maharashtra', lat: 17.9307, lng: 73.6477 },
  { name: 'Panchgani', state: 'Maharashtra', lat: 17.9240, lng: 73.7998 },
  { name: 'Satara', state: 'Maharashtra', lat: 17.6805, lng: 74.0183 },
  { name: 'Kolhapur', state: 'Maharashtra', lat: 16.7050, lng: 74.2433 },
  { name: 'Ratnagiri', state: 'Maharashtra', lat: 16.9902, lng: 73.3120 },
  { name: 'Nashik', state: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
  { name: 'Igatpuri', state: 'Maharashtra', lat: 19.6960, lng: 73.5625 },
  { name: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', lat: 19.8762, lng: 75.3433 },
  { name: 'Solapur', state: 'Maharashtra', lat: 17.6599, lng: 75.9064 },
  { name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { name: 'Tadoba', state: 'Maharashtra', lat: 20.2422, lng: 79.3547 },
  { name: 'Seoni', state: 'Madhya Pradesh', lat: 22.0859, lng: 79.5435 },
  { name: 'Pachmarhi', state: 'Madhya Pradesh', lat: 22.4674, lng: 78.4346 },
  { name: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.1815, lng: 79.9864 },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { name: 'Ujjain', state: 'Madhya Pradesh', lat: 23.1765, lng: 75.7885 },
  { name: 'Khajuraho', state: 'Madhya Pradesh', lat: 24.8318, lng: 79.9199 },
  { name: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { name: 'Vadodara', state: 'Gujarat', lat: 22.3072, lng: 73.1812 },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { name: 'Bhuj', state: 'Gujarat', lat: 23.2420, lng: 69.6669 },
  { name: 'Sasan Gir', state: 'Gujarat', lat: 21.1695, lng: 70.5985 },
  { name: 'Diu', state: 'Dadra & Nagar Haveli and Daman & Diu', lat: 20.7144, lng: 70.9874 },
  { name: 'Anantapur', state: 'Andhra Pradesh', lat: 14.6819, lng: 77.6006 },
  { name: 'Kurnool', state: 'Andhra Pradesh', lat: 15.8281, lng: 78.0373 },
  { name: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  { name: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lng: 80.6480 },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { name: 'Araku Valley', state: 'Andhra Pradesh', lat: 18.3273, lng: 82.8775 },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { name: 'Secunderabad', state: 'Telangana', lat: 17.4399, lng: 78.4983 },
  { name: 'Warangal', state: 'Telangana', lat: 17.9689, lng: 79.5941 },
  { name: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lng: 81.6296 },

  // North India, Rajasthan, Uttarakhand, Himachal & Ladakh
  { name: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  { name: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.3910 },
  { name: 'Faridabad', state: 'Haryana', lat: 28.4089, lng: 77.3178 },
  { name: 'Ghaziabad', state: 'Uttar Pradesh', lat: 28.6692, lng: 77.4538 },
  { name: 'Hapur', state: 'Uttar Pradesh', lat: 28.7306, lng: 77.7759 },
  { name: 'Moradabad', state: 'Uttar Pradesh', lat: 28.8386, lng: 78.7733 },
  { name: 'Kashipur', state: 'Uttarakhand', lat: 29.2104, lng: 78.9619 },
  { name: 'Ramnagar', state: 'Uttarakhand', lat: 29.3948, lng: 79.1265 },
  { name: 'Haldwani', state: 'Uttarakhand', lat: 29.2183, lng: 79.5130 },
  { name: 'Nainital', state: 'Uttarakhand', lat: 29.3919, lng: 79.4542 },
  { name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322 },
  { name: 'Mussoorie', state: 'Uttarakhand', lat: 30.4598, lng: 78.0644 },
  { name: 'Haridwar', state: 'Uttarakhand', lat: 29.9457, lng: 78.1642 },
  { name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676 },
  { name: 'Rudraprayag', state: 'Uttarakhand', lat: 30.2844, lng: 78.9811 },
  { name: 'Joshimath', state: 'Uttarakhand', lat: 30.5506, lng: 79.5660 },
  { name: 'Auli', state: 'Uttarakhand', lat: 30.5349, lng: 79.5656 },
  { name: 'Panipat', state: 'Haryana', lat: 29.3909, lng: 76.9635 },
  { name: 'Karnal', state: 'Haryana', lat: 29.6857, lng: 76.9905 },
  { name: 'Ambala', state: 'Haryana', lat: 30.3782, lng: 76.7767 },
  { name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734 },
  { name: 'Kalka', state: 'Haryana', lat: 30.8380, lng: 76.9390, kind: 'Shimla Toy Train' },
  { name: 'Bilaspur', state: 'Himachal Pradesh', lat: 31.3260, lng: 76.7621 },
  { name: 'Mandi', state: 'Himachal Pradesh', lat: 31.7080, lng: 76.9318 },
  { name: 'Kullu', state: 'Himachal Pradesh', lat: 31.9579, lng: 77.1095 },
  { name: 'Kasol', state: 'Himachal Pradesh', lat: 32.0100, lng: 77.3150 },
  { name: 'Manali', state: 'Himachal Pradesh', lat: 32.2432, lng: 77.1892 },
  { name: 'Dharamshala', state: 'Himachal Pradesh', lat: 32.2190, lng: 76.3234 },
  { name: 'McLeod Ganj', state: 'Himachal Pradesh', lat: 32.2426, lng: 76.3213 },
  { name: 'Dalhousie', state: 'Himachal Pradesh', lat: 32.5387, lng: 75.9710 },
  { name: 'Reckong Peo', state: 'Himachal Pradesh', lat: 31.5403, lng: 78.2730 },
  { name: 'Kaza', state: 'Himachal Pradesh', lat: 32.2276, lng: 78.0715 },
  { name: 'Amritsar', state: 'Punjab', lat: 31.6340, lng: 74.8723 },
  { name: 'Jammu', state: 'Jammu & Kashmir', lat: 32.7266, lng: 74.8570 },
  { name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973 },
  { name: 'Gulmarg', state: 'Jammu & Kashmir', lat: 34.0484, lng: 74.3805 },
  { name: 'Pahalgam', state: 'Jammu & Kashmir', lat: 34.0161, lng: 75.3150 },
  { name: 'Leh', state: 'Ladakh', lat: 34.1526, lng: 77.5771 },
  { name: 'Mathura', state: 'Uttar Pradesh', lat: 27.4924, lng: 77.6737 },
  { name: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
  { name: 'Bharatpur', state: 'Rajasthan', lat: 27.2152, lng: 77.5030 },
  { name: 'Alwar', state: 'Rajasthan', lat: 27.5530, lng: 76.6346 },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { name: 'Sawai Madhopur', state: 'Rajasthan', lat: 26.0218, lng: 76.3446 },
  { name: 'Kota', state: 'Rajasthan', lat: 25.2138, lng: 75.8648 },
  { name: 'Ajmer', state: 'Rajasthan', lat: 26.4499, lng: 74.6399 },
  { name: 'Pushkar', state: 'Rajasthan', lat: 26.4899, lng: 74.5511 },
  { name: 'Jodhpur', state: 'Rajasthan', lat: 26.2389, lng: 73.0243 },
  { name: 'Jaisalmer', state: 'Rajasthan', lat: 26.9157, lng: 70.9083 },
  { name: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125 },
  { name: 'Mount Abu', state: 'Rajasthan', lat: 24.5926, lng: 72.7156 },
  { name: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4499, lng: 80.3319 },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { name: 'Ayodhya', state: 'Uttar Pradesh', lat: 26.7922, lng: 82.1998 },
  { name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  { name: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4358, lng: 81.8463 },

  // East, North-East & Islands
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { name: 'Bodh Gaya', state: 'Bihar', lat: 24.6961, lng: 84.9869 },
  { name: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lng: 85.3096 },
  { name: 'Kharagpur', state: 'West Bengal', lat: 22.3460, lng: 87.2320 },
  { name: 'Canning', state: 'West Bengal', lat: 22.3136, lng: 88.6579 },
  { name: 'Siliguri', state: 'West Bengal', lat: 26.7271, lng: 88.3953 },
  { name: 'Darjeeling', state: 'West Bengal', lat: 27.0410, lng: 88.2663 },
  { name: 'Kalimpong', state: 'West Bengal', lat: 27.0594, lng: 88.4695 },
  { name: 'Gangtok', state: 'Sikkim', lat: 27.3389, lng: 88.6065 },
  { name: 'Pelling', state: 'Sikkim', lat: 27.3198, lng: 88.2400 },
  { name: 'Balasore', state: 'Odisha', lat: 21.4934, lng: 86.9135 },
  { name: 'Cuttack', state: 'Odisha', lat: 20.4625, lng: 85.8830 },
  { name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  { name: 'Puri', state: 'Odisha', lat: 19.8135, lng: 85.8312 },
  { name: 'Konark', state: 'Odisha', lat: 19.8876, lng: 86.0945 },
  { name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  { name: 'Shillong', state: 'Meghalaya', lat: 25.5788, lng: 91.8933 },
  { name: 'Cherrapunji', state: 'Meghalaya', lat: 25.2702, lng: 91.7323 },
  { name: 'Dawki', state: 'Meghalaya', lat: 25.1869, lng: 92.0223 },
  { name: 'Nagaon', state: 'Assam', lat: 26.3480, lng: 92.6840 },
  { name: 'Tezpur', state: 'Assam', lat: 26.6528, lng: 92.7926 },
  { name: 'Jorhat', state: 'Assam', lat: 26.7509, lng: 94.2037 },
  { name: 'Dibrugarh', state: 'Assam', lat: 27.4728, lng: 94.9120 },
  { name: 'Tawang', state: 'Arunachal Pradesh', lat: 27.5861, lng: 91.8594 },
  { name: 'Ziro', state: 'Arunachal Pradesh', lat: 27.5449, lng: 93.8197 },
  { name: 'Kohima', state: 'Nagaland', lat: 25.6751, lng: 94.1086 },
  { name: 'Imphal', state: 'Manipur', lat: 24.8170, lng: 93.9368 },
  { name: 'Aizawl', state: 'Mizoram', lat: 23.7271, lng: 92.7176 },
  { name: 'Agartala', state: 'Tripura', lat: 23.8315, lng: 91.2868 },
  { name: 'Port Blair', state: 'Andaman & Nicobar Islands', lat: 11.6234, lng: 92.7265 }
];

const clientGeoCache = new Map<string, SearchPlaceResult[]>();

/** Instant local prefix + substring search across the pan-India gazetteer. */
export function searchLocalIndiaPlaces(query: string, extraPlaces: SearchPlaceResult[] = []): SearchPlaceResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return extraPlaces.slice(0, 8);

  const scored: Array<{ item: SearchPlaceResult; score: number }> = [];
  const seen = new Set<string>();

  const pushScored = (item: SearchPlaceResult, baseBonus: number) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return;
    const nLower = key;
    const sLower = item.subtitle.toLowerCase();
    let score = -1;
    if (nLower === q) score = 100 + baseBonus;
    else if (nLower.startsWith(q)) score = 80 + baseBonus;
    else if (nLower.includes(q)) score = 55 + baseBonus;
    else if (sLower.includes(q)) score = 30 + baseBonus;
    if (score >= 0) {
      seen.add(key);
      scored.push({ item, score });
    }
  };

  for (const p of extraPlaces) {
    pushScored(p, p.source === 'destination' ? 15 : 10);
  }

  for (const t of INDIA_CORRIDOR_TOWNS) {
    pushScored(
      {
        name: t.name,
        subtitle: t.kind ? `${t.state} · ${t.kind}` : `${t.state} · India`,
        lat: t.lat,
        lng: t.lng,
        source: 'osm',
        destination_id: null
      },
      5
    );
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, 10).map((s) => s.item);
}

/**
 * Direct browser fallback geocoding via Open-Meteo Geocoding + Komoot Photon (OSM)
 * when backend /places/search returns sparse results or is offline/cold-starting.
 */
export async function searchClientIndiaGeocoders(query: string): Promise<SearchPlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const cacheKey = q.toLowerCase();
  const cached = clientGeoCache.get(cacheKey);
  if (cached) return cached;

  const merged: SearchPlaceResult[] = [];
  const seen = new Set<string>();
  const addUnique = (item: SearchPlaceResult) => {
    const k = `${item.name.toLowerCase()}|${item.lat.toFixed(2)},${item.lng.toFixed(2)}`;
    if (!seen.has(k)) {
      seen.add(k);
      merged.push(item);
    }
  };

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);

  try {
    const [omRes, photonRes] = await Promise.allSettled([
      fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json&countryCode=IN`,
        { signal: controller.signal }
      ),
      fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=21.8&lon=78.9&limit=8&lang=en`,
        { signal: controller.signal }
      )
    ]);

    if (omRes.status === 'fulfilled' && omRes.value.ok) {
      const data = await omRes.value.json();
      for (const item of data?.results || []) {
        if (item.country_code && item.country_code !== 'IN') continue;
        const state = item.admin1 || item.admin2 || 'India';
        addUnique({
          name: item.name,
          subtitle: item.admin2 && item.admin2 !== item.name ? `${item.admin2}, ${state}` : `${state} · India`,
          lat: Number(item.latitude),
          lng: Number(item.longitude),
          source: 'osm',
          destination_id: null
        });
      }
    }

    if (photonRes.status === 'fulfilled' && photonRes.value.ok) {
      const data = await photonRes.value.json();
      for (const feat of data?.features || []) {
        const props = feat?.properties || {};
        const coords = feat?.geometry?.coordinates || [];
        if (props.countrycode && props.countrycode !== 'IN') continue;
        if (coords.length < 2) continue;
        const name = props.name || props.city || props.town || props.village;
        if (!name) continue;
        const state = props.state || props.county || 'India';
        addUnique({
          name,
          subtitle: props.city && props.city !== name ? `${props.city}, ${state}` : `${state} · India`,
          lat: Number(coords[1]),
          lng: Number(coords[0]),
          source: 'osm',
          destination_id: null
        });
      }
    }
  } catch {
    // Ignore abort / offline errors
  } finally {
    window.clearTimeout(timeout);
  }

  if (merged.length > 0) {
    clientGeoCache.set(cacheKey, merged.slice(0, 10));
  }
  return merged.slice(0, 10);
}
