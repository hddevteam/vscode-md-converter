import * as fs from 'fs/promises';
import * as path from 'path';
import * as mammoth from 'mammoth';
import { I18n } from '../i18n';
import { ConversionResult, ConversionOptions, MarkdownInfoConfig } from '../types';
import { FileUtils } from '../utils/fileUtils';
import { MarkdownInfoBlockGenerator, DocumentMetadata, ConversionWarning } from './markdownInfoBlockGenerator';

class ImageAttachmentExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageAttachmentExportError';
  }
}

export class WordToMarkdownConverter {
  private static readonly tableCellLineBreakPlaceholder = '%%WORD_TABLE_CELL_BREAK%%';

  /**
   * Clean up markdown text by removing unwanted HTML tags and fixing formatting issues
   */
  static cleanupMarkdown(markdown: string): string {
    let cleaned = markdown;
    
    // Remove OLE link tags (like <a id="OLE_LINK5"></a>)
    cleaned = cleaned.replace(/<a\s+id="OLE_LINK\d+"><\/a>/gi, '');
    
    // Remove other empty anchor tags
    cleaned = cleaned.replace(/<a\s+[^>]*><\/a>/gi, '');
    
    // Remove unnecessary HTML tags (but preserve markdown links)
    cleaned = cleaned.replace(/<\/?span[^>]*>/gi, '');
    cleaned = cleaned.replace(/<\/?div[^>]*>/gi, '');
    
    // Fix unnecessary backslash escaping after numbers
    // Change patterns like "1\" or "123\" to "1" or "123"
    cleaned = cleaned.replace(/(\d+)\\\s/g, '$1 ');
    cleaned = cleaned.replace(/(\d+)\\$/gm, '$1');
    
    // Fix other common escaping issues
    cleaned = cleaned.replace(/\\\./g, '.');
    cleaned = cleaned.replace(/\\,/g, ',');
    cleaned = cleaned.replace(/\\;/g, ';');
    cleaned = cleaned.replace(/\\:/g, ':');
    cleaned = cleaned.replace(/\\\+/g, '+');
    cleaned = cleaned.replace(/\\-/g, '-');
    cleaned = cleaned.replace(/\\\*/g, '*');
    cleaned = cleaned.replace(/\\=/g, '=');
    cleaned = cleaned.replace(/\\&/g, '&');
    cleaned = cleaned.replace(/\\#/g, '#');
    cleaned = cleaned.replace(/\\!/g, '!');
    
    // Clean up excessive blank lines (preserve appropriate spacing between paragraphs)
    cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    // Clean up trailing spaces at end of lines
    cleaned = cleaned.replace(/[ \t]+$/gm, '');
    
    return cleaned.trim();
  }

  /**
   * Convert DOCX file to Markdown with configurable info blocks
   */
  private static async convertDocxToMarkdown(
    inputPath: string,
    outputPath: string,
    markdownConfig: MarkdownInfoConfig,
    metadata: DocumentMetadata,
    warnings: ConversionWarning[]
  ): Promise<string> {
    const buffer = await fs.readFile(inputPath);
    const outputDirectory = path.dirname(outputPath);
    const imageDirectory = path.join(
      outputDirectory,
      `${path.basename(outputPath, path.extname(outputPath))}_images`
    );
    let imageIndex = 0;
    let imageAttachmentExportError: ImageAttachmentExportError | undefined;

    // Use mammoth conversion options for better output control
    const options: mammoth.MammothOptions = {
      styleMap: "p[style-name='Heading 1'] => h1:fresh\np[style-name='Heading 2'] => h2:fresh\np[style-name='Heading 3'] => h3:fresh\np[style-name='Heading 4'] => h4:fresh\np[style-name='Heading 5'] => h5:fresh\np[style-name='Heading 6'] => h6:fresh\nr[style-name='Strong'] => strong\nr[style-name='Emphasis'] => em",
      ignoreEmptyParagraphs: true,
      convertImage: mammoth.images.imgElement(async image => {
        const imagePath = path.join(imageDirectory, `image-${++imageIndex}${this.getImageFileExtension(image.contentType)}`);

        try {
          await fs.mkdir(imageDirectory, { recursive: true });
          await fs.writeFile(imagePath, await image.readAsBuffer());
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          imageAttachmentExportError = new ImageAttachmentExportError(
            `Failed to export image attachment ${imagePath}: ${message}`
          );
          throw imageAttachmentExportError;
        }

        const relativePath = path.relative(outputDirectory, imagePath)
          .split(path.sep)
          .map(segment => encodeURIComponent(segment))
          .join('/');

        return { src: relativePath };
      })
    };
    
    const result = await mammoth.convertToHtml({ buffer }, options);
    if (imageAttachmentExportError) {
      throw imageAttachmentExportError;
    }
    
    // Collect conversion warnings
    if (result.messages.length > 0) {
      for (const message of result.messages) {
        if (message.type === 'warning') {
          warnings.push({
            type: 'warning',
            message: message.message
          });
        }
      }
    }
    
    let markdown = '';
    
    // Add content heading if configured
    if (markdownConfig.includeContentHeading) {
      markdown += `## ${I18n.t('word.content')}\n\n`;
    }
    
    // Add document content
    if (result.value && result.value.trim()) {
      let cleanedContent = result.value;
      
      // Convert basic HTML to Markdown
      cleanedContent = this.convertHtmlToMarkdown(cleanedContent);
      
      // Clean up unwanted HTML tags and formatting
      cleanedContent = WordToMarkdownConverter.cleanupMarkdown(cleanedContent);
      
      markdown += cleanedContent;
    } else {
      warnings.push({
        type: 'warning',
        message: I18n.t('word.noTextContent')
      });
      
      markdown += `${I18n.t('word.noTextContent')}\n\n`;
      markdown += `${I18n.t('word.possibleReasons')}\n`;
      markdown += `${I18n.t('word.mainlyImages')}\n`;
      markdown += `${I18n.t('word.documentFormatSpecial')}\n`;
      markdown += `${I18n.t('word.passwordProtected')}\n`;
    }
    
    return markdown;
  }

  private static getImageFileExtension(contentType: string): string {
    const normalizedContentType = contentType.toLowerCase().split(';', 1)[0].trim();
    const extensions: Record<string, string> = {
      'image/png': '.png',
      'image/x-png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/gif': '.gif',
      'image/bmp': '.bmp',
      'image/tiff': '.tif',
      'image/svg+xml': '.svg',
      'image/x-emf': '.emf',
      'image/x-wmf': '.wmf'
    };

    const knownExtension = extensions[normalizedContentType];
    if (knownExtension) {
      return knownExtension;
    }

    const subtype = /^image\/([a-z0-9.+-]+)$/.exec(normalizedContentType)?.[1];
    const safeExtension = subtype?.split('+', 1)[0].replace(/[^a-z0-9]/g, '');
    return safeExtension ? `.${safeExtension}` : '.bin';
  }

  /**
   * Convert basic HTML to Markdown
   */
  private static convertHtmlToMarkdown(html: string): string {
    let markdown = this.convertHtmlImagesToMarkdown(html);
    
    // Convert headers
    markdown = markdown.replace(/<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi, (match, level, content) => {
      const hashes = '#'.repeat(parseInt(level));
      return `${hashes} ${content.trim()}\n\n`;
    });
    
    // Convert bold
    markdown = markdown.replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, '**$2**');
    
    // Convert italic
    markdown = markdown.replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, '*$2*');
    
    // Convert paragraphs
    markdown = markdown.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
    
    // Convert line breaks
    markdown = markdown.replace(/<br[^>]*>/gi, '\n');
    
    // Convert lists
    // NOTE: mammoth may output newlines inside <li> content (e.g. due to <br> tags).
    // Use [\s\S]*? to match across lines.
    markdown = markdown.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (match: string, content: string) => {
      return content.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_liMatch: string, liContent: string) => `- ${liContent}\n`) + '\n';
    });
    
    markdown = markdown.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (match: string, content: string) => {
      let counter = 1;
      return content.replace(
        /<li[^>]*>([\s\S]*?)<\/li>/gi,
        (_liMatch: string, liContent: string) => `${counter++}. ${liContent}\n`
      ) + '\n';
    });

    // Convert tables before stripping remaining tags so table structure is preserved.
    markdown = WordToMarkdownConverter.convertHtmlTablesToMarkdown(markdown);
    
    // Remove remaining HTML tags
    markdown = markdown.replace(/<[^>]*>/g, '');

    // Restore intentional table cell line breaks after generic HTML tag cleanup.
    markdown = markdown.replace(
      new RegExp(WordToMarkdownConverter.tableCellLineBreakPlaceholder, 'g'),
      '<br>'
    );
    
    // Clean up excessive whitespace
    markdown = markdown.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    return markdown.trim();
  }

  private static convertHtmlImagesToMarkdown(html: string): string {
    return html.replace(/<img\b([^>]*)>/gi, (_match: string, attributes: string) => {
      const sourceMatch = attributes.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      if (!sourceMatch) {
        return '';
      }

      const altMatch = attributes.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const source = this.decodeHtmlEntities(sourceMatch[1] || sourceMatch[2] || sourceMatch[3] || '');
      const altText = this.decodeHtmlEntities(altMatch?.[1] || altMatch?.[2] || altMatch?.[3] || '')
        .replace(/\\/g, '\\\\')
        .replace(/\]/g, '\\]');

      return `![${altText}](${source})`;
    });
  }

  /**
   * Convert HTML tables to GitHub-flavored Markdown tables.
   */
  private static convertHtmlTablesToMarkdown(html: string): string {
    return html.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_tableMatch: string, tableContent: string) => {
      const rows = this.extractHtmlTableRows(tableContent);

      if (rows.length === 0) {
        return '';
      }

      const columnCount = Math.max(...rows.map(row => row.length));

      if (columnCount === 0) {
        return '';
      }

      const normalizedRows = rows.map(row => {
        const paddedRow = [...row];
        while (paddedRow.length < columnCount) {
          paddedRow.push(' ');
        }
        return paddedRow.map(cell => this.formatMarkdownTableCell(cell));
      });

      const header = normalizedRows[0];
      const separator = Array(columnCount).fill('---');
      const bodyRows = normalizedRows.slice(1);
      const markdownRows = [
        this.formatMarkdownTableRow(header),
        this.formatMarkdownTableRow(separator),
        ...bodyRows.map(row => this.formatMarkdownTableRow(row))
      ];

      return `\n\n${markdownRows.join('\n')}\n\n`;
    });
  }

  private static extractHtmlTableRows(tableContent: string): string[][] {
    const rows: string[][] = [];

    tableContent.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_rowMatch: string, rowContent: string) => {
      const cells: string[] = [];

      rowContent.replace(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi, (_cellMatch: string, cellContent: string) => {
        cells.push(cellContent);
        return '';
      });

      if (cells.length > 0) {
        rows.push(cells);
      }

      return '';
    });

    return rows;
  }

  private static formatMarkdownTableRow(cells: string[]): string {
    return `| ${cells.join(' | ')} |`;
  }

  private static formatMarkdownTableCell(cellHtml: string): string {
    let cell = this.decodeHtmlEntities(cellHtml.replace(/<[^>]*>/g, ''))
      .trim()
      .replace(/\r?\n\s*\r?\n/g, WordToMarkdownConverter.tableCellLineBreakPlaceholder)
      .replace(/\r?\n/g, WordToMarkdownConverter.tableCellLineBreakPlaceholder)
      .replace(/[ \t]+/g, ' ');

    cell = cell.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

    return cell.length > 0 ? cell : ' ';
  }

  private static decodeHtmlEntities(text: string): string {
    const namedEntities: Record<string, string> = {
      amp: '&',
      lt: '<',
      gt: '>',
      quot: '"',
      apos: "'",
      nbsp: ' '
    };

    return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match: string, entity: string) => {
      const normalizedEntity = entity.toLowerCase();

      if (normalizedEntity.startsWith('#x')) {
        const codePoint = parseInt(normalizedEntity.slice(2), 16);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }

      if (normalizedEntity.startsWith('#')) {
        const codePoint = parseInt(normalizedEntity.slice(1), 10);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }

      return namedEntities[normalizedEntity] || match;
    });
  }

  /**
   * Convert Word document to Markdown format
   */
  static async convert(inputPath: string, options?: ConversionOptions): Promise<ConversionResult> {
    const startTime = Date.now();
    
    try {
      // Validate file
      const validation = await FileUtils.validateFile(inputPath);
      if (!validation.isValid) {
        return {
          success: false,
          inputPath,
          error: validation.error || I18n.t('error.unsupportedFormat', 'Invalid file format')
        };
      }

      if (validation.fileType !== 'docx' && validation.fileType !== 'doc') {
        return {
          success: false,
          inputPath,
          error: I18n.t('error.unsupportedFormat', validation.fileType || path.extname(inputPath))
        };
      }

      // Get file information
      const fileStats = await fs.stat(inputPath);
      const fileName = path.basename(inputPath);
      const fileExtension = path.extname(inputPath).toLowerCase();
      
      // Get Markdown info configuration
      const markdownConfig = options?.markdownInfo || 
        FileUtils.getMarkdownInfoConfig() || 
        MarkdownInfoBlockGenerator.getDefaultConfig(fileExtension);
      
      // Prepare document metadata
      const metadata: DocumentMetadata = {
        fileName,
        fileSize: fileStats.size,
        modifiedDate: fileStats.mtime
      };

      // Prepare conversion warnings
      const warnings: ConversionWarning[] = [];

      const config = FileUtils.getConfig();
      const outputDir = options?.outputDirectory || config.outputDirectory || path.dirname(inputPath);
      const outputPath = FileUtils.generateOutputPath(inputPath, '.md', outputDir);
      
      let markdown = '';
      
      // Generate configurable header
      markdown += await MarkdownInfoBlockGenerator.generateMarkdownHeader(
        inputPath,
        markdownConfig,
        metadata,
        warnings
      );
      
      // Check file format and handle accordingly
      if (fileExtension === '.doc') {
        // Add warnings for .doc files
        warnings.push({
          type: 'warning',
          message: I18n.t('word.docFormatNotice')
        });
        
        warnings.push({
          type: 'info',
          message: I18n.t('word.bestConversionSteps')
        });

        // Regenerate header with warnings if warnings should be included
        if (markdownConfig.includeConversionWarnings) {
          markdown = await MarkdownInfoBlockGenerator.generateMarkdownHeader(
            inputPath,
            markdownConfig,
            metadata,
            warnings
          );
        }
        
        // Handle .doc files - provide clear guidance without attempting potentially hanging conversions
        markdown += `## ${I18n.t('word.importantNotice')}\n\n`;
        markdown += `1. ${I18n.t('word.recommendedMethod')}\n`;
        markdown += `   - 在Microsoft Word中打开此文件\n`;
        markdown += `   - 选择"文件" > "另存为"\n`;
        markdown += `   - 选择格式为"Word文档 (*.docx)"\n`;
        markdown += `   - 保存后使用本扩展重新转换\n\n`;
        markdown += `2. ${I18n.t('word.alternativeMethods')}\n`;
        markdown += `   ${I18n.t('word.conversionTips')}\n\n`;
        
        // Simple attempt with mammoth, but set short timeout
        try {
          markdown += `${I18n.t('word.attemptedContent')}\n\n`;
          markdown += `${I18n.t('word.attemptingExtraction')}\n\n`;
          
          const buffer = await fs.readFile(inputPath);
          
          // Use Promise.race to set timeout
          const extractionPromise = mammoth.extractRawText({ buffer });
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error(I18n.t('error.unknownError'))), 5000); // 5 second timeout
          });
          
          const result = await Promise.race([extractionPromise, timeoutPromise]);
          
          if (result.value && result.value.trim()) {
            // Basic text formatting
            let formattedText = result.value
              .split('\n')
              .map(line => line.trim())
              .filter(line => line.length > 0)
              .join('\n\n');
            
            // Apply cleanup function to remove unnecessary escape characters etc.
            formattedText = WordToMarkdownConverter.cleanupMarkdown(formattedText);
            
            markdown += `${I18n.t('word.extractedText')}\n\n`;
            markdown += formattedText;
            markdown += `\n\n${I18n.t('word.incompletContentNotice')}\n`;
          } else {
            markdown += `${I18n.t('word.cannotExtractText')}\n\n`;
            markdown += `${I18n.t('word.possibleReasons')}\n`;
            markdown += `${I18n.t('word.fileFormatSpecial')}\n`;
            markdown += `${I18n.t('word.mainlyImages')}\n`;
            markdown += `${I18n.t('word.fileCorrupted')}\n\n`;
            markdown += `${I18n.t('word.stronglyRecommend')}\n`;
          }
          
          // Show conversion messages
          if (result.messages && result.messages.length > 0) {
            markdown += `\n${I18n.t('word.conversionInfo')}\n\n`;
            for (const message of result.messages) {
              markdown += `- ${message.type}: ${message.message}\n`;
            }
          }
          
        } catch (docError) {
          markdown += `${I18n.t('word.extractionFailed', docError instanceof Error ? docError.message : I18n.t('error.unknownError'))}\n\n`;
          markdown += `${I18n.t('word.normalSituation')}\n`;
        }
        
      } else {
        // Handle .docx files
        try {
          markdown += await this.convertDocxToMarkdown(inputPath, outputPath, markdownConfig, metadata, warnings);
        } catch (docxError) {
          if (docxError instanceof ImageAttachmentExportError) {
            throw docxError;
          }

          warnings.push({
            type: 'error',
            message: I18n.t('word.processingDocxError', docxError instanceof Error ? docxError.message : I18n.t('error.unknownError'))
          });
          
          markdown += `## ${I18n.t('word.conversionError')}\n\n`;
          markdown += `${I18n.t('word.possibleSolutions')}\n`;
          markdown += `${I18n.t('word.checkFileIntegrity')}\n`;
          markdown += `${I18n.t('word.resaveInWord')}\n`;
          markdown += `${I18n.t('word.checkValidDocument')}\n`;
        }
      }

      // Save Markdown file
      await FileUtils.writeFile(outputPath, markdown);

      const duration = Date.now() - startTime;
      
      return {
        success: true,
        inputPath,
        outputPath,
        duration
      };
    } catch (error) {
      return {
        success: false,
        inputPath,
        error: I18n.t('error.conversionFailed', error instanceof Error ? error.message : I18n.t('error.unknownError'))
      };
    }
  }
}
