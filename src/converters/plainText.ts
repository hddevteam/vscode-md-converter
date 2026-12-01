import * as fs from 'fs/promises';
import * as path from 'path';
import * as mammoth from 'mammoth';
import { I18n } from '../i18n';
import { ConversionOptions, ConversionResult } from '../types';
import { FileUtils } from '../utils/fileUtils';

export class PlainTextConverter {
  static markdownToPlainText(markdown: string): string {
    let inCodeFence = false;
    const text = markdown.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
    const lines = text.split('\n').flatMap(line => {
      if (/^\s*(```|~~~)/.test(line)) {
        inCodeFence = !inCodeFence;
        return [];
      }

      if (inCodeFence) {
        return [line];
      }

      line = line
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n')
        .replace(/<(?:li)[^>]*>/gi, '- ')
        .replace(/<[^>]+>/g, '')
        .replace(/!\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
        .replace(/\[([^\]]+)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
        .replace(/\[([^\]]+)\]\s*\[[^\]]*\]/g, '$1')
        .replace(/<((?:https?:\/\/|mailto:)[^>]+)>/gi, '$1')
        .replace(/^\s*\[[^\]]+\]:\s+\S+.*$/g, '')
        .replace(/\[\^([^\]]+)\]/g, '')
        .replace(/^\s*\[\^([^\]]+)\]:\s*/g, '');

      if (line.includes('\n')) {
        return line.split('\n').flatMap(embeddedLine => [
          this.markdownToPlainText(embeddedLine)
        ]);
      }

      if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        return [];
      }

      if (/^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(line)) {
        return [];
      }

      let cleaned = line
        .replace(/^\s{0,3}(#{1,6})\s+/, '')
        .replace(/^\s{0,3}(?:>\s?)+/, '')
        .replace(/^\s*(?:[-+*]|\d+[.)])\s+/, '')
        .replace(/^\s*\[[ xX]\]\s+/, '')
        .replace(/^\s{4}(?=\S)/, '')
        .replace(/\s+#+\s*$/, '');

      if (cleaned.includes('|')) {
        const trimmed = cleaned.trim().replace(/^\|/, '').replace(/\|$/, '');
        if (trimmed.includes('|')) {
          cleaned = trimmed
            .split(/(?<!\\)\|/)
            .map(cell => this.cleanInlineMarkdown(cell.replace(/\\\|/g, '|')).trim())
            .join('\t');
        }
      }

      return [this.cleanInlineMarkdown(cleaned)];
    });

    return this.normalizeWhitespace(
      this.decodeHtmlEntities(lines.join('\n'))
    );
  }

  static async convertMarkdown(inputPath: string, options?: ConversionOptions): Promise<ConversionResult> {
    return this.convertToFile(inputPath, 'md', async () => {
      const markdown = await fs.readFile(inputPath, 'utf8');
      return this.markdownToPlainText(markdown);
    }, options);
  }

  static async convertWord(inputPath: string, options?: ConversionOptions): Promise<ConversionResult> {
    return this.convertToFile(inputPath, 'word', async () => {
      const buffer = await fs.readFile(inputPath);
      let timeout: NodeJS.Timeout | undefined;

      try {
        const result = await Promise.race([
          mammoth.extractRawText({ buffer }),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(
              () => reject(new Error(I18n.t('plainText.extractionTimeout'))),
              10000
            );
          })
        ]);

        return this.normalizeWhitespace(result.value);
      } finally {
        if (timeout) {
          clearTimeout(timeout);
        }
      }
    }, options);
  }

  private static async convertToFile(
    inputPath: string,
    sourceType: 'md' | 'word',
    extractText: () => Promise<string>,
    options?: ConversionOptions
  ): Promise<ConversionResult> {
    const startTime = Date.now();

    try {
      const validation = await FileUtils.validateFile(inputPath);
      if (!validation.isValid) {
        return {
          success: false,
          inputPath,
          error: validation.error || I18n.t('error.unknownError')
        };
      }

      const validTypes = sourceType === 'md'
        ? ['md']
        : ['docx', 'doc'];

      if (!validation.fileType || !validTypes.includes(validation.fileType)) {
        return {
          success: false,
          inputPath,
          error: I18n.t('error.unsupportedFormat', validation.fileType || path.extname(inputPath))
        };
      }

      const text = await extractText();
      if (!text) {
        return {
          success: false,
          inputPath,
          error: I18n.t('plainText.noTextContent')
        };
      }

      const outputDir = options?.outputDirectory
        || FileUtils.getConfig().outputDirectory
        || path.dirname(inputPath);
      const outputPath = FileUtils.generateOutputPath(inputPath, '.txt', outputDir);

      await FileUtils.writeFile(outputPath, text);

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
        error: I18n.t(
          'error.conversionFailed',
          error instanceof Error ? error.message : I18n.t('error.unknownError')
        )
      };
    }
  }

  private static cleanInlineMarkdown(text: string): string {
    const codeSpans: string[] = [];
    const withCodePlaceholders = text.replace(/`+([^`]+)`+/g, (_match, code: string) => {
      const placeholder = `\u0000CODE${codeSpans.length}\u0000`;
      codeSpans.push(code);
      return placeholder;
    });

    const cleaned = withCodePlaceholders
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/(^|[^\w])\*([^*\n]+)\*/g, '$1$2')
      .replace(/(^|[^\w])_([^_\n]+)_/g, '$1$2')
      .replace(/\\([\\`*{}[\]()#+\-.!_>~|])/g, '$1')
      .replace(/[ \t]+$/g, '');

    return cleaned.replace(/\u0000CODE(\d+)\u0000/g, (_match, index: string) => {
      return codeSpans[Number(index)] ?? '';
    });
  }

  private static normalizeWhitespace(text: string): string {
    return text
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private static decodeHtmlEntities(text: string): string {
    const namedEntities: Record<string, string> = {
      amp: '&',
      apos: "'",
      gt: '>',
      lt: '<',
      nbsp: ' ',
      quot: '"'
    };

    return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, entity: string) => {
      const normalized = entity.toLowerCase();

      if (normalized.startsWith('#x')) {
        const codePoint = parseInt(normalized.slice(2), 16);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }

      if (normalized.startsWith('#')) {
        const codePoint = parseInt(normalized.slice(1), 10);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }

      return namedEntities[normalized] || match;
    });
  }
}
