// src/types/lost-item.types.ts
export interface LostItem {
  id: number;
  itemDescription: string;
  location: string; //newly added as of December 10, 2026
  dateReported: string;
  reportedBy: string;
  contactNumber: string;
  isDone: boolean;
  isExpired: boolean;
  dateTransferred: string | null;
  isSeen: boolean;
  filePath: string | null;
  createdAt: string;
  updatedAt: string;
  userId?: number;
}

//newly added as of December 10, 2026
export interface CreateLostItemRequest {
  itemDescription: string;
  location: string;
  reportedBy?: string;
  contactNumber?: string;
  filePath?: string | null;
  userId?: number | null;
}