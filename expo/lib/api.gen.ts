// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface CreateSellerProfileInput {
  kind: "voiture" | "service" | "piece";
  values: {
    [k: string]: string | undefined;
  };
}
export interface CreateSellerProfileOutput {
  saved: boolean;
}
export function createSellerProfile(input: CreateSellerProfileInput): Promise<CreateSellerProfileOutput> {
  return api.post<CreateSellerProfileOutput>(`/api/public/seller-profile`, input);
}

export interface DeleteMyAccountOutput {
  deleted: boolean;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/account`);
}

export interface GetConversationInput {
  id: string;
}
export interface GetConversationOutput {
  conversation: {
    id: string;
    listingId: string | null;
    listingTitle: string;
    otherName: string;
    selling: boolean;
    updatedAt: string;
  };
  messages: {
    id: string;
    body: string;
    mine: boolean;
    createdAt: string;
  }[];
  hasOlder: boolean;
}
export function getConversation(input: GetConversationInput): Promise<GetConversationOutput> {
  const { id, ...rest } = input;
  return api.get<GetConversationOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetFavoriteInput {
  id: string;
}
export interface GetFavoriteOutput {
  favorite: boolean;
}
export function getFavorite(input: GetFavoriteInput): Promise<GetFavoriteOutput> {
  const { id, ...rest } = input;
  return api.get<GetFavoriteOutput>(`/api/public/favorites/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetListingInput {
  id: string;
}
export interface GetListingOutput {
  id: string;
  title: string;
  price: number;
  currency: string;
  year: number;
  mileage: number;
  fuel: string;
  city: string;
  sellerType: string;
  sellerName: string;
  image: string | null;
  urgent: boolean;
  featured: boolean;
  images: string[];
  brand: string;
  model: string;
  condition: string;
  gearbox: string;
  color: string | null;
  bodyType: string | null;
  delegation: string | null;
  fiscalHp: number | null;
  originCountry: string | null;
  description: string;
  phone: string;
  sellerId: string;
  createdAt: string;
}
export function getListing(input: GetListingInput): Promise<GetListingOutput> {
  const { id, ...rest } = input;
  return api.get<GetListingOutput>(`/api/public/listings/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  profileComplete: boolean;
  displayName: string;
  accountType: string;
  city: string;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetNewCarInput {
  id: string;
}
export interface GetNewCarOutput {
  id: string;
  brand: string;
  model: string;
  priceFrom: number;
  fuel: string;
  bodyType: string;
  image: string | null;
  description: string;
  engine: string;
  gearbox: string;
  powerHp: number | null;
  dealerName: string | null;
  images: string[];
  versions: {
    id: string;
    name: string;
    price: number;
  }[];
}
export function getNewCar(input: GetNewCarInput): Promise<GetNewCarOutput> {
  const { id, ...rest } = input;
  return api.get<GetNewCarOutput>(`/api/public/new-cars/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetNewCarVersionInput {
  id: string;
}
export interface GetNewCarVersionOutput {
  id: string;
  carId: string;
  brand: string;
  model: string;
  name: string;
  price: number;
  dealerName: string | null;
  images: string[];
  sections: {
    title: string;
    rows: {
      label: string;
      value: string;
    }[];
  }[];
  equipment: {
    label: string;
    items: string[];
  }[];
}
export function getNewCarVersion(input: GetNewCarVersionInput): Promise<GetNewCarVersionOutput> {
  const { id, ...rest } = input;
  return api.get<GetNewCarVersionOutput>(`/api/public/new-car-versions/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetPartInput {
  id: string;
}
export interface GetPartOutput {
  id: string;
  title: string;
  categoryLabel: string;
  conditionLabel: string;
  vehicle: string;
  reference: string;
  price: number | null;
  sellerName: string;
  professional: boolean;
  city: string;
  delegation: string | null;
  image: string | null;
  familyLabel: string;
  description: string;
  engine: string;
  vin: string;
  phone: string;
  images: string[];
}
export function getPart(input: GetPartInput): Promise<GetPartOutput> {
  const { id, ...rest } = input;
  return api.get<GetPartOutput>(`/api/public/parts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetPublishFormInput {
  kind: "voiture" | "service" | "piece";
}
export interface GetPublishFormOutput {
  step: string;
  title: string;
  intro: string;
  submitLabel: string;
  sections: {
    title: string;
    fields: {
      name: string;
      label: string;
      type: string;
      required: boolean;
      placeholder: string;
      value: string;
      maxLength: number | null;
      options: {
        value: string;
        label: string;
      }[];
      parent: string | null;
      optionsByParent: {
        parent: string;
        options: {
          value: string;
          label: string;
        }[];
      }[];
      freeText: boolean;
      onlyWhen: {
        field: string;
        value: string;
      } | null;
    }[];
  }[];
  maxPhotos: number;
}
export function getPublishForm(input: GetPublishFormInput): Promise<GetPublishFormOutput> {
  return api.get<GetPublishFormOutput>(`/api/public/publish-form` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetSearchChoicesInput {
  catalog?: "occasion" | "neuf" | "electrique";
}
export interface GetSearchChoicesOutput {
  brands: {
    name: string;
    models: string[];
  }[];
  regions: {
    name: string;
    delegations: string[];
  }[];
}
export function getSearchChoices(input: GetSearchChoicesInput = {}): Promise<GetSearchChoicesOutput> {
  return api.get<GetSearchChoicesOutput>(`/api/public/search-choices` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetServiceInput {
  id: string;
}
export interface GetServiceOutput {
  id: string;
  title: string;
  categoryLabel: string;
  providerName: string;
  professional: boolean;
  logo: string | null;
  city: string;
  delegation: string | null;
  image: string | null;
  description: string;
  address: string;
  phone: string;
  images: string[];
  hours: {
    label: string;
    time: string;
  }[];
}
export function getService(input: GetServiceInput): Promise<GetServiceOutput> {
  const { id, ...rest } = input;
  return api.get<GetServiceOutput>(`/api/public/services/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListChargingOperatorsOutput {
  operators: string[];
}
export function listChargingOperators(): Promise<ListChargingOperatorsOutput> {
  return api.get<ListChargingOperatorsOutput>(`/api/public/charging-operators`);
}

export interface ListChargingStationsInput {
  q?: string;
  offset?: number;
  region?: string;
  delegation?: string;
  operator?: string;
}
export interface ListChargingStationsOutput {
  stations: {
    id: string;
    name: string;
    region: string;
    delegation: string;
    address: string;
    details: string;
    operator: string;
    mapsUrl: string;
  }[];
  nextOffset: number | null;
}
export function listChargingStations(input: ListChargingStationsInput = {}): Promise<ListChargingStationsOutput> {
  return api.get<ListChargingStationsOutput>(`/api/public/charging-stations` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListConversationsInput {
  offset?: number;
}
export interface ListConversationsOutput {
  conversations: {
    id: string;
    listingId: string | null;
    listingTitle: string;
    otherName: string;
    selling: boolean;
    updatedAt: string;
  }[];
  nextOffset: number | null;
}
export function listConversations(input: ListConversationsInput = {}): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/conversations` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListFavoritesOutput {
  listings: {
    id: string;
    title: string;
    price: number;
    currency: string;
    year: number;
    mileage: number;
    fuel: string;
    city: string;
    sellerType: string;
    sellerName: string;
    image: string | null;
    urgent: boolean;
    featured: boolean;
  }[];
}
export function listFavorites(): Promise<ListFavoritesOutput> {
  return api.get<ListFavoritesOutput>(`/api/public/favorites`);
}

export interface ListListingsInput {
  q?: string;
  offset?: number;
  section?: "occasion" | "export";
  city?: string;
  maxPrice?: number;
  brand?: string;
  model?: string;
  delegation?: string;
  fuel?: string;
  sellerId?: string;
}
export interface ListListingsOutput {
  listings: {
    id: string;
    title: string;
    price: number;
    currency: string;
    year: number;
    mileage: number;
    fuel: string;
    city: string;
    sellerType: string;
    sellerName: string;
    image: string | null;
    urgent: boolean;
    featured: boolean;
  }[];
  nextOffset: number | null;
}
export function listListings(input: ListListingsInput = {}): Promise<ListListingsOutput> {
  return api.get<ListListingsOutput>(`/api/public/listings` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListNewCarsInput {
  q?: string;
  offset?: number;
  fuel?: string;
  brand?: string;
  model?: string;
}
export interface ListNewCarsOutput {
  cars: {
    id: string;
    brand: string;
    model: string;
    priceFrom: number;
    fuel: string;
    bodyType: string;
    image: string | null;
  }[];
  nextOffset: number | null;
}
export function listNewCars(input: ListNewCarsInput = {}): Promise<ListNewCarsOutput> {
  return api.get<ListNewCarsOutput>(`/api/public/new-cars` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListPartFavoritesOutput {
  parts: {
    id: string;
    title: string;
    categoryLabel: string;
    conditionLabel: string;
    vehicle: string;
    reference: string;
    price: number | null;
    sellerName: string;
    professional: boolean;
    city: string;
    delegation: string | null;
    image: string | null;
  }[];
}
export function listPartFavorites(): Promise<ListPartFavoritesOutput> {
  return api.get<ListPartFavoritesOutput>(`/api/public/part-favorites`);
}

export interface ListPartsInput {
  q?: string;
  offset?: number;
  category?: string;
  subcategory?: string;
  condition?: string;
  brand?: string;
  model?: string;
  city?: string;
  delegation?: string;
  vin?: string;
}
export interface ListPartsOutput {
  parts: {
    id: string;
    title: string;
    categoryLabel: string;
    conditionLabel: string;
    vehicle: string;
    reference: string;
    price: number | null;
    sellerName: string;
    professional: boolean;
    city: string;
    delegation: string | null;
    image: string | null;
  }[];
  families: {
    value: string;
    label: string;
    children: {
      value: string;
      label: string;
    }[];
  }[];
  nextOffset: number | null;
}
export function listParts(input: ListPartsInput = {}): Promise<ListPartsOutput> {
  return api.get<ListPartsOutput>(`/api/public/parts` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListServicesInput {
  q?: string;
  offset?: number;
  category?: string;
  city?: string;
  delegation?: string;
}
export interface ListServicesOutput {
  services: {
    id: string;
    title: string;
    categoryLabel: string;
    providerName: string;
    professional: boolean;
    logo: string | null;
    city: string;
    delegation: string | null;
    image: string | null;
  }[];
  categories: {
    value: string;
    label: string;
  }[];
  nextOffset: number | null;
}
export function listServices(input: ListServicesInput = {}): Promise<ListServicesOutput> {
  return api.get<ListServicesOutput>(`/api/public/services` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListShowroomsInput {
  q?: string;
  offset?: number;
  city?: string;
}
export interface ListShowroomsOutput {
  showrooms: {
    id: string;
    name: string;
    city: string;
    address: string;
    phone: string;
    logo: string | null;
    listingsCount: number;
  }[];
  nextOffset: number | null;
}
export function listShowrooms(input: ListShowroomsInput = {}): Promise<ListShowroomsOutput> {
  return api.get<ListShowroomsOutput>(`/api/public/showrooms` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListSimilarListingsInput {
  id: string;
}
export interface ListSimilarListingsOutput {
  listings: {
    id: string;
    title: string;
    price: number;
    currency: string;
    year: number;
    mileage: number;
    fuel: string;
    city: string;
    sellerType: string;
    sellerName: string;
    image: string | null;
    urgent: boolean;
    featured: boolean;
  }[];
}
export function listSimilarListings(input: ListSimilarListingsInput): Promise<ListSimilarListingsOutput> {
  const { id, ...rest } = input;
  return api.get<ListSimilarListingsOutput>(`/api/public/similar-listings/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface PublishAdInput {
  kind: "voiture" | "service" | "piece";
  values: {
    [k: string]: string | undefined;
  };
  /**
   * @maxItems 6
   */
  images: string[];
}
export interface PublishAdOutput {
  status: string;
}
export function publishAd(input: PublishAdInput): Promise<PublishAdOutput> {
  return api.post<PublishAdOutput>(`/api/public/publish-ad`, input);
}

export interface ReportListingInput {
  listingId: string;
  reason: string;
  details?: string;
}
export interface ReportListingOutput {
  reported: boolean;
}
export function reportListing(input: ReportListingInput): Promise<ReportListingOutput> {
  return api.post<ReportListingOutput>(`/api/public/listing-reports`, input);
}

export interface SendMessageInput {
  id: string;
  body: string;
}
export interface SendMessageOutput {
  id: string;
  body: string;
  mine: boolean;
  createdAt: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}`, rest);
}

export interface SetFavoriteInput {
  id: string;
  favorite: boolean;
}
export interface SetFavoriteOutput {
  favorite: boolean;
}
export function setFavorite(input: SetFavoriteInput): Promise<SetFavoriteOutput> {
  const { id, ...rest } = input;
  return api.put<SetFavoriteOutput>(`/api/public/favorites/${encodeURIComponent(String(id))}`, rest);
}

export interface SetPartFavoriteInput {
  id: string;
  favorite: boolean;
}
export interface SetPartFavoriteOutput {
  favorite: boolean;
}
export function setPartFavorite(input: SetPartFavoriteInput): Promise<SetPartFavoriteOutput> {
  const { id, ...rest } = input;
  return api.put<SetPartFavoriteOutput>(`/api/public/part-favorites/${encodeURIComponent(String(id))}`, rest);
}

export interface StartConversationInput {
  listingId: string;
}
export interface StartConversationOutput {
  id: string;
}
export function startConversation(input: StartConversationInput): Promise<StartConversationOutput> {
  return api.post<StartConversationOutput>(`/api/public/conversations`, input);
}

export interface UploadListingPhotoInput {
  data: string;
}
export interface UploadListingPhotoOutput {
  url: string;
}
export function uploadListingPhoto(input: UploadListingPhotoInput): Promise<UploadListingPhotoOutput> {
  return api.post<UploadListingPhotoOutput>(`/api/public/listing-photos`, input);
}
