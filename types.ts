export interface Book {
  id: string;
  title: string;
  author: string;
  isSeries: boolean;
  bookNumber?: number | string;
  dateAdded: string;
  genre?: string;
  coverImage?: string;
  hasBeenRead: boolean;
  rating?: number;
  copies: number;
  price: number;
}