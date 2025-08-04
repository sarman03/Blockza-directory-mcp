// src/types.ts
export interface SocialLinks {
    facebook: string;
    linkedin: string;
    youtube: string;
    twitter: string;
    telegram: string;
  }
  
  export interface PromotionSettings {
    interestedInBusinessPartnership: boolean;
    hasAffiliateProgram: boolean;
  }
  
  export interface TeamMember {
    name: string;
    role: string;
    image?: string;
  }
  
  export interface DirectoryEntry {
    socialLinks: SocialLinks;
    promotionSettings: PromotionSettings | string;
    _id: string;
    name: string;
    slug: string;
    shortDescription: string;
    detail: string;
    verificationStatus: 'pending' | 'verified' | 'rejected';
    founderName: string;
    founderDetails: string;
    founderEmail: string;
    founderFollowers: number | null;
    founderResponseRate: number | null;
    followerPrice: number | null;
    url: string;
    category: string;
    subcategory: string;
    logo: string;
    founderImage: string;
    banner: string;
    isPromoted: boolean;
    likes: number;
    views: number;
    teamMembers: TeamMember[];
    createdAt: string;
    updatedAt: string;
    __v: number;
  }
  
  export interface ApiResponse {
    success: boolean;
    data: DirectoryEntry[];
  }
  
  export interface SearchParams {
    category?: string;
    subcategory?: string;
    verificationStatus?: string;
    name?: string;
    founderName?: string;
    limit?: number;
  }