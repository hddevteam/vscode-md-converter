import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import JSZip from 'jszip';
import { MarkdownToWordConverter } from '../../../converters/markdownToWord';
import { WordToMarkdownConverter } from '../../../converters/wordToMarkdown';

const fixtureDirectory = path.resolve(__dirname, '../../../../src/test/fixtures/images');

suite('Image attachments', () => {
  let tempDirectory: string;

  setup(async () => {
    tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'markdown-image-attachments-'));
    await fs.copyFile(path.join(fixtureDirectory, 'landscape.png'), path.join(tempDirectory, 'landscape sample.png'));
    await fs.copyFile(path.join(fixtureDirectory, 'landscape.jpg'), path.join(tempDirectory, 'landscape.jpg'));
    await fs.copyFile(path.join(fixtureDirectory, 'shapes.png'), path.join(tempDirectory, 'shapes.png'));
    await fs.copyFile(path.join(fixtureDirectory, 'shapes.gif'), path.join(tempDirectory, 'shapes.gif'));
    await fs.copyFile(path.join(fixtureDirectory, 'shapes.bmp'), path.join(tempDirectory, 'shapes.bmp'));
  });

  teardown(async () => {
    await fs.rm(tempDirectory, { recursive: true, force: true });
  });

  test('embeds local Markdown images in Word and extracts them to linked attachments', async () => {
    const markdownPath = path.join(tempDirectory, 'source note.md');
    await fs.writeFile(
      markdownPath,
      [
        'Image attachments can be adjacent to text without blank lines.',
        '![Landscape sample](<landscape sample.png>)',
        '![Landscape JPEG](landscape.jpg)',
        '![Shapes](shapes.png)',
        '![Shapes GIF](shapes.gif)',
        '![Shapes BMP](shapes.bmp)',
        'Following paragraph text.'
      ].join('\n'),
      'utf8'
    );

    const wordResult = await MarkdownToWordConverter.convert(markdownPath, { outputDirectory: tempDirectory });
    assert.strictEqual(wordResult.success, true, wordResult.error);
    assert.ok(wordResult.outputPath);

    const wordZip = await JSZip.loadAsync(await fs.readFile(wordResult.outputPath));
    const embeddedImages = Object.keys(wordZip.files).filter(
      file => file.startsWith('word/media/') && !wordZip.files[file].dir
    );
    assert.strictEqual(embeddedImages.length, 5);

    const markdownResult = await WordToMarkdownConverter.convert(wordResult.outputPath, {
      outputDirectory: tempDirectory
    });
    assert.strictEqual(markdownResult.success, true, markdownResult.error);
    assert.ok(markdownResult.outputPath);

    const outputMarkdown = await fs.readFile(markdownResult.outputPath, 'utf8');
    const outputBaseName = path.basename(markdownResult.outputPath, '.md');
    const imageDirectoryName = `${outputBaseName}_images`;
    const imageDirectory = path.join(tempDirectory, imageDirectoryName);
    const extractedImages = (await fs.readdir(imageDirectory)).sort();

    const expectedImages = [
      { alt: 'Landscape sample', source: 'landscape sample.png', attachment: 'image-1.png' },
      { alt: 'Landscape JPEG', source: 'landscape.jpg', attachment: 'image-2.jpg' },
      { alt: 'Shapes', source: 'shapes.png', attachment: 'image-3.png' },
      { alt: 'Shapes GIF', source: 'shapes.gif', attachment: 'image-4.gif' },
      { alt: 'Shapes BMP', source: 'shapes.bmp', attachment: 'image-5.bmp' }
    ];
    assert.deepStrictEqual(extractedImages, expectedImages.map(image => image.attachment));
    for (const image of expectedImages) {
      assert.ok(
        outputMarkdown.includes(
          `![${image.alt}](${encodeURIComponent(imageDirectoryName)}/${image.attachment})`
        )
      );
      assert.deepStrictEqual(
        await fs.readFile(path.join(imageDirectory, image.attachment)),
        await fs.readFile(path.join(tempDirectory, image.source))
      );
    }
    assert.ok(!outputMarkdown.includes('data:image/'));

    const roundTripWordResult = await MarkdownToWordConverter.convert(markdownResult.outputPath, {
      outputDirectory: tempDirectory
    });
    assert.strictEqual(roundTripWordResult.success, true, roundTripWordResult.error);
    assert.ok(roundTripWordResult.outputPath);
    const roundTripWordZip = await JSZip.loadAsync(await fs.readFile(roundTripWordResult.outputPath));
    assert.strictEqual(
      Object.keys(roundTripWordZip.files).filter(
        file => file.startsWith('word/media/') && !roundTripWordZip.files[file].dir
      ).length,
      5
    );
  });

  test('preserves a readable image reference when a local image is missing', async () => {
    const markdownPath = path.join(tempDirectory, 'missing.md');
    await fs.writeFile(markdownPath, '![Missing image](missing.png)', 'utf8');

    const result = await MarkdownToWordConverter.convert(markdownPath, { outputDirectory: tempDirectory });
    assert.strictEqual(result.success, true, result.error);
    assert.ok(result.outputPath);

    const wordZip = await JSZip.loadAsync(await fs.readFile(result.outputPath));
    const documentXml = await wordZip.file('word/document.xml')!.async('string');
    assert.ok(documentXml.includes('![Missing image](missing.png)'));
    assert.strictEqual(
      Object.keys(wordZip.files).filter(file => file.startsWith('word/media/') && !wordZip.files[file].dir).length,
      0
    );
  });

  test('fails explicitly when extracted image attachments cannot be written', async () => {
    const markdownPath = path.join(tempDirectory, 'source.md');
    await fs.writeFile(markdownPath, '![Shapes](shapes.png)', 'utf8');

    const wordResult = await MarkdownToWordConverter.convert(markdownPath, { outputDirectory: tempDirectory });
    assert.strictEqual(wordResult.success, true, wordResult.error);
    assert.ok(wordResult.outputPath);

    await fs.writeFile(path.join(tempDirectory, 'source_1_images'), 'not a directory', 'utf8');
    const markdownResult = await WordToMarkdownConverter.convert(wordResult.outputPath, {
      outputDirectory: tempDirectory
    });

    assert.strictEqual(markdownResult.success, false);
    assert.match(markdownResult.error || '', /Failed to export image attachment/);
  });
});
