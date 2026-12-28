export interface LocalPageData {
  city: string;
  cityName: string;
  category: string;
  categoryName: string;
  categoryTab: string;
  businesses: { id: string; name: string; description: string; logoUrl: string | null }[];
}
