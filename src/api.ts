// src/api.ts
import axios from 'axios';
import { ApiResponse, DirectoryEntry, SearchParams } from './types.js';

const BASE_URL = 'https://api.blockza.io/api';

class BlockzaAPI {
  private async makeRequest(endpoint: string): Promise<ApiResponse> {
    try {
      const response = await axios.get(`${BASE_URL}${endpoint}`, {
        timeout: 10000,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Blockza-MCP-Server/1.0.0'
        }
      });
      return response.data;
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async getAllDirectories(): Promise<DirectoryEntry[]> {
    const response = await this.makeRequest('/directory');
    return response.data || [];
  }

  async searchDirectoriesByCategory(category: string, limit: number = 10): Promise<DirectoryEntry[]> {
    const directories = await this.getAllDirectories();
    return directories
      .filter(dir => dir.category.toLowerCase().includes(category.toLowerCase()))
      .slice(0, limit);
  }

  async searchDirectoriesByName(name: string): Promise<DirectoryEntry[]> {
    const directories = await this.getAllDirectories();
    return directories.filter(dir => 
      dir.name.toLowerCase().includes(name.toLowerCase()) ||
      dir.founderName.toLowerCase().includes(name.toLowerCase())
    );
  }

  async getDirectoryBySlug(slug: string): Promise<DirectoryEntry | null> {
    const directories = await this.getAllDirectories();
    return directories.find(dir => dir.slug.toLowerCase() === slug.toLowerCase()) || null;
  }

  async getVerifiedDirectories(limit: number = 10): Promise<DirectoryEntry[]> {
    const directories = await this.getAllDirectories();
    return directories
      .filter(dir => dir.verificationStatus === 'verified')
      .slice(0, limit);
  }

  async getDirectoriesByFounder(founderName: string): Promise<DirectoryEntry[]> {
    const directories = await this.getAllDirectories();
    return directories.filter(dir => 
      dir.founderName.toLowerCase().includes(founderName.toLowerCase())
    );
  }

  async getPopularDirectories(limit: number = 10): Promise<DirectoryEntry[]> {
    const directories = await this.getAllDirectories();
    return directories
      .sort((a, b) => (b.views + b.likes) - (a.views + a.likes))
      .slice(0, limit);
  }

  async getDirectoryCategories(): Promise<string[]> {
    const directories = await this.getAllDirectories();
    const categories = new Set(directories.map(dir => dir.category));
    return Array.from(categories).sort();
  }

  formatDirectoryInfo(directory: DirectoryEntry): string {
    const promotionSettings = typeof directory.promotionSettings === 'string' 
      ? JSON.parse(directory.promotionSettings) 
      : directory.promotionSettings;

    return `
**${directory.name}**
- **Category**: ${directory.category} (${directory.subcategory})
- **Description**: ${directory.shortDescription}
- **Founder**: ${directory.founderName}
- **Founder Details**: ${directory.founderDetails}
- **Verification Status**: ${directory.verificationStatus}
- **Views**: ${directory.views} | **Likes**: ${directory.likes}
- **Website**: ${directory.url}
- **Social Links**: 
  - LinkedIn: ${directory.socialLinks.linkedin || 'Not provided'}
  - Twitter: ${directory.socialLinks.twitter || 'Not provided'}
- **Business Partnership**: ${promotionSettings.interestedInBusinessPartnership ? 'Yes' : 'No'}
- **Affiliate Program**: ${promotionSettings.hasAffiliateProgram ? 'Yes' : 'No'}
- **Created**: ${new Date(directory.createdAt).toLocaleDateString()}
    `.trim();
  }
}

export const blockzaAPI = new BlockzaAPI();