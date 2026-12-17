import { Messages } from './index';

export const EnglishMessages: Messages = {
  // Extension activation
  extension: {
    activating: 'Document Converter extension is activating...',
    activated: 'Document Converter extension activated successfully',
    deactivated: 'Document Converter extension deactivated',
    activationFailed: 'Document Converter extension activation failed',
    welcomeMessage: 'Document Converter is now active! Right-click on files or folders to use conversion features, or access them from the command palette.',
    welcomeButton: 'Don\'t show again'
  },

  // Commands
  commands: {
    convertWordToMarkdown: 'Convert Word to Markdown',
    convertExcelToMarkdown: 'Convert Excel to Markdown',
    convertExcelToCsv: 'Convert Excel to CSV',
    convertPdfToText: 'Convert PDF to Text',
    convertPdfToMarkdown: 'Convert PDF to Markdown with Images',
    convertPdfToImage: 'Convert PDF to Images',
    convertPowerPointToMarkdown: 'Convert PowerPoint to Markdown',
    convertMarkdownToWord: 'Convert Markdown to Word',
    convertMarkdownToText: 'Convert Markdown to Plain Text',
    convertWordToText: 'Convert Word to Plain Text',
    batchConvert: 'Batch Convert to Markdown',
    openConverter: 'Open Document Converter',
    debugPdfEnvironment: 'Debug PDF Environment',
    convertWordTablesToCsv: 'Extract Word Tables to CSV',
    convertPdfTablesToCsv: 'Extract PDF Tables to CSV',
    convertPdfPagesToText: 'Export Specified PDF Pages to Text',
    convertPdfPagesToImages: 'Export Specified PDF Pages to Images',
    convertExcelWorksheetsToMarkdown: 'Export Selected Excel Worksheets to Markdown',
    convertExcelWorksheetsToCsv: 'Export Selected Excel Worksheets to CSV',
    convertPowerPointSlidesToMarkdown: 'Export PowerPoint Slides to Markdown',
    convertSelectedToMarkdown: 'Convert Selected to Markdown'
  },

  // Webview strings for the document converter
  webview: {
    title: 'Document Converter',
    wordToMarkdown: {
      title: 'Word to Markdown',
      description: 'Convert Word documents (.docx, .doc) to Markdown format, preserving text structure and basic formatting.',
      buttonText: 'Select File to Convert'
    },
    plainText: {
      title: 'Document to Plain Text',
      description: 'Remove Markdown formatting or extract Word text into a clean .txt file, ready to paste into AI and document workflows.',
      buttonText: 'Select Markdown File'
    },
    excelToMarkdown: {
      title: 'Excel/CSV to Markdown',
      description: 'Convert Excel workbooks or CSV files to Markdown tables, preserving data from multiple worksheets.',
      buttonText: 'Select File to Convert'
    },
    pdfToText: {
      title: 'PDF to Text',
      description: 'Extract text content from PDF files and save as plain text files.',
      buttonText: 'Select File to Convert'
    },
    powerPointToMarkdown: {
      title: 'PowerPoint to Markdown',
      description: 'Convert PowerPoint presentations (.pptx, .ppt) to Markdown format, extracting slide content and speaker notes.',
      buttonText: 'Select File to Convert'
    },
    batchConvert: {
      title: 'Batch Conversion',
      description: 'Select a folder to batch convert all supported file types within it.',
      buttonText: 'Select Folder'
    }
  },

  // Progress and status messages
  progress: {
    processing: 'Processing...',
    batchConverting: 'Batch converting files: {0}',
    processingFile: 'Processing file {0}/{1}: {2}',
    complete: 'Complete',
    cancelled: 'Cancelled'
  },

  // Success messages
  success: {
    conversionComplete: 'Successfully converted to: {0}',
    allComplete: 'All done! {0} files converted successfully',
    openFile: 'Open File',
    viewDetails: 'View Details',
    filesCount: '{0} files',
    imagesInFolder: '{0} image(s) in {1}',
    filesInFolder: '{0} files in {1}'
  },

  // Error messages
  error: {
    conversionFailed: 'Conversion failed: {0}',
    batchConversionFailed: 'Batch conversion failed',
    fileNotFound: 'File not found',
    unsupportedFormat: 'Unsupported file format: {0}',
    unknownError: 'Unknown error',
    pdfParseUnavailable: 'PDF parsing library is not available',
    pdfParseFailed: 'PDF parsing failed: {0}',
    csvWriteFailed: 'Failed to write CSV file {0}: {1}'
  },

  // Batch conversion
  batch: {
    selectFolder: 'Select folder for batch conversion',
    selectFileTypes: 'Select file types to convert',
    includeSubfolders: 'Include subfolders?',
    includeSubfoldersPrompt: 'Choose whether to search for files in subfolders (directory structure will be preserved)',
    selectOutputDir: 'Select output directory',
    outputDirSourceLocation: 'Source file directory',
    outputDirSourceDescription: 'Save converted files in the original directory',
    outputDirCustom: 'Specify output directory',
    outputDirCustomDescription: 'Choose a target folder (subfolder structure will be preserved)',
    noFilesFound: 'No convertible files found in {0}.',
    noConvertibleFiles: 'No convertible files found in "{0}". This folder contains no Word, Excel, or PDF documents.',
    foundFiles: 'Found {0} convertible files in "{1}". Do you want to proceed with batch conversion?',
    continue: 'Continue',
    cancel: 'Cancel',
    yes: 'Yes',
    no: 'No',
    
    // Multi-select conversion messages
    multiSelect: {
      noFilesSelected: 'No files selected for conversion',
      noSupportedFiles: 'No supported files found in selection: {0}',
      someFilesSkipped: 'Some files were skipped (unsupported format): {0}',
      converting: 'Converting files to Markdown...',
      executionFailed: 'Failed to execute conversion: {0}',
      isDirectory: 'Directories are not supported',
      fileNotFound: 'File not found or cannot be accessed',
      pdfNotSupported: 'PDF files are not supported for Markdown conversion (use PDF to Text instead)',
      unsupportedFormat: 'Unsupported file format: {0}',
      unsupportedFileType: 'Unsupported file type: {0}',
      starting: 'Preparing conversion...',
      processingFile: 'Converting: {0}',
      singleFileSuccess: 'Successfully converted to {0}',
      batchSuccess: 'Successfully converted {0} of {1} files',
      partialSuccess: 'Converted {0} of {1} files successfully, {2} failed',
      allFailed: 'Failed to convert all {0} files',
      success: 'Success',
      failed: 'Failed',
      openFile: 'Open File',
      showDetails: 'Show Details',
      resultsTitle: 'Conversion Results',
      resultsHeader: 'Markdown Conversion Results',
      resultsSummary: 'Total: {0} | Success: {1} | Failed: {2}'
    }
  },

  // QuickPick for Markdown info blocks
  quickpick: {
    markdownInfo: {
      title: 'Select Information Blocks for Markdown Output',
      placeholder: 'Choose which information blocks to include in the generated Markdown',
      rememberTitle: 'Save as Default?',
      rememberPlaceholder: 'Do you want to save this selection as your default preference?',
      rememberDescription: 'Save this selection as default for future conversions',
      defaultSaved: 'Your selection has been saved as the default preference',
      options: {
        title: 'Document Title',
        sourceNotice: 'Source Notice',
        fileInfo: 'File Information',
        metadata: 'Document Metadata',
        conversionWarnings: 'Conversion Warnings',
        contentHeading: 'Content Heading',
        sectionSeparators: 'Section Separators'
      },
      descriptions: {
        title: 'Include document title header (# Title)',
        sourceNotice: 'Include "Converted from [filename]" notice',
        fileInfo: 'Include file size, modification date, etc.',
        metadata: 'Include author, creation date, page/sheet/slide count',
        conversionWarnings: 'Include conversion warnings and notices',
        contentHeading: 'Include "Content" or section headings',
        sectionSeparators: 'Include horizontal rules (---) between sections'
      }
    },
    rememberChoice: '✓ Remember this choice as default'
  },

  // File types
  fileTypes: {
    wordDocuments: 'Word Documents (.docx, .doc)',
    markdownFiles: 'Markdown Files (.md, .markdown)',
    excelFiles: 'Excel Files (.xlsx, .xls)',
    csvFiles: 'CSV Files (.csv)',
    pdfDocuments: 'PDF Documents (.pdf)'
  },

  // Report
  report: {
    title: 'File Conversion Report',
    totalFiles: 'Total files: {0}',
    successful: 'Successful: {0}',
    failed: 'Failed: {0}',
    skipped: 'Skipped: {0}',
    successfulConversions: 'Successful Conversions ({0})',
    failedConversions: 'Failed Conversions ({0})'
  },

  // Configuration
  config: {
    title: 'Document Converter',
    outputDirectory: 'Output Directory',
    outputDirectoryDescription: 'Default output directory for converted documents (leave empty to use same directory as source)',
    maxRowsExcel: 'Excel Maximum Rows',
    maxRowsExcelDescription: 'Maximum number of rows to display per Excel sheet',
    preserveFormatting: 'Preserve Formatting',
    preserveFormattingDescription: 'Preserve text formatting (bold, italic) when converting',
    autoOpenResult: 'Auto Open Result',
    autoOpenResultDescription: 'Automatically open converted files',
    showWelcomeMessage: 'Show Welcome Message',
    showWelcomeMessageDescription: 'Show a welcome message when the extension is activated',
    markdownInfoFieldsDescription: 'Default information blocks to include in Markdown output (title, source notice, file info, metadata, warnings, content heading, section separators)',
    rememberMarkdownInfoSelectionDescription: 'Remember user choices for Markdown information blocks as default for future conversions'
  },

  // Excel conversion specific messages
  excel: {
    fileInfo: '📊 File Information',
    fileName: 'File Name',
    fileSize: 'File Size',
    sheetCount: 'Number of Worksheets',
    sheetList: 'Worksheet List',
    worksheet: '📋 Worksheet',
    emptyWorksheet: '*This worksheet is empty*',
    dataDimensions: 'Data Dimensions',
    dataDimensionsValue: '{0} rows x {1} columns',
    rowsLimitNotice: '*Note: Data rows exceed {0} rows, showing only the first {1} rows*',
    whitespaceChar: '(whitespace)',
    convertedFrom: '*Converted from: {0}*',
    csvFilesSaved: 'Successfully converted to {0} CSV file(s)',
    worksheetSelectionTitle: 'Select Worksheets to Export',
    selectWorksheets: 'Choose which worksheets to convert:',
    selectAllWorksheets: 'Select All',
    selectNoneWorksheets: 'Select None',
    selectedWorksheetsCount: '{0} worksheet(s) selected',
    outputFormatTitle: 'Select Output Format',
    outputFormatMarkdown: 'Markdown (.md)',
    outputFormatCsv: 'CSV (.csv)',
    worksheetConversionComplete: 'Worksheet conversion completed',
    worksheetsConversionComplete: 'Worksheets conversion completed',
    images: 'Images'
  },

  // PDF conversion specific messages
  pdf: {
    fileInfo: '## File Information',
    fileName: 'File Name',
    fileSize: 'File Size',
    modifiedDate: 'Modified Date',
    pageCount: 'Pages',
    author: 'Author',
    creationDate: 'Creation Date',
    creator: 'Creator',
    textContent: '## Text Content',
    convertedFrom: '*Converted from: {0}*',
    cannotReadFile: 'Cannot read PDF file: {0}',
    cannotParseFile: 'Cannot parse PDF file: {0}'
  },

  pdfMarkdown: {
    toolNotFound: 'The Poppler pdfimages utility is required to extract embedded PDF images.',
    imagesByPage: 'Embedded Images by Page',
    page: 'Page {0}',
    imageAlt: 'Page {0} image {1}'
  },

  // PDF to Image conversion specific messages
  pdfToImage: {
    toolNotFound: 'poppler-utils is required but not installed on your system.',
    installationGuide: 'Installation Guide for poppler-utils',
    conversionStarted: 'Converting PDF pages to images...',
    conversionComplete: 'PDF to images conversion completed successfully!',
    outputLocation: 'Images saved to: {0}',
    batchProgress: 'Converting PDF {0} of {1}: {2}',
    installNow: 'View Installation Guide',
    cancel: 'Cancel',
    toolDetection: 'Checking for poppler-utils installation...',
    macOSInstructions: 'For macOS users, install using Homebrew:',
    windowsInstructions: 'For Windows users, download portable version or use package manager:',
    linuxInstructions: 'For Linux users, install using system package manager:',
    macOSCommand: 'brew install poppler',
    windowsDownload: 'Download from: https://blog.alivate.com.au/poppler-windows/',
    linuxCommand: 'sudo apt-get install poppler-utils',
    verifyInstallation: 'After installation, restart VS Code and try again.',
    installationSuccessful: 'poppler-utils detected successfully!',
    installationFailed: 'poppler-utils not found. Please install it first.',
    checkInstallation: 'Checking installation...',
    conversionFailed: 'PDF to images conversion failed: {0}',
    invalidPdf: 'Invalid or corrupted PDF file.',
    noPages: 'No pages found in PDF file.',
    directoryCreated: 'Created output directory: {0}',
    imagesSaved: 'Successfully saved {0} image(s)'
  },

  // Common messages for all converters
  common: {
    convertedFrom: 'Converted from: {0}',
    fileInfo: 'File Information',
    fileName: 'File Name',
    fileSize: 'File Size',
    modifiedDate: 'Modified Date',
    content: 'Content',
    metadata: 'Document Metadata',
    author: 'Author',
    documentTitle: 'Document Title',
    subject: 'Subject',
    pageCount: 'Page Count',
    slideCount: 'Slide Count',
    worksheetCount: 'Worksheet Count',
    worksheetNames: 'Worksheet Names',
    conversionWarnings: 'Conversion Warnings'
  },

  // Word conversion specific messages
  word: {
    fileInfo: '📊 File Information',
    fileName: 'File Name',
    fileSize: 'File Size',
    modifiedDate: 'Modified Date',
    convertedFrom: '*Converted from: {0}*',
    importantNotice: '⚠️ Important Notice',
    docFormatNotice: 'This file is in the old Word format (.doc). The current converter primarily supports the new Word format (.docx).',
    docFormatDetail: 'For better conversion results, please first convert this file to .docx format.',
    openInWord: 'Open this file in Microsoft Word',
    continueAnyway: 'Continue anyway',
    converting: 'Converting...',
    conversionComplete: 'Conversion complete',
    bestConversionSteps: '**For best conversion results, please follow these steps:**',
    recommendedMethod: '**Recommended Method**: Convert to .docx format',
    alternativeMethods: '**Alternative Methods**:',
    conversionTips: '- Use LibreOffice Writer to open and save as .docx\n   - Use online document conversion tools\n   - Copy document content directly to a new Markdown file',
    attemptedContent: '## Attempted Content Extraction',
    attemptingExtraction: '*Attempting to extract basic text from .doc file...*',
    extractedText: '**Extracted Text:**',
    incompletContentNotice: '*Note: The above content may be incomplete or inaccurately formatted. It is recommended to convert to .docx format using the above method for better results.*',
    cannotExtractText: '*Cannot extract text content from this .doc file.*',
    possibleReasons: 'This may be because:',
    fileFormatSpecial: '- File format is special or uses an old version of .doc format',
    mainlyImages: '- File mainly contains images or other non-text elements',
    fileCorrupted: '- File may be corrupted',
    stronglyRecommend: '**Strongly recommend using the above recommended method to convert to .docx format.**',
    conversionInfo: '**Conversion Information:**',
    extractionFailed: '*Quick extraction failed: {0}*',
    normalSituation: '**This is normal**, as the .doc format is quite complex. Please use the above recommended method to convert to .docx format.',
    content: '## Content',
    noTextContent: '*This document seems to have no extractable text content.*',
    conversionError: '## Conversion Error',
    processingDocxError: 'Error occurred while processing .docx file: {0}',
    possibleSolutions: '**Possible Solutions:**',
    checkFileIntegrity: '1. Confirm that the file is not corrupted and not password protected',
    resaveInWord: '2. Try to resave the file in Microsoft Word',
    checkValidDocument: '3. Check if the file is a valid Word document',
    conversionWarnings: '⚠️ Conversion Warnings',
    documentFormatSpecial: '- Document format is special or corrupted',
    passwordProtected: '- Document is password protected'
  },

  plainText: {
    noTextContent: 'No readable text content was found in the source file',
    extractionTimeout: 'Word text extraction timed out'
  },

  // Debug environment messages
  debug: {
    currentWorkDir: 'Current working directory: {0}',
    vscodeWorkspace: 'VS Code workspace: {0}',
    extensionDir: 'Extension directory: {0}',
    projectRootDir: 'Project root directory: {0}',
    pdfParseModulePath: 'pdf-parse module path: {0}',
    testFilePath: 'Test file path: {0}',
    nodeModulesExists: 'node_modules exists: {0}',
    pdfParseExists: 'pdf-parse exists: {0}',
    testFileExists: 'Test file exists: {0}',
    pdfParseLoadSuccess: 'pdf-parse loaded successfully: {0}',
    pdfParseLoadFailed: 'pdf-parse load failed: {0}',
    debugInfoTitle: 'PDF Environment Debug Information',
    copyToClipboard: 'Copy to Clipboard',
    debugFailed: 'Debug failed: {0}',
    none: 'None'
  },

  // File utility messages
  fileUtils: {
    validatingFile: 'Validating file: {0}',
    fileAccessError: 'File access error: {0}',
    fileNotExistOrAccessible: 'File does not exist or is not accessible: {0}',
    checkFilePath: 'Check if the file path is correct',
    confirmReadPermission: 'Confirm if the file has read permission',
    pathNotFile: 'Path is not a file',
    fileEmpty: 'File is empty',
    checkFileCorrupted: 'Check if the file is corrupted or incomplete'
  },

  // PowerPoint conversion specific messages
  powerpoint: {
    fileInfo: '📊 File Information',
    fileName: 'File Name',
    fileSize: 'File Size',
    modifiedDate: 'Modified Date',
    slideCount: 'Slide Count',
    author: 'Author',
    title: 'Title',
    subject: 'Subject',
    convertedFrom: '*Converted from: {0}*',
    slidesContent: 'Slides Content',
    slide: 'Slide {0}',
    emptySlide: 'This slide appears to be empty or contains only images',
    speakerNotes: 'Speaker Notes',
    notesForSlide: 'Notes for Slide {0}',
    extractionError: 'Content Extraction Error',
    extractionErrorMessage: 'Error occurred while extracting presentation content: {0}',
    basicInfoOnly: 'Only basic file information could be extracted.',
    importantNotice: '⚠️ Important Notice',
    pptFormatNotice: 'This file is in the old PowerPoint format (.ppt). The current converter primarily supports the new PowerPoint format (.pptx).',
    pptFormatDetail: 'For better conversion results, please first convert this file to .pptx format.',
    pptFormatNoticeDetail: 'For better conversion results, please convert this file to .pptx format first.',
    bestConversionSteps: '**For best conversion results, please follow these steps:**',
    recommendedMethod: '**Recommended Method**: Convert to .pptx format',
    openInPowerPoint: 'Open in PowerPoint',
    saveAsPptx: 'Select "File" > "Save As" and choose "PowerPoint Presentation (*.pptx)" format',
    useThisExtensionAgain: 'Save and use this extension to convert again',
    alternativeMethods: '**Alternative Methods**:',
    useLibreOffice: 'Use LibreOffice Impress to open and save as .pptx',
    useOnlineConverter: 'Use online presentation conversion tools',
    manualExtraction: 'Manually copy slide content to a new Markdown file',
    continueAnyway: 'Continue Anyway',
    converting: 'Converting...',
    conversionComplete: 'Conversion complete',
    extractedContent: 'Extracted Content',
    pptLimitedSupport: '.ppt format has limited support. Basic file information has been extracted.',
    convertToPptxSuggestion: 'For complete content extraction, please save this presentation as .pptx format and convert again.',
    slidesConversionComplete: 'Slides {0} conversion completed'
  },

  // Table extraction specific messages
  table: {
    sourcePage: 'Source: Page {0}',
    sourceSlide: 'Source: Slide {0}',
    sourceSection: 'Source: {0}',
    combinedTablesFrom: 'Combined Tables from: {0}',
    extractedDate: 'Extracted on: {0}',
    totalTables: 'Total Tables: {0}',
    tableNumber: 'Table {0}',
    tableTitle: 'Title: {0}',
    tableDimensions: 'Dimensions: {0} rows × {1} columns',
    extractionComplete: 'Table extraction completed',
    tablesFound: 'Found {0} table(s) in document',
    noTablesFound: 'No tables found in document',
    exportingTables: 'Exporting tables to CSV...',
    csvFilesSaved: 'CSV files saved: {0}',
    outputModePrompt: 'How would you like to save the tables?',
    outputModeSeparate: 'Separate files (one CSV per table)',
    outputModeCombined: 'Combined file (all tables in one CSV)',
    confirmTableExtraction: 'Found {0} table(s). Continue with extraction?',
    tableExtractionFailed: 'Table extraction failed: {0}',
    invalidTableData: 'Invalid table data: insufficient rows or columns',
    csvEncodingPrompt: 'Select CSV file encoding:',
    csvDelimiterPrompt: 'Select CSV delimiter:',
    delimiterComma: 'Comma (,)',
    delimiterSemicolon: 'Semicolon (;)',
    delimiterTab: 'Tab',
    encodingUtf8: 'UTF-8 (Recommended)',
    encodingGbk: 'GBK (Chinese)',
    mergedCellPrompt: 'How to handle merged cells:',
    mergedCellRepeat: 'Repeat value in all merged cells',
    mergedCellEmpty: 'Value only in first cell, others empty',
    mergedCellNotation: 'Use [MERGED] notation for merged cells'
  },

  // Page range selection specific messages
  pageRange: {
    inputPrompt: 'Enter page range for "{1}" (Total: {0} pages)',
    inputPlaceholder: 'Examples: "5" (single page), "3-8" (range), "1,3,5" (multiple), "1-3,5,7-9" (mixed)',
    outputModePrompt: 'How would you like to output the pages?',
    outputModeSeparate: 'Separate Files',
    outputModeSeparateDesc: 'Export each page as a separate file',
    outputModeMerge: 'Merged File',
    outputModeMergeDesc: 'Combine all pages into a single file',
    emptyInput: 'Please enter a page range',
    invalidRangeFormat: 'Invalid range format: "{0}"',
    invalidNumbers: 'Invalid numbers in range: "{0}"',
    invalidRangeOrder: 'Invalid range (start > end): "{0}"',
    outOfBounds: 'Page range "{0}" is out of bounds (max: {1} pages)',
    invalidNumber: 'Invalid page number: "{0}"',
    pageOutOfBounds: 'Page {0} is out of bounds (max: {1} pages)',
    noValidPages: 'No valid pages specified',
    parseError: 'Error parsing page range: {0}',
    selectionError: 'Error in page selection: {0}',
    conversionStarted: 'Converting pages {0} from {1}...',
    conversionComplete: 'Successfully converted pages {0}',
    exportingPages: 'Exporting selected pages...',
    processingPage: 'Processing page {0} of {1}...',
    pageExportFailed: 'Failed to export page {0}: {1}',
    noContentFound: 'No content found on page {0}',
    pageProcessed: 'Page {0} processed successfully'
  }
};
