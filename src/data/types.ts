export type CurrencyCode = "EGP" | "USD" | "EUR";
export type LanguageCode = "en" | "ar";

export type ProductType = "hotel" | "tour" | "car" | "transfer" | "package";

export interface Destination {
  id: string;
  slug: string;
  name: string;
  country: string;
  image: string;
  listingsCount: number;
  listingsLabel: string;
  featured?: boolean;
}

export type HotelPropertyType = "Hotel" | "Resort" | "Apartment" | "Villa";

export interface Hotel {
  id: string;
  slug: string;
  name: string;
  /** Arabic name, when verified/entered — fall back to `name` when absent. */
  nameAr: string | null;
  destinationId: string;
  location: string;
  propertyType: HotelPropertyType;
  image: string;
  gallery: string[];
  description: string;
  /** Arabic description, when verified/entered — fall back to `description` when absent. */
  descriptionAr: string | null;
  websiteUrl: string | null;
  starRating: number;
  guestRating: number;
  reviewCount: number;
  amenities: string[];
  /** Parallel to `amenities`, same order — fall back to `amenities` when absent. */
  amenitiesAr: string[];
  pricePerNight: number;
  /** False for a published hotel with no priced room yet (e.g. just created in the admin
   *  dashboard) — pricePerNight is 0 in that case and must not be rendered as a real price. */
  priceAvailable: boolean;
  cancellationPolicy: string;
}

export interface Room {
  id: string;
  hotelId: string;
  name: string;
  image: string;
  /** Null when the room's real occupancy/bed/size hasn't been confirmed by a source — a verified,
   *  quote-only room is still published in that case, just without these fields (never a
   *  fabricated 0 or "guests" count). */
  capacity: number | null;
  bedType: string | null;
  sizeSqm: number | null;
  amenities: string[];
  pricingMode: "FIXED_PRICE" | "CONTACT_FOR_PRICE";
  /** Null when pricingMode is CONTACT_FOR_PRICE — never a fabricated 0. */
  pricePerNight: number | null;
  refundable: boolean;
}

export interface ItineraryItem {
  time: string;
  title: string;
  description: string;
}

export interface Tour {
  id: string;
  slug: string;
  title: string;
  category: string;
  destinationId: string;
  location: string;
  image: string;
  gallery: string[];
  duration: string;
  durationHours: number;
  rating: number;
  reviewCount: number;
  languages: string[];
  maxGroupSize: number;
  pricingMode: "FIXED_PRICE" | "CONTACT_FOR_PRICE";
  /** Null when pricingMode is CONTACT_FOR_PRICE — never render a price that isn't bookable. */
  startingPrice: number | null;
  overview: string;
  highlights: string[];
  itinerary: ItineraryItem[];
  included: string[];
  excluded: string[];
  meetingPoint: string;
  importantInfo: string[];
  cancellationPolicy: string;
  availableDates: string[];
  startTimes: string[];
}

export type CarTransmission = "Automatic" | "Manual";

export interface Car {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  gallery: string[];
  passengers: number;
  bags: number;
  doors: number;
  transmission: CarTransmission;
  airConditioning: boolean;
  minDriverAge: number;
  pricingMode: "FIXED_PRICE" | "CONTACT_FOR_PRICE";
  /** Null when pricingMode is CONTACT_FOR_PRICE — never render a price that isn't bookable. */
  pricePerDay: number | null;
  mileageIncluded: string;
  fuelPolicy: string;
  depositEGP: number;
  insurance: string[];
  rentalConditions: string[];
  pickupInfo: string;
}

export type TransferVehicleType = "Sedan" | "SUV" | "Premium" | "Van" | "Minibus";

export interface TransferVehicle {
  id: string;
  type: TransferVehicleType;
  name: string;
  image: string;
  passengers: number;
  luggage: number;
  features: string[];
  basePriceEGP: number;
}

export interface PackageDay {
  day: number;
  title: string;
  description: string;
}

export interface TravelPackage {
  id: string;
  slug: string;
  title: string;
  destinationIds: string[];
  cities: string[];
  image: string;
  gallery: string[];
  duration: string;
  durationNights: number;
  budgetTier: "budget" | "mid" | "luxury";
  overview: string;
  hotel: { name: string; stars: number; description: string };
  toursIncluded: string[];
  transfersIncluded: string[];
  itinerary: PackageDay[];
  included: string[];
  excluded: string[];
  pricingMode: "FIXED_PRICE" | "CONTACT_FOR_PRICE";
  /** Null when pricingMode is CONTACT_FOR_PRICE — never render a price that isn't bookable. */
  startingPrice: number | null;
  availableDates: string[];
}

export interface ConferenceEvent {
  id: string;
  slug: string;
  name: string;
  venue: string;
  organizerName: string;
  image: string;
  gallery: string[];
  description: string;
  pricingMode: "FIXED_PRICE" | "CONTACT_FOR_PRICE";
  /** Null when pricingMode is CONTACT_FOR_PRICE — never render a price that isn't bookable. */
  startingPrice: number | null;
}

export interface Review {
  id: string;
  name: string;
  country: string;
  avatar: string;
  rating: number;
  review: string;
  tripType: string;
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  language: LanguageCode;
  currency: CurrencyCode;
  avatar: string;
}

