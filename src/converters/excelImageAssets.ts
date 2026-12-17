import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import {
  escapeMarkdownAltText,
  getImageFileExtension,
  getXmlElementText,
  markdownAssetPath,
  ooxmlRelationshipsPartPath,
  parseOoxmlRelationships,
  parseXmlAttributes,
  resolveOoxmlPartPath
} from '../utils/ooxmlImageAssets';

export interface ExcelImageAsset {
  worksheetName: string;
  worksheetIndex: number;
  cellReference: string;
  altText: string;
  sourcePart: string;
  data: Buffer;
}

export interface ExcelImageLink {
  cellReference: string;
  altText: string;
  markdownPath: string;
}

export function formatExcelImageLinks(links: ExcelImageLink[], heading: string): string {
  if (links.length === 0) {
    return '';
  }

  const markdown = [`### ${heading}`, ''];
  for (const link of links) {
    const cellLabel = link.cellReference ? `**${link.cellReference}**: ` : '';
    markdown.push(`- ${cellLabel}![${escapeMarkdownAltText(link.altText)}](${link.markdownPath})`);
  }

  return `${markdown.join('\n')}\n\n`;
}

export async function extractExcelImageAssets(inputPath: string): Promise<Map<string, ExcelImageAsset[]>> {
  if (path.extname(inputPath).toLowerCase() !== '.xlsx') {
    return new Map();
  }

  const zip = await JSZip.loadAsync(await fs.readFile(inputPath));
  const workbookPart = 'xl/workbook.xml';
  const workbookFile = zip.file(workbookPart);
  const workbookRelationshipsFile = zip.file(ooxmlRelationshipsPartPath(workbookPart));
  if (!workbookFile || !workbookRelationshipsFile) {
    return new Map();
  }

  const [workbookXml, workbookRelationshipsXml] = await Promise.all([
    workbookFile.async('text'),
    workbookRelationshipsFile.async('text')
  ]);
  const workbookRelationships = parseOoxmlRelationships(workbookRelationshipsXml);
  const sheetTags = [...workbookXml.matchAll(/<(?:[\w.-]+:)?sheet\b([^>]*)\/?>/g)];
  const imageAssetsByWorksheet = new Map<string, ExcelImageAsset[]>();

  for (let worksheetIndex = 0; worksheetIndex < sheetTags.length; worksheetIndex++) {
    const sheetAttributes = parseXmlAttributes(sheetTags[worksheetIndex][1]);
    const worksheetName = sheetAttributes.name;
    const relationshipId = sheetAttributes['r:id'];
    const worksheetRelationship = relationshipId ? workbookRelationships.get(relationshipId) : undefined;
    if (!worksheetName || !worksheetRelationship || worksheetRelationship.targetMode === 'External') {
      continue;
    }

    const worksheetPart = resolveOoxmlPartPath(workbookPart, worksheetRelationship.target);
    if (!worksheetPart) {
      continue;
    }

    const worksheetFile = zip.file(worksheetPart);
    if (!worksheetFile) {
      continue;
    }

    const worksheetXml = await worksheetFile.async('text');
    const drawingTag = worksheetXml.match(/<(?:[\w.-]+:)?drawing\b([^>]*)\/?>/);
    const drawingRelationshipId = drawingTag
      ? parseXmlAttributes(drawingTag[1])['r:id']
      : undefined;
    if (!drawingRelationshipId) {
      continue;
    }

    const worksheetRelationshipsFile = zip.file(ooxmlRelationshipsPartPath(worksheetPart));
    if (!worksheetRelationshipsFile) {
      throw new Error(`Missing worksheet relationships for ${worksheetName}`);
    }

    const worksheetRelationships = parseOoxmlRelationships(await worksheetRelationshipsFile.async('text'));
    const drawingRelationship = worksheetRelationships.get(drawingRelationshipId);
    if (!drawingRelationship || drawingRelationship.targetMode === 'External') {
      throw new Error(`Missing drawing relationship for worksheet ${worksheetName}`);
    }

    const drawingPart = resolveOoxmlPartPath(worksheetPart, drawingRelationship.target);
    const drawingFile = drawingPart ? zip.file(drawingPart) : undefined;
    if (!drawingPart || !drawingFile) {
      throw new Error(`Missing drawing file for worksheet ${worksheetName}`);
    }

    const drawingXml = await drawingFile.async('text');
    const drawingRelationshipsFile = zip.file(ooxmlRelationshipsPartPath(drawingPart));
    const drawingRelationships = drawingRelationshipsFile
      ? parseOoxmlRelationships(await drawingRelationshipsFile.async('text'))
      : new Map();
    const worksheetAssets: ExcelImageAsset[] = [];

    for (const anchorMatch of drawingXml.matchAll(/<(?:[\w.-]+:)?(?:oneCellAnchor|twoCellAnchor)\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?(?:oneCellAnchor|twoCellAnchor)\s*>/g)) {
      const anchorXml = anchorMatch[1];
      const fromAnchor = anchorXml.match(/<(?:[\w.-]+:)?from\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?from\s*>/);
      const columnIndex = fromAnchor ? Number(getXmlElementText(fromAnchor[1], 'col')) : Number.NaN;
      const rowIndex = fromAnchor ? Number(getXmlElementText(fromAnchor[1], 'row')) : Number.NaN;
      const cellReference = Number.isInteger(columnIndex) && columnIndex >= 0 && Number.isInteger(rowIndex) && rowIndex >= 0
        ? `${columnIndexToLetters(columnIndex + 1)}${rowIndex + 1}`
        : '';
      const pictureProperties = anchorXml.match(/<(?:[\w.-]+:)?cNvPr\b([^>]*)\/?>/);
      const pictureAttributes = pictureProperties ? parseXmlAttributes(pictureProperties[1]) : {};
      const altText = pictureAttributes.descr || pictureAttributes.title || pictureAttributes.name || 'Image';

      for (const blipMatch of anchorXml.matchAll(/<(?:[\w.-]+:)?blip\b([^>]*)\/?>/g)) {
        const embedRelationshipId = parseXmlAttributes(blipMatch[1])['r:embed'];
        const mediaRelationship = embedRelationshipId ? drawingRelationships.get(embedRelationshipId) : undefined;
        if (!mediaRelationship || mediaRelationship.targetMode === 'External') {
          continue;
        }

        const sourcePart = resolveOoxmlPartPath(drawingPart, mediaRelationship.target);
        const mediaFile = sourcePart ? zip.file(sourcePart) : undefined;
        if (!sourcePart || !mediaFile) {
          throw new Error(`Missing image data for worksheet ${worksheetName}`);
        }

        worksheetAssets.push({
          worksheetName,
          worksheetIndex: worksheetIndex + 1,
          cellReference,
          altText,
          sourcePart,
          data: await mediaFile.async('nodebuffer')
        });
      }
    }

    if (worksheetAssets.length > 0) {
      imageAssetsByWorksheet.set(worksheetName, worksheetAssets);
    }
  }

  return imageAssetsByWorksheet;
}

export async function writeExcelImageAssets(
  assets: ExcelImageAsset[],
  outputPath: string
): Promise<ExcelImageLink[]> {
  if (assets.length === 0) {
    return [];
  }

  const outputDirectory = path.dirname(outputPath);
  const assetDirectoryName = `${path.basename(outputPath, path.extname(outputPath))}_images`;
  const assetDirectory = path.join(outputDirectory, assetDirectoryName);
  await fs.mkdir(assetDirectory, { recursive: true });

  const perWorksheetIndexes = new Map<number, number>();
  const links: ExcelImageLink[] = [];

  for (const asset of assets) {
    const imageIndex = (perWorksheetIndexes.get(asset.worksheetIndex) || 0) + 1;
    perWorksheetIndexes.set(asset.worksheetIndex, imageIndex);
    const extension = getImageFileExtension(asset.sourcePart, asset.data);
    const fileName = `sheet-${asset.worksheetIndex}-image-${imageIndex}${extension}`;
    const assetPath = path.join(assetDirectory, fileName);
    await fs.writeFile(assetPath, asset.data);

    links.push({
      cellReference: asset.cellReference,
      altText: asset.altText,
      markdownPath: markdownAssetPath(outputPath, assetPath)
    });
  }

  return links;
}

function columnIndexToLetters(index: number): string {
  let column = index;
  let letters = '';

  while (column > 0) {
    const remainder = (column - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    column = Math.floor((column - 1) / 26);
  }

  return letters;
}
