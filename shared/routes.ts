import { z } from "zod";
import { insertClothingSchema, insertOutfitSchema, upsertProfileSchema, clothes, outfits, userProfile } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  clothes: {
    list: {
      method: 'GET' as const,
      path: '/api/clothes' as const,
      responses: {
        200: z.array(z.custom<typeof clothes.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/clothes' as const,
      input: insertClothingSchema,
      responses: {
        201: z.custom<typeof clothes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/clothes/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
  outfits: {
    list: {
      method: 'GET' as const,
      path: '/api/outfits' as const,
      responses: {
        200: z.array(
          z.custom<typeof outfits.$inferSelect>().and(
            z.object({
              clothes: z.array(z.custom<typeof clothes.$inferSelect>()),
            })
          )
        ),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/outfits' as const,
      input: insertOutfitSchema.extend({
        clothingIds: z.array(z.number()),
      }),
      responses: {
        201: z.custom<typeof outfits.$inferSelect>().and(
            z.object({
              clothes: z.array(z.custom<typeof clothes.$inferSelect>()),
            })
          ),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/outfits/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
  ai: {
    suggestOutfit: {
      method: 'POST' as const,
      path: '/api/ai/suggest-outfit' as const,
      input: z.object({
        occasion: z.enum(['any', 'casual', 'formal', 'work', 'sport', 'evening']).optional(),
        lat: z.number().optional(),
        lon: z.number().optional(),
      }),
      responses: {
        200: z.object({
          weather: z.object({
            tempC: z.number(),
            condition: z.string(),
            emoji: z.string(),
          }).optional(),
          outfits: z.array(z.object({
            clothingIds: z.array(z.number()),
            name: z.string(),
            reasoning: z.string(),
            colorHarmony: z.array(z.string()),
          })),
        }),
      }
    },
    weather: {
      method: 'GET' as const,
      path: '/api/weather' as const,
      responses: {
        200: z.object({
          tempC: z.number(),
          condition: z.string(),
          emoji: z.string(),
        }),
      }
    },
    outfitFromPhoto: {
      method: 'POST' as const,
      path: '/api/ai/outfit-from-photo' as const,
      // multipart/form-data — photo field
      responses: {
        200: z.object({
          detectedItem: z.object({
            category: z.string(),
            color: z.string(),
            description: z.string(),
          }),
          photoUrl: z.string(),
          outfits: z.array(z.object({
            clothingIds: z.array(z.number()),
            name: z.string(),
            reasoning: z.string(),
            colorHarmony: z.array(z.string()),
          })),
        }),
      }
    },
    shoppingAssistant: {
      method: 'POST' as const,
      path: '/api/ai/shopping-assistant' as const,
      input: z.object({
        category: z.string(),
        color: z.string().optional(),
      }),
      responses: {
        200: z.object({
          advice: z.string(),
          similarItemsCount: z.number()
        })
      }
    }
  },
  calendar: {
    list: {
      method: 'GET' as const,
      path: '/api/calendar' as const,
      responses: {
        200: z.array(z.object({
          id: z.number(),
          date: z.string(),
          outfitId: z.number().nullable(),
          notes: z.string().nullable(),
        })),
      },
    },
    upsert: {
      method: 'POST' as const,
      path: '/api/calendar' as const,
      input: z.object({
        date: z.string(), // YYYY-MM-DD
        outfitId: z.number().nullable().optional(),
        notes: z.string().nullable().optional(),
      }),
      responses: {
        200: z.object({
          id: z.number(),
          date: z.string(),
          outfitId: z.number().nullable(),
          notes: z.string().nullable(),
        }),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/calendar/:date' as const,
      responses: {
        204: z.void(),
      },
    },
  },
  mixMatch: {
    method: 'POST' as const,
    path: '/api/ai/mix-match' as const,
    input: z.object({ clothingId: z.number() }),
    responses: {
      200: z.object({
        anchorId: z.number(),
        matches: z.array(z.object({
          clothingId: z.number(),
          category: z.string(),
          reason: z.string(),
        })),
        reasoning: z.string(),
      }),
      404: errorSchemas.notFound,
    },
  },
  uploads: {
    uploadImage: {
      method: 'POST' as const,
      path: '/api/upload' as const,
      responses: {
        200: z.object({
          url: z.string(),
          detectedType: z.string().optional(),
          detectedCategory: z.string().optional(),
          detectedColor: z.string().optional(),
          detectedStyle: z.string().optional(),
          detectedSeason: z.string().optional(),
          detectedPattern: z.string().optional(),
        })
      }
    }
  },
  profile: {
    get: {
      method: 'GET' as const,
      path: '/api/profile' as const,
      responses: {
        200: z.custom<typeof userProfile.$inferSelect>().nullable(),
      },
    },
    upsert: {
      method: 'PUT' as const,
      path: '/api/profile' as const,
      input: upsertProfileSchema,
      responses: {
        200: z.custom<typeof userProfile.$inferSelect>(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
