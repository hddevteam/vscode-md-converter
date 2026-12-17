import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { PowerPointToMarkdownConverter } from '../../../converters/powerpointToMarkdown';

const fixtureDirectory = path.resolve(__dirname, '../../../../src/test/fixtures');
const presentationFixture = path.join(fixtureDirectory, 'image-documents/presentation-with-images.pptx');

suite('PowerPoint image attachments', () => {
  let outputDirectory: string;

  setup(async () => {
    outputDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'powerpoint-image-attachments-'));
  });

  teardown(async () => {
    await fs.rm(outputDirectory, { recursive: true, force: true });
  });

  test('extracts images from real PPTX slides and links them under the corresponding slide', async () => {
    const result = await PowerPointToMarkdownConverter.convert(presentationFixture, {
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
    const imageDirectory = path.join(outputDirectory, 'presentation-with-images_images');
    const imageNames = (await fs.readdir(imageDirectory)).sort();

    assert.deepStrictEqual(imageNames, ['slide-1-image-1.png', 'slide-2-image-1.jpg']);
    assert.ok(markdown.includes('![Overview screenshot](presentation-with-images_images/slide-1-image-1.png)'));
    assert.ok(markdown.includes('![Interface detail image](presentation-with-images_images/slide-2-image-1.jpg)'));
    assert.ok(markdown.indexOf('Overview screenshot') < markdown.indexOf('Interface detail image'));
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'slide-1-image-1.png')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.png'))
    );
    assert.deepStrictEqual(
      await fs.readFile(path.join(imageDirectory, 'slide-2-image-1.jpg')),
      await fs.readFile(path.join(fixtureDirectory, 'images/landscape.jpg'))
    );
  });
});
