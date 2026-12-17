import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { ConversionOptions, ConversionResult } from '../types';
import { FileUtils } from '../utils/fileUtils';
import { I18n } from '../i18n';
import { ToolDetection } from '../utils/toolDetection';
import { PdfToTextConverter } from './pdfToText';
import { getImageFileExtension, markdownAssetPath } from '../utils/ooxmlImageAssets';

const execFileAsync = promisify(execFile);

interface PageImage {
  page: number;
  index: number;
  fileName: string;
  data: Buffer;
}

export class PdfToMarkdownConverter {
  static async convert(inputPath: string, options?: ConversionOptions): Promise<ConversionResult> {
    const startTime = Date.now();
    let tempDirectory: string | undefined;

    try {
      const validation = await FileUtils.validateFile(inputPath);
      if (!validation.isValid || validation.fileType !== 'pdf') {
        return {
          success: false,
          inputPath,
          error: validation.error || I18n.t('error.unsupportedFormat', validation.fileType || path.extname(inputPath))
        };
      }

      const imageTool = await ToolDetection.detectPdfImagesUtils();
      if (!imageTool.isInstalled || !imageTool.executablePath) {
        return {
          success: false,
          inputPath,
          error: I18n.t('pdfMarkdown.toolNotFound')
        };
      }

      const pdfData = await PdfToTextConverter.parsePdfData(inputPath);
      const config = FileUtils.getConfig();
      const outputDirectory = options?.outputDirectory || config.outputDirectory || path.dirname(inputPath);
      const outputPath = FileUtils.generateOutputPath(inputPath, '.md', outputDirectory);
      const outputBaseName = path.basename(outputPath, path.extname(outputPath));
      const imageDirectoryName = `${outputBaseName}_images`;
      const imageDirectory = path.join(path.dirname(outputPath), imageDirectoryName);

      tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'pdf-markdown-images-'));
      const pageImages: PageImage[] = [];
      const outputPrefix = path.join(tempDirectory, 'embedded-image');
      await execFileAsync(
        imageTool.executablePath,
        ['-png', '-j', '-p', '-q', inputPath, outputPrefix],
        { timeout: 60_000, maxBuffer: 8 * 1024 * 1024 }
      );

      const imageObjectIndexes = new Map<number, number>();
      const prefixName = path.basename(outputPrefix);
      const pageImagePattern = new RegExp(`^${prefixName}-(\\d+)-(\\d+)(?:-[^.]+)?\\.`);
      const extractedFiles = (await fs.readdir(tempDirectory))
        .filter(name => name.startsWith(`${prefixName}-`))
        .sort((left, right) => {
          const leftMatch = left.match(pageImagePattern);
          const rightMatch = right.match(pageImagePattern);
          if (!leftMatch || !rightMatch) {
            return left.localeCompare(right);
          }
          return Number(leftMatch[1]) - Number(rightMatch[1]) || Number(leftMatch[2]) - Number(rightMatch[2]);
        });

      for (const extractedFile of extractedFiles) {
        const pageMatch = extractedFile.match(pageImagePattern);
        if (!pageMatch) {
          throw new Error(`Could not determine the page number for extracted PDF image ${extractedFile}`);
        }

        const page = Number(pageMatch[1]);
        if (page < 1 || page > pdfData.numpages) {
          throw new Error(`Poppler returned an invalid page number for extracted image ${extractedFile}`);
        }

        const extractedPath = path.join(tempDirectory, extractedFile);
        const stats = await fs.stat(extractedPath);
        if (!stats.isFile()) {
          continue;
        }

        const data = await fs.readFile(extractedPath);
        const extension = getImageFileExtension(extractedFile, data);
        if (extension === '.bin') {
          throw new Error(`Unsupported PDF image format: ${path.extname(extractedFile) || 'unknown'}`);
        }

        const imageIndex = (imageObjectIndexes.get(page) || 0) + 1;
        imageObjectIndexes.set(page, imageIndex);
        pageImages.push({
          page,
          index: imageIndex,
          fileName: `page-${page}-image-${imageIndex}${extension}`,
          data
        });
      }

      let markdown = PdfToTextConverter.formatPdfText(pdfData).trimEnd();
      if (pageImages.length > 0) {
        await fs.mkdir(imageDirectory, { recursive: true });
        markdown += `\n\n## ${I18n.t('pdfMarkdown.imagesByPage')}\n\n`;

        let currentPage = 0;
        for (const image of pageImages) {
          const outputImagePath = path.join(imageDirectory, image.fileName);
          await fs.writeFile(outputImagePath, image.data);

          if (image.page !== currentPage) {
            currentPage = image.page;
            markdown += `### ${I18n.t('pdfMarkdown.page', currentPage)}\n\n`;
          }

          const relativeImagePath = markdownAssetPath(outputPath, outputImagePath);
          markdown += `![${I18n.t('pdfMarkdown.imageAlt', image.page, image.index)}](${relativeImagePath})\n\n`;
        }
      }

      await FileUtils.writeFile(outputPath, markdown);

      return {
        success: true,
        inputPath,
        outputPath,
        duration: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        inputPath,
        error: I18n.t('error.conversionFailed', error instanceof Error ? error.message : I18n.t('error.unknownError'))
      };
    } finally {
      if (tempDirectory) {
        await fs.rm(tempDirectory, { recursive: true, force: true });
      }
    }
  }
}
