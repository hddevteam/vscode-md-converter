import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { PdfToMarkdownConverter } from '../../../converters/pdfToMarkdown';
import { PdfToTextConverter } from '../../../converters/pdfToText';
import { ToolDetection } from '../../../utils/toolDetection';

const fixtureDirectory = path.resolve(__dirname, '../../../../src/test/fixtures');
const pdfFixture = path.join(fixtureDirectory, 'image-documents/pdf-with-image.pdf');

suite('PDF image attachments', () => {
  let outputDirectory: string;

  setup(async () => {
    outputDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'pdf-image-attachments-'));
  });

  teardown(async () => {
    await fs.rm(outputDirectory, { recursive: true, force: true });
  });

  test('extracts images from a real PDF by page and links them from Markdown', async function() {
    const tool = await ToolDetection.detectPdfImagesUtils();
    if (!tool.isInstalled) {
      this.skip();
    }

    const result = await PdfToMarkdownConverter.convert(pdfFixture, { outputDirectory });
    assert.strictEqual(result.success, true, result.error);
    assert.ok(result.outputPath);

    const markdown = await fs.readFile(result.outputPath, 'utf8');
    const imageDirectory = path.join(outputDirectory, 'pdf-with-image_images');

    assert.ok(markdown.includes('Page one with embedded image'));
    assert.ok(markdown.includes('Page two with embedded image'));
    assert.ok(markdown.includes('![Page 1 image 1](pdf-with-image_images/page-1-image-1.jpg)'));
    assert.ok(markdown.includes('![Page 2 image 1](pdf-with-image_images/page-2-image-1.jpg)'));
    assert.deepStrictEqual((await fs.readdir(imageDirectory)).sort(), [
      'page-1-image-1.jpg',
      'page-2-image-1.jpg'
    ]);
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'page-1-image-1.jpg')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.jpg'))
    );
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'page-2-image-1.jpg')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.jpg'))
    );
  });

  test('keeps the existing PDF-to-text output available', async () => {
    const result = await PdfToTextConverter.convert(pdfFixture, { outputDirectory });
    assert.strictEqual(result.success, true, result.error);
    assert.ok(result.outputPath);
    assert.ok(result.outputPath.endsWith('.txt'));

    const text = await fs.readFile(result.outputPath, 'utf8');
    assert.ok(text.includes('Page one with embedded image'));
    assert.ok(text.includes('Page two with embedded image'));
  });
});
