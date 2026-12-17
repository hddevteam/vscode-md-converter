import * as fs from 'fs/promises';
import * as path from 'path';
import * as xlsx from 'xlsx';
import { ConversionResult, ConversionOptions, MarkdownInfoConfig } from '../types';
import { FileUtils } from '../utils/fileUtils';
import { I18n } from '../i18n';
import { MarkdownInfoBlockGenerator, DocumentMetadata, ConversionWarning } from './markdownInfoBlockGenerator';
import {
  ExcelImageAsset,
  extractExcelImageAssets,
  formatExcelImageLinks,
  writeExcelImageAssets
} from './excelImageAssets';

export class ExcelToMarkdownConverter {
  /**
   * Convert Excel/CSV files to Markdown format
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

      if (validation.fileType !== 'xlsx' && validation.fileType !== 'xls' && validation.fileType !== 'csv') {
        return {
          success: false,
          inputPath,
          error: I18n.t('error.unsupportedFormat', validation.fileType || path.extname(inputPath))
        };
      }

      // Get configuration
      const config = FileUtils.getConfig();
      const maxRows = options?.maxRows ?? config.maxRowsExcel;
      
      // Get Markdown info configuration
      const fileExtension = path.extname(inputPath).toLowerCase();
      const markdownConfig = options?.markdownInfo || 
        FileUtils.getMarkdownInfoConfig() || 
        MarkdownInfoBlockGenerator.getDefaultConfig(fileExtension);

      // Generate output path
      const outputDir = options?.outputDirectory || config.outputDirectory || path.dirname(inputPath);
      const outputPath = FileUtils.generateOutputPath(inputPath, '.md', outputDir);

      // Generate Markdown content
      const markdown = await this.convertExcelToMarkdown(inputPath, maxRows, markdownConfig, outputPath);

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

  /**
   * Convert Excel/CSV document to Markdown format
   */
  private static async convertExcelToMarkdown(
    filePath: string,
    maxRows: number,
    markdownConfig: MarkdownInfoConfig,
    outputPath: string
  ): Promise<string> {
    // Read file
    const fileContent = await fs.readFile(filePath);
    const workbook = xlsx.read(fileContent, { 
      type: 'buffer',
      cellText: true,  // Preserve cell text formatting
      cellDates: true, // Auto convert dates
      raw: false       // Use formatted values instead of raw values
    });
    const imageAssetsByWorksheet = await extractExcelImageAssets(filePath);
    
    // File information
    const fileStats = await fs.stat(filePath);
    const fileName = path.basename(filePath);
    
    // Prepare document metadata
    const metadata: DocumentMetadata = {
      fileName,
      fileSize: fileStats.size,
      modifiedDate: fileStats.mtime,
      worksheetCount: workbook.SheetNames.length,
      worksheetNames: workbook.SheetNames
    };

    // Prepare conversion warnings
    const warnings: ConversionWarning[] = [];
    
    // Create Markdown content
    let markdown = '';
    
    // Generate configurable header
    markdown += await MarkdownInfoBlockGenerator.generateMarkdownHeader(
      filePath,
      markdownConfig,
      metadata,
      warnings
    );
    
    // Process each worksheet
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      
      // Get worksheet range
      const range = xlsx.utils.decode_range(sheet['!ref'] || 'A1:A1');
      
      markdown += `## ${I18n.t('excel.worksheet')}: ${sheetName}\n\n`;
      
      // Extract data using different approach to preserve all content
      const data = xlsx.utils.sheet_to_json<Record<string, any>>(sheet, {
        header: 1,  // Use array format, preserve all rows
        defval: '', // Default value for empty cells
        blankrows: true // Include blank rows
      }) as any[][];
      
      // Filter out completely empty rows
      const nonEmptyData = data.filter(row => 
        row && row.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== '')
      );
      
      // Check if worksheet is effectively empty after filtering
      if (!sheet['!ref'] || nonEmptyData.length === 0) {
        markdown += `${I18n.t('excel.emptyWorksheet')}\n\n`;
        markdown += await this.exportWorksheetImages(
          imageAssetsByWorksheet.get(sheetName) || [],
          outputPath
        );
        if (markdownConfig.includeSectionSeparators) {
          markdown += '---\n\n';
        }
        continue;
      }
      
      // Remove trailing empty columns from each row
      const trimmedData = this.trimTrailingEmptyColumns(nonEmptyData);
      
      markdown += `**${I18n.t('excel.dataDimensions')}**: ${I18n.t('excel.dataDimensionsValue', trimmedData.length, Math.max(...trimmedData.map(row => row.length)))}\n\n`;
      
      // Truncate data if too many rows
      let displayData = trimmedData;
      if (trimmedData.length > maxRows) {
        markdown += `${I18n.t('excel.rowsLimitNotice', maxRows)}\n\n`;
        displayData = trimmedData.slice(0, maxRows);
      }
      
      // Determine maximum number of columns
      const maxCols = Math.max(...displayData.map(row => row.length));
      
      // Create table
      for (let rowIndex = 0; rowIndex < displayData.length; rowIndex++) {
        const row = displayData[rowIndex];
        const formattedRow = [];
        
        // Fill each column
        for (let colIndex = 0; colIndex < maxCols; colIndex++) {
          const cellValue = colIndex < row.length ? row[colIndex] : '';
          formattedRow.push(this.formatCellValue(cellValue));
        }
        
        markdown += '| ' + formattedRow.join(' | ') + ' |\n';
        
        // Add separator after first row
        if (rowIndex === 0) {
          markdown += '| ' + Array(maxCols).fill('---').join(' | ') + ' |\n';
        }
      }
      
      markdown += await this.exportWorksheetImages(
        imageAssetsByWorksheet.get(sheetName) || [],
        outputPath
      );

      if (markdownConfig.includeSectionSeparators) {
        markdown += '\n---\n\n';
      }
    }
    
    return markdown;
  }

  private static async exportWorksheetImages(
    imageAssets: ExcelImageAsset[],
    outputPath: string
  ): Promise<string> {
    const imageLinks = await writeExcelImageAssets(imageAssets, outputPath);
    return formatExcelImageLinks(imageLinks, I18n.t('excel.images'));
  }

  /**
   * Trim trailing empty columns from data rows
   */
  private static trimTrailingEmptyColumns(data: any[][]): any[][] {
    if (data.length === 0) {
      return data;
    }
    
    // Find the rightmost column that has any non-empty content
    let maxNonEmptyCol = 0;
    
    for (const row of data) {
      for (let colIndex = row.length - 1; colIndex >= 0; colIndex--) {
        const cell = row[colIndex];
        if (cell !== null && cell !== undefined && String(cell).trim() !== '') {
          maxNonEmptyCol = Math.max(maxNonEmptyCol, colIndex);
          break;
        }
      }
    }
    
    // Trim all rows to the maxNonEmptyCol + 1 length
    return data.map(row => row.slice(0, maxNonEmptyCol + 1));
  }

  /**
   * Format cell value for Markdown table display
   */
  private static formatCellValue(value: any): string {
    // Handle null, undefined and empty values
    if (value === null || value === undefined) {
      return ' ';
    }
    
    // Handle number types
    if (typeof value === 'number') {
      // Return empty for NaN
      if (isNaN(value)) {
        return ' ';
      }
      // Format number, preserve necessary decimal places
      return value.toString();
    }
    
    // Handle boolean values
    if (typeof value === 'boolean') {
      return value ? 'TRUE' : 'FALSE';
    }
    
    // Handle Date objects
    if (value instanceof Date) {
      return value.toLocaleDateString();
    }
    
    // Convert to string
    let strValue = String(value);
    
    // Return space if string is empty
    if (strValue.length === 0) {
      return ' ';
    }
    
    // Handle line breaks - replace with HTML line break tags
    strValue = strValue.replace(/\r?\n/g, '<br>');
    
    // Handle tab characters
    strValue = strValue.replace(/\t/g, '    ');
    
    // Handle pipe characters (Markdown table special character)
    strValue = strValue.replace(/\|/g, '\\|');
    
    // Handle backslashes
    strValue = strValue.replace(/\\/g, '\\\\');
    
    // Remove leading and trailing whitespace, but preserve content
    const trimmed = strValue.trim();
    
    // If trimmed is empty but original value is not, it might be all whitespace characters
    if (trimmed.length === 0 && strValue.length > 0) {
      return I18n.t('excel.whitespaceChar');
    }
    
    // Return single space for empty content to maintain table format
    return trimmed.length > 0 ? trimmed : ' ';
  }
}
