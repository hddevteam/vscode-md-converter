import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import {
  escapeMarkdownAltText,
  getImageFileExtension,
  markdownAssetPath,
  ooxmlRelationshipsPartPath,
  parseOoxmlRelationships,
  parseXmlAttributes,
  resolveOoxmlPartPath
} from '../utils/ooxmlImageAssets';

export class PowerPointImageExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PowerPointImageExportError';
  }
}

export interface PowerPointImageLink {
  altText: string;
  markdownPath: string;
}

export async function exportPowerPointSlideImages(
  zip: JSZip,
  slidePart: string,
  outputPath: string,
  slideNumber: number
): Promise<PowerPointImageLink[]> {
  const slideFile = zip.file(slidePart);
  if (!slideFile) {
    return [];
  }

  const slideXml = await slideFile.async('text');
  const slideRelationshipsFile = zip.file(ooxmlRelationshipsPartPath(slidePart));
  if (!slideRelationshipsFile) {
    return [];
  }

  const slideRelationships = parseOoxmlRelationships(await slideRelationshipsFile.async('text'));
  const imageDirectoryName = `${path.basename(outputPath, path.extname(outputPath))}_images`;
  const imageDirectory = path.join(path.dirname(outputPath), imageDirectoryName);
  const links: PowerPointImageLink[] = [];
  let imageIndex = 0;

  for (const pictureMatch of slideXml.matchAll(/<(?:[\w.-]+:)?pic\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?pic\s*>/g)) {
    const pictureXml = pictureMatch[1];
    const propertiesMatch = pictureXml.match(/<(?:[\w.-]+:)?cNvPr\b([^>]*)\/?>/);
    const properties = propertiesMatch ? parseXmlAttributes(propertiesMatch[1]) : {};
    const altText = properties.descr || properties.title || properties.name || 'Image';

    for (const blipMatch of pictureXml.matchAll(/<(?:[\w.-]+:)?blip\b([^>]*)\/?>/g)) {
      const relationshipId = parseXmlAttributes(blipMatch[1])['r:embed'];
      const imageRelationship = relationshipId ? slideRelationships.get(relationshipId) : undefined;
      if (!imageRelationship || imageRelationship.targetMode === 'External') {
        continue;
      }

      const imagePart = resolveOoxmlPartPath(slidePart, imageRelationship.target);
      const imageFile = imagePart ? zip.file(imagePart) : undefined;
      if (!imagePart || !imageFile) {
        throw new PowerPointImageExportError(`Missing image data on slide ${slideNumber}`);
      }

      const data = await imageFile.async('nodebuffer');
      const extension = getImageFileExtension(imagePart, data);
      const fileName = `slide-${slideNumber}-image-${++imageIndex}${extension}`;
      const outputImagePath = path.join(imageDirectory, fileName);

      try {
        await fs.mkdir(imageDirectory, { recursive: true });
        await fs.writeFile(outputImagePath, data);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new PowerPointImageExportError(`Failed to export slide ${slideNumber} image: ${message}`);
      }

      links.push({
        altText: escapeMarkdownAltText(altText),
        markdownPath: markdownAssetPath(outputPath, outputImagePath)
      });
    }
  }

  return links;
}

export function formatPowerPointImageLinks(links: PowerPointImageLink[]): string {
  if (links.length === 0) {
    return '';
  }

  return `${links.map(link => `![${link.altText}](${link.markdownPath})`).join('\n\n')}\n\n`;
}
