'use server';

import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export type MediaUsageFilter = 'all' | 'products' | 'unattached';

async function getActiveCatalogImageUrls(): Promise<string[]> {
  const [products, articles] = await Promise.all([
    prisma.product.findMany({
      where: { isDeleted: false },
      select: { images: true },
    }),
    prisma.article.findMany({
      select: { image: true },
    }),
  ]);

  const urlSet = new Set<string>();
  for (const prod of products) {
    for (const img of prod.images || []) {
      if (img && img.trim()) urlSet.add(img.trim());
    }
  }
  for (const art of articles) {
    if (art.image && art.image.trim()) urlSet.add(art.image.trim());
  }
  return Array.from(urlSet);
}

export async function getMediaList(
  page = 1,
  limit = 24,
  search = '',
  mediaType = 'all',
  dateFilter = 'all',
  usageFilter: MediaUsageFilter = 'all'
) {
  await requireAdmin();
  const safePage = Math.max(1, page);
  const skip = (safePage - 1) * limit;

  const andConditions: any[] = [{ isDeleted: false }];

  if (mediaType === 'images') {
    andConditions.push({
      OR: [
        { url: { endsWith: '.jpg', mode: 'insensitive' as const } },
        { url: { endsWith: '.jpeg', mode: 'insensitive' as const } },
        { url: { endsWith: '.png', mode: 'insensitive' as const } },
        { url: { endsWith: '.gif', mode: 'insensitive' as const } },
        { url: { endsWith: '.webp', mode: 'insensitive' as const } },
        { url: { endsWith: '.svg', mode: 'insensitive' as const } },
        { url: { endsWith: '.avif', mode: 'insensitive' as const } },
        { url: { endsWith: '.jfif', mode: 'insensitive' as const } },
      ],
    });
  } else if (mediaType === 'videos') {
    andConditions.push({
      OR: [
        { url: { endsWith: '.mp4', mode: 'insensitive' as const } },
        { url: { endsWith: '.webm', mode: 'insensitive' as const } },
        { url: { endsWith: '.ogg', mode: 'insensitive' as const } },
        { url: { endsWith: '.mov', mode: 'insensitive' as const } },
      ],
    });
  } else if (mediaType === 'documents') {
    andConditions.push({
      OR: [
        { url: { endsWith: '.pdf', mode: 'insensitive' as const } },
        { url: { endsWith: '.doc', mode: 'insensitive' as const } },
        { url: { endsWith: '.docx', mode: 'insensitive' as const } },
        { url: { endsWith: '.xls', mode: 'insensitive' as const } },
        { url: { endsWith: '.xlsx', mode: 'insensitive' as const } },
      ],
    });
  } else if (mediaType === 'audios') {
    andConditions.push({
      OR: [
        { url: { endsWith: '.mp3', mode: 'insensitive' as const } },
        { url: { endsWith: '.wav', mode: 'insensitive' as const } },
      ],
    });
  }

  if (dateFilter !== 'all') {
    const now = new Date();
    if (dateFilter === 'last_30_days') {
      const startDate = new Date();
      startDate.setDate(now.getDate() - 30);
      andConditions.push({ createdAt: { gte: startDate } });
    } else if (dateFilter === 'this_year') {
      const startDate = new Date(now.getFullYear(), 0, 1);
      andConditions.push({ createdAt: { gte: startDate } });
    } else if (dateFilter === 'last_year') {
      const startDate = new Date(now.getFullYear() - 1, 0, 1);
      const endDate = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59);
      andConditions.push({ createdAt: { gte: startDate, lte: endDate } });
    }
  }

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    andConditions.push({
      OR: [
        { title: { contains: trimmedSearch, mode: 'insensitive' as const } },
        { altText: { contains: trimmedSearch, mode: 'insensitive' as const } },
        { link: { contains: trimmedSearch, mode: 'insensitive' as const } },
        { url: { contains: trimmedSearch, mode: 'insensitive' as const } },
      ],
    });
  }

  const catalogUrls = await getActiveCatalogImageUrls();

  if (usageFilter === 'products') {
    if (catalogUrls.length === 0) {
      andConditions.push({ id: '__none__' });
    } else {
      andConditions.push({ url: { in: catalogUrls } });
    }
  } else if (usageFilter === 'unattached') {
    if (catalogUrls.length > 0) {
      andConditions.push({ url: { notIn: catalogUrls } });
    }
  }

  const where = andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

  const [items, total, allCount, productsCount] = await Promise.all([
    prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.media.count({ where }),
    prisma.media.count({ where: { isDeleted: false } }),
    catalogUrls.length > 0
      ? prisma.media.count({
          where: { isDeleted: false, url: { in: catalogUrls } },
        })
      : Promise.resolve(0),
  ]);

  const counts = {
    all: allCount,
    products: productsCount,
    unattached: Math.max(0, allCount - productsCount),
  };

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    counts,
  };
}

export async function syncCatalogMediaAction() {
  await requireAdmin();

  try {
    const [products, articles] = await Promise.all([
      prisma.product.findMany({
        where: { isDeleted: false },
        select: { title: true, images: true },
      }),
      prisma.article.findMany({
        select: { title: true, image: true },
      }),
    ]);

    const urlToTitle = new Map<string, string>();
    for (const prod of products) {
      for (const img of prod.images || []) {
        const clean = (img || '').trim();
        if (clean && /^https?:\/\//i.test(clean) && !urlToTitle.has(clean)) {
          urlToTitle.set(clean, prod.title);
        }
      }
    }
    for (const art of articles) {
      const clean = (art.image || '').trim();
      if (clean && /^https?:\/\//i.test(clean) && !urlToTitle.has(clean)) {
        urlToTitle.set(clean, art.title);
      }
    }

    const candidateUrls = Array.from(urlToTitle.keys());
    if (candidateUrls.length === 0) {
      const total = await prisma.media.count({ where: { isDeleted: false } });
      return { success: true, addedCount: 0, restoredCount: 0, total };
    }

    const existing = await prisma.media.findMany({
      where: { url: { in: candidateUrls } },
      select: { id: true, url: true, isDeleted: true },
    });

    const existingMap = new Map(existing.map((m) => [m.url, m]));
    const toRestoreIds: string[] = [];
    const toCreate: Array<{ url: string; title: string; altText: string }> = [];

    for (const url of candidateUrls) {
      const found = existingMap.get(url);
      if (!found) {
        const title = urlToTitle.get(url) || 'Média catalogue';
        toCreate.push({ url, title, altText: title });
      } else if (found.isDeleted) {
        toRestoreIds.push(found.id);
      }
    }

    if (toRestoreIds.length > 0) {
      await prisma.media.updateMany({
        where: { id: { in: toRestoreIds } },
        data: { isDeleted: false, deletedAt: null },
      });
    }

    if (toCreate.length > 0) {
      await prisma.media.createMany({
        data: toCreate,
        skipDuplicates: true,
      });
    }

    const total = await prisma.media.count({ where: { isDeleted: false } });
    revalidatePath('/admin/media');

    return {
      success: true,
      addedCount: toCreate.length,
      restoredCount: toRestoreIds.length,
      total,
    };
  } catch (error: any) {
    console.error('Error syncing catalog media:', error);
    return {
      success: false,
      addedCount: 0,
      restoredCount: 0,
      error: 'Erreur lors de la synchronisation des médias.',
    };
  }
}

export async function getMediaByUrl(url: string) {
  return await prisma.media.findUnique({
    where: { url },
  });
}

export async function updateMediaAction(
  id: string,
  data: { title?: string; altText?: string; description?: string; legend?: string; link?: string }
) {
  await requireAdmin();

  try {
    const updated = await prisma.media.update({
      where: { id },
      data,
    });
    revalidatePath('/admin/media');
    return { success: true, media: updated };
  } catch (error: any) {
    console.error('Error updating media:', error);
    return { success: false, error: 'Erreur lors de la mise à jour du média' };
  }
}

export async function deleteMediaAction(id: string) {
  await requireAdmin();

  try {
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) return { success: false, error: 'Média introuvable' };

    await prisma.media.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    revalidatePath('/admin/media');
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting media:', error);
    return { success: false, error: 'Erreur lors de la suppression du média' };
  }
}

export async function deleteMultipleMediaAction(ids: string[]) {
  await requireAdmin();

  try {
    await prisma.media.updateMany({
      where: { id: { in: ids } },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    revalidatePath('/admin/media');
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting multiple media:', error);
    return { success: false, error: 'Erreur lors de la suppression des médias' };
  }
}

export async function uploadMediaAction(formData: FormData) {
  await requireAdmin();

  try {
    const file = formData.get('file') as File;
    if (!file) return { error: 'Aucun fichier fourni' };

    const ALLOWED_MIME_TYPES = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime',
      'application/pdf',
    ]);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return {
        error: 'Type de fichier non autorisé. Formats acceptés : images, vidéos web et PDF.',
      };
    }

    if (file.size > 10 * 1024 * 1024) {
      return { error: 'Fichier trop volumineux (max 10 Mo).' };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const secureUrl = await new Promise<string>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'waeltishop/media' }, (error, result) => {
          if (error || !result) reject(error);
          else resolve(result.secure_url);
        })
        .end(buffer);
    });

    const media = await prisma.media.create({
      data: {
        url: secureUrl,
        title: file.name,
      },
    });

    revalidatePath('/admin/media');
    return { success: true, url: secureUrl, media };
  } catch (error: any) {
    console.error('Error uploading media:', error);
    return { error: "Erreur lors de l'upload" };
  }
}

export async function uploadMultipleMediaAction(formData: FormData) {
  await requireAdmin();

  try {
    const files = formData.getAll('files') as File[];
    const singleFile = formData.get('file') as File | null;
    const allFiles = files && files.length > 0 ? files : singleFile ? [singleFile] : [];

    if (allFiles.length === 0) return { error: 'Aucun fichier fourni' };

    const ALLOWED_MIME_TYPES = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime',
      'application/pdf',
    ]);

    const results: Array<{ url: string; media: any }> = [];
    const errors: string[] = [];

    for (const file of allFiles) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        errors.push(`${file.name}: Type de fichier non autorisé.`);
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        errors.push(`${file.name}: Fichier trop volumineux (> 10 Mo).`);
        continue;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const secureUrl = await new Promise<string>((resolve, reject) => {
          cloudinary.uploader
            .upload_stream({ folder: 'waeltishop/media' }, (error, result) => {
              if (error || !result) reject(error);
              else resolve(result.secure_url);
            })
            .end(buffer);
        });

        const media = await prisma.media.create({
          data: {
            url: secureUrl,
            title: file.name,
          },
        });

        results.push({ url: secureUrl, media });
      } catch (err: any) {
        console.error(`Error uploading ${file.name}:`, err);
        errors.push(`${file.name}: Échec du téléversement.`);
      }
    }

    if (results.length > 0) {
      revalidatePath('/admin/media');
    }

    return {
      success: results.length > 0,
      urls: results.map((r) => r.url),
      items: results,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error: any) {
    console.error('Error uploading multiple media:', error);
    return { error: 'Erreur lors du téléversement' };
  }
}
