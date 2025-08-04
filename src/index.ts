// src/index.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { blockzaAPI } from './api.js';
import { DirectoryEntry } from './types.js';

const server = new Server(
  {
    name: 'blockza-directory-server',
    version: '1.0.0',
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'list_directories',
        description: 'List directories with optional filtering by category, verification status, or limit',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Filter by category (e.g., Web3, AI, Fintech)',
            },
            verified_only: {
              type: 'boolean',
              description: 'Show only verified directories',
            },
            limit: {
              type: 'number',
              description: 'Maximum number of directories to return (default: 10)',
              minimum: 1,
              maximum: 300,
            },
          },
        },
      },
      {
        name: 'search_directories',
        description: 'Search directories by name or founder name',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query for company name or founder name',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_directory_info',
        description: 'Get detailed information about a specific directory by name or slug',
        inputSchema: {
          type: 'object',
          properties: {
            identifier: {
              type: 'string',
              description: 'Directory name or slug to lookup',
            },
          },
          required: ['identifier'],
        },
      },
      {
        name: 'get_founder_info',
        description: 'Get information about directories founded by a specific person',
        inputSchema: {
          type: 'object',
          properties: {
            founder_name: {
              type: 'string',
              description: 'Name of the founder to search for',
            },
          },
          required: ['founder_name'],
        },
      },
      {
        name: 'get_popular_directories',
        description: 'Get the most popular directories based on views and likes',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Number of popular directories to return (default: 10)',
              minimum: 1,
              maximum: 20,
            },
          },
        },
      },
      {
        name: 'get_categories',
        description: 'Get all available directory categories',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_directories': {
        const { category, verified_only, limit = 10 } = args as {
          category?: string;
          verified_only?: boolean;
          limit?: number;
        };

        let directories: DirectoryEntry[];

        if (category) {
          directories = await blockzaAPI.searchDirectoriesByCategory(category, limit);
        } else if (verified_only) {
          directories = await blockzaAPI.getVerifiedDirectories(limit);
        } else {
          const allDirectories = await blockzaAPI.getAllDirectories();
          directories = allDirectories.slice(0, limit);
        }

        if (directories.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: category 
                  ? `No directories found for category: ${category}`
                  : 'No directories found matching your criteria',
              },
            ],
          };
        }

        const formatBrief = (dir: DirectoryEntry) => 
          `• **${dir.name}** (${dir.category}) - ${dir.shortDescription} [${dir.verificationStatus}]`;

        return {
          content: [
            {
              type: 'text',
              text: `Found ${directories.length} directories:\n\n${directories.map(formatBrief).join('\n')}`,
            },
          ],
        };
      }

      case 'search_directories': {
        const { query } = args as { query: string };
        const directories = await blockzaAPI.searchDirectoriesByName(query);

        if (directories.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: `No directories found for query: "${query}"`,
              },
            ],
          };
        }

        const results = directories.slice(0, 10).map(dir => blockzaAPI.formatDirectoryInfo(dir)).join('\n\n---\n\n');
        
        return {
          content: [
            {
              type: 'text',
              text: `Found ${directories.length} directories matching "${query}":\n\n${results}`,
            },
          ],
        };
      }

      case 'get_directory_info': {
        const { identifier } = args as { identifier: string };
        
        // Try to find by slug first, then by name
        let directory = await blockzaAPI.getDirectoryBySlug(identifier);
        
        if (!directory) {
          const searchResults = await blockzaAPI.searchDirectoriesByName(identifier);
          directory = searchResults[0] || null;
        }

        if (!directory) {
          return {
            content: [
              {
                type: 'text',
                text: `Directory not found: "${identifier}"`,
              },
            ],
          };
        }

        return {
          content: [
            {
              type: 'text',
              text: blockzaAPI.formatDirectoryInfo(directory),
            },
          ],
        };
      }

      case 'get_founder_info': {
        const { founder_name } = args as { founder_name: string };
        const directories = await blockzaAPI.getDirectoriesByFounder(founder_name);

        if (directories.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: `No directories found for founder: "${founder_name}"`,
              },
            ],
          };
        }

        const results = directories.map(dir => blockzaAPI.formatDirectoryInfo(dir)).join('\n\n---\n\n');
        
        return {
          content: [
            {
              type: 'text',
              text: `Found ${directories.length} directories by ${founder_name}:\n\n${results}`,
            },
          ],
        };
      }

      case 'get_popular_directories': {
        const { limit = 10 } = args as { limit?: number };
        const directories = await blockzaAPI.getPopularDirectories(limit);

        const results = directories.map((dir, index) => 
          `${index + 1}. **${dir.name}** - ${dir.views} views, ${dir.likes} likes\n   ${dir.shortDescription}`
        ).join('\n\n');

        return {
          content: [
            {
              type: 'text',
              text: `Top ${directories.length} Popular Directories:\n\n${results}`,
            },
          ],
        };
      }

      case 'get_categories': {
        const categories = await blockzaAPI.getDirectoryCategories();
        
        return {
          content: [
            {
              type: 'text',
              text: `Available Categories (${categories.length}):\n\n${categories.map(cat => `• ${cat}`).join('\n')}`,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Blockza Directory MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server failed to start:', error);
  process.exit(1);
});