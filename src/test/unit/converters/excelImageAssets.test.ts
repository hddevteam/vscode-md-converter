import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { ExcelToMarkdownConverter } from '../../../converters/excelToMarkdown';

const fixtureDirectory = path.resolve(__dirname, '../../../../src/test/fixtures');
const workbookFixture = path.join(fixtureDirectory, 'image-documents/workbook-with-images.xlsx');

suite('Excel image attachments', () => {
  let outputDirectory: string;

  setup(async () => {
    outputDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'excel-image-attachments-'));
  });

  teardown(async () => {
    await fs.rm(outputDirectory, { recursive: true, force: true });
  });

  test('extracts images from real XLSX worksheets and links them to their cells', async () => {
    const result = await ExcelToMarkdownConverter.convert(workbookFixture, {
      outputDirectory,
      markdownInfo: {
        includeTitle: false,
        includeSourceNotice: false,
        includeFileInfo: false,
        includeMetadata: false,
        includeConversionWarnings: false,
        includeContentHeading: false,
        includeSectionSeparators: false
      }
    });

    assert.strictEqual(result.success, true, result.error);
    assert.ok(result.outputPath);

    const markdown = await fs.readFile(result.outputPath, 'utf8');
    const imageDirectory = path.join(outputDirectory, 'workbook-with-images_images');
    const imageNames = (await fs.readdir(imageDirectory)).sort();

    assert.deepStrictEqual(imageNames, ['sheet-1-image-1.png', 'sheet-2-image-1.jpg']);
    assert.ok(markdown.includes('![Overview screenshot](workbook-with-images_images/sheet-1-image-1.png)'));
    assert.ok(markdown.includes('![Interface detail](workbook-with-images_images/sheet-2-image-1.jpg)'));
    assert.ok(markdown.includes('**B2**'));
    assert.ok(markdown.includes('**A1**'));
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'sheet-1-image-1.png')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.png'))
    );
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'sheet-2-image-1.jpg')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.jpg'))
    );
  });
});
